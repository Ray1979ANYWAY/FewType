# -*- coding: utf-8 -*-
"""FewType 局域网手机听书服务（连续 MP3 音频流 + 零增量依赖）。

核心职责：
1. 仅在用户开启"手机听书"时，在当前 asyncio 事件循环内按需拉起一个独立轻量的
   uvicorn 服务（0.0.0.0:5011 起探），只暴露带随机 token 校验的 /remote 页面、
   /remote/stream 连续 MP3 流和 /remote/ws、/remote/cmd 控制接口；
   原有 127.0.0.1:5010 的敏感配置/语音接口绝不暴露到局域网。
2. 将扩展发来的文本块队列预取并用 edge-tts 合成 MP3，按 MPEG 帧切片匀速写入
   HTTP chunked 音频流；在句间停顿、等待翻页、暂停间隙自动补发同规格静音 MP3 帧，
   保证 iOS Safari / Android Chrome 在锁屏熄屏状态下持续稳定播音不断流。
3. 维护实时播放索引与文本状态，支持扩展端一键切回电脑外放或从电脑接力到手机。
"""
from __future__ import annotations

import asyncio
from collections import deque
import logging
import re
import secrets
import socket
import subprocess
import sys
import time
from typing import Any, Optional

from fastapi import FastAPI, HTTPException, Query, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse, JSONResponse, Response, StreamingResponse
from pydantic import BaseModel
import uvicorn

import tts_service
from remote_icon import FEWTYPE_ICON_PNG

logger = logging.getLogger("fewtype.remote")

DEFAULT_LAN_PORT = 5011
MAX_LAN_PORT_TRIES = 10
PREFETCH_WINDOW = 5
CHUNK_FETCH_RETRIES = 4
CHUNK_RETRY_DELAY_S = 1.5
MAX_CONSECUTIVE_FAILURES = 5
TICK_SECONDS = 0.12

# MPEG-2 Layer 3, 48 kbps, 24000 Hz, Mono, No CRC -> 144 bytes/frame, 24ms/frame
_DEFAULT_SILENT_HEADER = b"\xff\xf3\x64\xc4"
_DEFAULT_SILENT_FRAME = _DEFAULT_SILENT_HEADER + (b"\x00" * 140)
_DEFAULT_FRAME_DURATION = 576.0 / 24000.0  # 0.024s

# Bitrate tables (kbps) indexed by [ver_key][br_idx]
_BR_MPEG1_L3 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
_BR_MPEG2_L3 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]
_SR_TABLE = {
    3: [44100, 48000, 32000, 0],  # MPEG 1
    2: [22050, 24000, 16000, 0],  # MPEG 2
    0: [11025, 12000, 8000, 0],   # MPEG 2.5
}

_SPEAKABLE_RE = re.compile(r"[^\W_]|[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af0-9]", re.UNICODE)


def has_speakable_content(text: Any) -> bool:
    """判断文本是否包含可发音字符（跳过纯装饰符号，避免 edge-tts 报错）。"""
    if not isinstance(text, str) or not text.strip():
        return False
    for ch in text:
        if ch.isalnum():
            return True
    return bool(_SPEAKABLE_RE.search(text))


def format_edge_rate(rate: float | None) -> str | None:
    """将倍速浮点值（如 1.5）转为 edge-tts 的 rate 字符串（如 '+50%'）。"""
    if not rate or abs(rate - 1.0) < 0.01:
        return None
    pct = int(round((rate - 1.0) * 100))
    pct = max(-80, min(150, pct))
    return f"{pct:+d}%"


def _skip_id3v2(data: bytes) -> int:
    """若开头存在 ID3v2 标签则跳过，返回首个音频帧偏移。"""
    if len(data) >= 10 and data[:3] == b"ID3":
        size = (
            ((data[6] & 0x7F) << 21)
            | ((data[7] & 0x7F) << 14)
            | ((data[8] & 0x7F) << 7)
            | (data[9] & 0x7F)
        )
        return min(len(data), 10 + size)
    return 0


def parse_mp3_frames(data: bytes) -> tuple[list[tuple[bytes, float]], bytes]:
    """将一段 MP3 字节切分为 [(frame_bytes, duration_sec), ...]，并返回匹配的静音帧。"""
    frames: list[tuple[bytes, float]] = []
    silent_frame = _DEFAULT_SILENT_FRAME
    pos = _skip_id3v2(data)
    n = len(data)

    while pos + 4 <= n:
        if data[pos] != 0xFF or (data[pos + 1] & 0xE0) != 0xE0:
            pos += 1
            continue
        b1, b2, b3 = data[pos + 1], data[pos + 2], data[pos + 3]
        ver = (b1 >> 3) & 0x03
        layer = (b1 >> 1) & 0x03
        br_idx = (b2 >> 4) & 0x0F
        sr_idx = (b2 >> 2) & 0x03
        pad = (b2 >> 1) & 0x01
        if ver == 1 or layer != 1 or br_idx in (0, 15) or sr_idx == 3:
            pos += 1
            continue

        br_kbps = (_BR_MPEG1_L3 if ver == 3 else _BR_MPEG2_L3)[br_idx]
        sr = _SR_TABLE[ver][sr_idx]
        if br_kbps <= 0 or sr <= 0:
            pos += 1
            continue

        coef = 144 if ver == 3 else 72
        flen = (coef * br_kbps * 1000) // sr + pad
        if flen < 4 or pos + flen > n:
            break

        dur = (1152.0 if ver == 3 else 576.0) / float(sr)
        frame = data[pos : pos + flen]
        frames.append((frame, dur))

        # 依据首帧规格构造无 CRC、padding=0 的匹配静音帧
        if len(frames) == 1:
            hdr = bytes([
                0xFF,
                (b1 & 0xFE) | 0x01,  # protection_bit = 1 (无 CRC)
                b2 & 0xFD,           # padding_bit = 0
                b3 & 0xF0,           # 清除私有标志位
            ])
            s_len = (coef * br_kbps * 1000) // sr
            if s_len >= 4:
                silent_frame = hdr + (b"\x00" * (s_len - 4))

        pos += flen

    if not frames and data:
        # 兜底：极端情况下未解析出帧，按 48kbps 估算时长整体输出
        frames.append((data, max(0.3, len(data) / 6000.0)))
    return frames, silent_frame


def _is_usable_lan_ip(ip: str) -> bool:
    """过滤回环、APIPA、代理 TUN Fake-IP（198.18.0.0/15）等非局域网地址。"""
    if not ip or ":" in ip:
        return False
    parts = ip.split(".")
    if len(parts) != 4:
        return False
    try:
        a, b, _, _ = (int(x) for x in parts)
    except ValueError:
        return False
    if a in (0, 127):
        return False
    if a == 169 and b == 254:
        return False
    if a == 198 and b in (18, 19):  # Clash/Mihomo TUN 虚拟网段
        return False
    return True


def _ip_priority(ip: str, primary_ip: str | None) -> tuple[int, str]:
    """局域网 IP 排序权重：主路由出口最优先，其次 192.168.*、10.*、172.16-31.*。"""
    if ip == primary_ip:
        return (0, ip)
    if ip.startswith("192.168."):
        return (1, ip)
    if ip.startswith("10."):
        return (2, ip)
    parts = ip.split(".")
    if len(parts) == 4 and parts[0] == "172" and 16 <= int(parts[1]) <= 31:
        return (3, ip)
    return (4, ip)


def get_lan_ips() -> list[str]:
    """枚举本机可用的局域网 IPv4 地址，按最可能连上手机的顺序返回。"""
    candidates: set[str] = set()
    primary_ip: str | None = None

    # 1. UDP connect 探测默认出口 IP（不发真实数据包）
    for target in ("223.5.5.5", "8.8.8.8", "192.168.1.1"):
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
                s.connect((target, 80))
                ip = s.getsockname()[0]
                if _is_usable_lan_ip(ip):
                    primary_ip = primary_ip or ip
                    candidates.add(ip)
                    break
        except OSError:
            continue

    # 2. 主机名解析补充多网卡地址
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if _is_usable_lan_ip(ip):
                candidates.add(ip)
    except OSError:
        pass

    # 3. Windows 下解析 ipconfig，避免 hostname 漏掉热点或副网卡
    if sys.platform == "win32":
        try:
            out = subprocess.check_output(
                ["ipconfig"],
                text=True,
                encoding="gbk",
                errors="ignore",
                creationflags=0x08000000,  # CREATE_NO_WINDOW
                timeout=2,
            )
            for m in re.finditer(r"(?:IPv4[^:]*|IP Address[^:]*):\s*([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)", out):
                ip = m.group(1)
                if _is_usable_lan_ip(ip):
                    candidates.add(ip)
        except Exception:
            pass

    return sorted(candidates, key=lambda ip: _ip_priority(ip, primary_ip))


def _find_free_lan_port(start_port: int = DEFAULT_LAN_PORT) -> int:
    """探测可用端口（默认 5011 起），避免端口冲突。"""
    for port in range(start_port, start_port + MAX_LAN_PORT_TRIES):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("0.0.0.0", port))
                return port
            except OSError:
                continue
    return start_port


class RemoteCmdRequest(BaseModel):
    action: str
    rate: Optional[float] = None
    delta: Optional[float] = None
    sid: Optional[str] = None
    t: Optional[float] = None
    paused: Optional[bool] = None


MAX_BUFFER_AHEAD = 6.5
IDLE_BUFFER_TARGET = 6.0
INITIAL_PREFILL_MAX = 6.5


class RemoteSpeakerManager:
    """局域网手机听书核心控制器（单例）。"""

    def __init__(self) -> None:
        self.enabled: bool = False
        self.port: int = DEFAULT_LAN_PORT
        self.token: str = ""

        # 播放状态（与 offscreen.js 模型对齐）：
        # current_index 代表"手机端真实正在听的块索引"（由 playback_pos 驱动），
        # _push_index 代表"后端已推入音频流的块索引"（超前 <= MAX_BUFFER_AHEAD）。
        self.session_id: int = 0
        self._stream_epoch: int = 0
        self.chunks: list[Any] = []
        self.current_index: int = -1
        self._push_index: int = -1
        self._pushed_all: bool = False
        self._audio_started_sent: bool = False
        self.voice: str = tts_service.DEFAULT_VOICE
        self.rate: float = 1.0
        self.is_reading: bool = False
        self.is_paused: bool = False
        self.ran_dry: bool = False
        self.consecutive_failures: int = 0
        self.current_text: str = ""
        self.connection_status: str = "idle"  # idle | ok | error

        self._prefetch_tasks: dict[int, asyncio.Task] = {}
        self._chunk_cache: dict[tuple[int, str, str, float], tuple[list[tuple[bytes, float]], bytes]] = {}
        self._stream_queues: set[asyncio.Queue[bytes | None]] = set()
        self._bridge_sockets: set[WebSocket] = set()
        self._phone_sockets: set[WebSocket] = set()

        # 流时间轴与手机端实际播放位置追踪（彻底消除缓冲累积导致的音画割裂）
        self._active_sid: str = ""
        self._pushed_sec: float = 0.0
        self._stream_connected_wall: float = 0.0
        self._last_push_wall: float = 0.0
        self._has_reported_pos: bool = False
        self._reported_t: float = 0.0
        self._reported_wall: float = 0.0
        self._phone_paused: bool = False
        self._cues: deque[dict[str, Any]] = deque()

        self._server: Optional[uvicorn.Server] = None
        self._server_task: Optional[asyncio.Task] = None
        self._stream_task: Optional[asyncio.Task] = None
        self._seek_frames_delta: int = 0
        self._silent_frame: bytes = _DEFAULT_SILENT_FRAME
        self._remote_app = self._build_remote_app()

    # ---------------------------------------------------------------- 生命周期
    async def enable(self) -> dict[str, Any]:
        """开启局域网监听与流引擎（幂等）。"""
        if not self.token:
            self.token = secrets.token_urlsafe(10)

        if not self.enabled:
            self.port = _find_free_lan_port(DEFAULT_LAN_PORT)
            config = uvicorn.Config(
                self._remote_app,
                host="0.0.0.0",
                port=self.port,
                log_level="warning",
                access_log=False,
                timeout_graceful_shutdown=1,
            )
            self._server = uvicorn.Server(config)
            self._server.install_signal_handlers = lambda: None
            self._server_task = asyncio.create_task(self._server.serve())
            # 稍等端口绑定就绪
            for _ in range(20):
                if self._server.started:
                    break
                await asyncio.sleep(0.05)
            self.enabled = True
            self._stream_task = asyncio.create_task(self._stream_loop())
            logger.info(f"[remote] 局域网手机听书服务已开启: 0.0.0.0:{self.port}")

        return self.status_snapshot()

    async def disable(self) -> dict[str, Any]:
        """关闭局域网监听并清理队列（保留当前最后索引供汇报）。"""
        await self.stop()
        self.enabled = False

        if self._stream_task:
            self._stream_task.cancel()
            try:
                await self._stream_task
            except (asyncio.CancelledError, Exception):
                pass
            self._stream_task = None

        for q in list(self._stream_queues):
            try:
                q.put_nowait(None)
            except asyncio.QueueFull:
                pass
        self._stream_queues.clear()

        for ws in list(self._phone_sockets):
            try:
                await ws.close()
            except Exception:
                pass
        self._phone_sockets.clear()

        if self._server:
            self._server.should_exit = True
        if self._server_task:
            try:
                await asyncio.wait_for(self._server_task, timeout=2.0)
            except (asyncio.TimeoutError, asyncio.CancelledError, Exception):
                self._server_task.cancel()
            self._server_task = None
        self._server = None
        self.token = ""
        logger.info("[remote] 局域网手机听书服务已关闭")
        return self.status_snapshot()

    def status_snapshot(self) -> dict[str, Any]:
        ips = get_lan_ips() if self.enabled else []
        preferred_ip = ips[0] if ips else None
        url = f"http://{preferred_ip}:{self.port}/remote?token={self.token}" if (self.enabled and preferred_ip) else ""
        return {
            "enabled": self.enabled,
            "port": self.port,
            "token": self.token,
            "ips": ips,
            "preferredIp": preferred_ip,
            "url": url,
            "phoneConnected": len(self._stream_queues) > 0 or len(self._phone_sockets) > 0,
            "streamClients": len(self._stream_queues),
            "phoneWsClients": len(self._phone_sockets),
            "isReading": self.is_reading,
            "isPaused": self.is_paused,
            "currentIndex": self.current_index,
            "chunksCount": len(self.chunks),
            "voice": self.voice,
            "rate": self.rate,
            "currentText": self.current_text,
            "connectionStatus": self.connection_status,
        }

    # ---------------------------------------------------------------- 播放控制
    def _cancel_all_prefetch(self) -> None:
        for task in self._prefetch_tasks.values():
            if not task.done():
                task.cancel()
        self._prefetch_tasks.clear()

    def _ensure_prefetched(self) -> None:
        if not self.is_reading:
            return
        start = max(0, self._push_index + 1)
        end = min(start + PREFETCH_WINDOW, len(self.chunks))
        my_session = self.session_id
        for idx in range(start, end):
            item = self.chunks[idx]
            if isinstance(item, dict) and item.get("type") == "pause":
                continue
            if not has_speakable_content(item):
                continue
            if idx not in self._prefetch_tasks:
                self._prefetch_tasks[idx] = asyncio.create_task(
                    self._fetch_chunk_with_retry(item, self.voice, self.rate, my_session, idx)
                )

    async def _fetch_chunk_with_retry(
        self, text: str, voice: str, rate: float, my_session: int, idx: int
    ) -> tuple[list[tuple[bytes, float]], bytes]:
        cache_key = (idx, text, voice or tts_service.DEFAULT_VOICE, float(rate))
        cached = self._chunk_cache.get(cache_key)
        if cached is not None:
            return cached
        edge_rate = format_edge_rate(rate)
        last_err: Exception | None = None
        for attempt in range(1, CHUNK_FETCH_RETRIES + 1):
            if my_session != self.session_id:
                raise asyncio.CancelledError()
            try:
                audio_bytes = await tts_service.synthesize_with_retry(
                    text, voice or tts_service.DEFAULT_VOICE, rate=edge_rate
                )
                if not audio_bytes:
                    raise RuntimeError("TTS 返回空音频")
                parsed = parse_mp3_frames(audio_bytes)
                if len(self._chunk_cache) >= 16:
                    self._chunk_cache.pop(next(iter(self._chunk_cache)))
                self._chunk_cache[cache_key] = parsed
                return parsed
            except asyncio.CancelledError:
                raise
            except Exception as e:
                last_err = e
                logger.warning(f"[remote] chunk[{idx}] 合成失败 {attempt}/{CHUNK_FETCH_RETRIES}: {e}")
                if attempt < CHUNK_FETCH_RETRIES:
                    await asyncio.sleep(CHUNK_RETRY_DELAY_S * attempt)
        raise last_err or RuntimeError("synthesize failed")

    async def play(self, chunks: list[Any], voice: str | None, rate: float | None) -> None:
        self._cancel_all_prefetch()
        self._chunk_cache.clear()
        self._cues.clear()
        self.session_id += 1
        self._stream_epoch += 1
        self.chunks = list(chunks or [])
        self.current_index = -1
        self._push_index = -1
        self._pushed_all = False
        self._audio_started_sent = False
        self.voice = voice or self.voice or tts_service.DEFAULT_VOICE
        if rate:
            self.rate = float(rate)
        self.is_reading = len(self.chunks) > 0
        self.is_paused = False
        self.ran_dry = False
        self.consecutive_failures = 0
        self.current_text = ""
        self.connection_status = "ok" if self.is_reading else "idle"
        self._seek_frames_delta = 0

        if not self.chunks:
            await self._emit_bridge({"type": "AUDIO_ERROR", "error": "没有可朗读的内容"})
            await self._broadcast_phone_state()
            return

        self._ensure_prefetched()
        await self._broadcast_phone_state()

    async def append(self, new_chunks: list[Any], voice: str | None) -> None:
        if not new_chunks:
            return
        if voice:
            self.voice = voice
        self.chunks.extend(new_chunks)
        self.ran_dry = False
        self._pushed_all = False
        if not self.is_reading:
            self.is_reading = True
        self._ensure_prefetched()
        await self._broadcast_phone_state()

    async def stop(self) -> dict[str, Any]:
        resume_idx = max(0, self.current_index) if self.is_reading else 0
        snapshot = {
            "chunks": list(self.chunks),
            "currentIndex": resume_idx,
            "voice": self.voice,
            "rate": self.rate,
            "isPaused": self.is_paused,
            "isReading": self.is_reading,
        }
        self._cancel_all_prefetch()
        self._chunk_cache.clear()
        self._cues.clear()
        self.session_id += 1
        self._stream_epoch += 1
        self.chunks = []
        self.current_index = -1
        self._push_index = -1
        self._pushed_all = False
        self._audio_started_sent = False
        self.is_reading = False
        self.is_paused = False
        self.ran_dry = False
        self.consecutive_failures = 0
        self.current_text = ""
        self.connection_status = "idle"
        self._seek_frames_delta = 0
        await self._broadcast_phone_state()
        return snapshot

    async def pause(self) -> None:
        if not self.is_reading:
            return
        self.is_paused = True
        await self._broadcast_phone_state()

    async def resume(self) -> None:
        if not self.is_reading:
            return
        self.is_paused = False
        await self._broadcast_phone_state()

    async def set_rate(self, rate: float) -> None:
        if not rate:
            return
        self.rate = float(rate)
        # 取消尚未推入音频流块的旧语速预取，用新语速重新预取
        for idx in list(self._prefetch_tasks.keys()):
            if idx > self._push_index:
                task = self._prefetch_tasks.pop(idx)
                if not task.done():
                    task.cancel()
        self._ensure_prefetched()
        await self._broadcast_phone_state()

    def seek(self, delta_seconds: float) -> None:
        self._seek_frames_delta += int(round(delta_seconds / _DEFAULT_FRAME_DURATION))

    def _find_speakable_index(self, start_idx: int, step: int) -> int | None:
        idx = start_idx
        while 0 <= idx < len(self.chunks):
            item = self.chunks[idx]
            if not (isinstance(item, dict) and item.get("type") == "pause") and has_speakable_content(item):
                return idx
            idx += step
        return None

    async def jump_chunk(self, delta: int) -> dict[str, Any]:
        """跳转到上一句 / 下一句（跳过 pause 与纯符号块，与音画时间轴对齐）。"""
        if not self.is_reading or not self.chunks:
            return {"ok": False, "pageEnded": False}

        step = -1 if delta < 0 else 1
        cur = max(0, self.current_index)
        target = self._find_speakable_index(cur + step, step)

        if target is None:
            if step > 0:
                # 已经在当前页最后一句：直接触发翻下一页
                self._stream_epoch += 1
                self._cues.clear()
                self._push_index = len(self.chunks)
                self._pushed_all = True
                self.ran_dry = True
                await self._emit_bridge({"type": "AUDIO_ENDED"})
                await self._broadcast_phone_state()
                return {"ok": True, "pageEnded": True, "targetIndex": self.current_index}
            # 已经在第一句：从当前第一句开头重读
            first = self._find_speakable_index(0, 1)
            target = first if first is not None else 0

        self._stream_epoch += 1
        self._cues.clear()
        self.current_index = target
        self._push_index = target - 1
        self._pushed_all = False
        self.ran_dry = False
        self.is_paused = False
        self._ensure_prefetched()
        await self._broadcast_phone_state()
        return {"ok": True, "pageEnded": False, "targetIndex": target}

    # ---------------------------------------------------------------- 推送流主循环 & 精确同步
    def _est_play_t(self) -> float:
        """估算手机扬声器当前实际播放到的流时间轴位置（秒）。"""
        if not self._stream_queues:
            return self._pushed_sec
        if self._has_reported_pos:
            if self._phone_paused or self.is_paused:
                return self._reported_t
            since = time.monotonic() - self._reported_wall
            if since <= 2.0:
                return min(self._pushed_sec, self._reported_t + since)
            # 若手机熄屏后 JS 定时器暂时被系统挂起，按 1.0x 推进且保留至少 1.8s 安全缓冲
            return min(max(self._reported_t, self._pushed_sec - 1.8), self._reported_t + since)
        elapsed = time.monotonic() - self._stream_connected_wall
        if elapsed <= 8.5:
            return 0.0
        return min(self._pushed_sec, elapsed - 8.5)

    def _buffer_ahead(self) -> float:
        return max(0.0, self._pushed_sec - self._est_play_t())

    def _push_audio_bytes(self, payload: bytes, duration_s: float) -> None:
        if not payload or not self._stream_queues:
            return
        for q in list(self._stream_queues):
            if q.full():
                try:
                    q.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            try:
                q.put_nowait(payload)
            except asyncio.QueueFull:
                pass
        self._pushed_sec += duration_s
        self._last_push_wall = time.monotonic()

    def _push_silence_frames(self, n_frames: int) -> None:
        if n_frames <= 0 or not self._stream_queues:
            return
        frame_dur = _DEFAULT_FRAME_DURATION if len(self._silent_frame) == 144 else 0.024
        self._push_audio_bytes(self._silent_frame * n_frames, n_frames * frame_dur)

    def _maintain_idle_silence(self) -> None:
        """空闲/暂停/等待合成时按需补静音，严格限制缓冲上限避免堆积成几秒延迟。"""
        if not self._stream_queues:
            return
        ahead = self._buffer_ahead()
        target = IDLE_BUFFER_TARGET if self._has_reported_pos else 2.0
        if ahead < target:
            need_s = min(TICK_SECONDS, max(0.024, target - ahead))
            n_frames = max(1, int(round(need_s / 0.024)))
            self._push_silence_frames(n_frames)
        elif time.monotonic() - self._last_push_wall >= 1.5:
            # 长空闲时每 1.5s 发 1 帧极短静音保持 TCP 不断线
            self._push_silence_frames(1)

    async def _process_cues(self) -> None:
        """只有当手机端播放时间到达某段起点时，才触发高亮、更新手机文字或翻页。"""
        while self._cues and self._cues[0]["session_id"] != self.session_id:
            self._cues.popleft()

        play_t = self._est_play_t()
        changed = False
        while self._cues and play_t >= self._cues[0]["start_sec"] - 0.08:
            cue = self._cues.popleft()
            kind = cue["kind"]
            if kind == "chunk":
                self.current_index = cue["index"]
                self.current_text = cue["text"]
                changed = True
                await self._emit_bridge({"type": "PLAYBACK_PROGRESS"})
                await self._emit_bridge({"type": "HIGHLIGHT_CHUNK", "text": self.current_text})
                if not self._audio_started_sent:
                    self._audio_started_sent = True
                    await self._emit_bridge({"type": "AUDIO_STARTED"})
            elif kind == "pause":
                self.current_index = cue["index"]
                self.current_text = ""
                changed = True
                await self._emit_bridge({"type": "HIGHLIGHT_CHUNK", "text": ""})
                if not self._audio_started_sent:
                    self._audio_started_sent = True
                    await self._emit_bridge({"type": "AUDIO_STARTED"})
            elif kind == "page_end":
                self.ran_dry = True
                changed = True
                await self._emit_bridge({"type": "AUDIO_ENDED"})

        if changed:
            await self._broadcast_phone_state()

    async def _on_playback_pos(self, sid: str | None, t: float | None, paused: bool | None) -> None:
        if t is None:
            return
        if sid and self._active_sid and sid != self._active_sid:
            return
        now = time.monotonic()
        val = max(0.0, float(t))
        if val > 0.01 or self._has_reported_pos:
            self._has_reported_pos = True
        self._reported_t = val
        self._reported_wall = now
        if paused is not None:
            self._phone_paused = bool(paused)
        await self._process_cues()

    async def _stream_loop(self) -> None:
        """背压控流主循环：严格把超前缓冲控制在 2.8 秒内，并由播放时间轴驱动高亮同步。"""
        try:
            while self.enabled:
                await self._process_cues()

                if (
                    not self._stream_queues
                    or not self.is_reading
                    or self.is_paused
                    or self._pushed_all
                ):
                    self._maintain_idle_silence()
                    await asyncio.sleep(0.06)
                    continue

                # 背压控制：手机端尚未消化完超前缓冲前，暂不往流里多塞后续句子
                ahead = self._buffer_ahead()
                max_ahead = MAX_BUFFER_AHEAD if self._has_reported_pos else INITIAL_PREFILL_MAX
                if ahead > max_ahead:
                    await asyncio.sleep(0.05)
                    continue

                my_session = self.session_id
                my_epoch = self._stream_epoch
                next_idx = self._push_index + 1

                if next_idx >= len(self.chunks):
                    self._pushed_all = True
                    self._cues.append({
                        "kind": "page_end",
                        "start_sec": self._pushed_sec,
                        "end_sec": self._pushed_sec,
                        "index": max(0, next_idx - 1),
                        "text": "",
                        "session_id": my_session,
                    })
                    await self._process_cues()
                    await asyncio.sleep(0.06)
                    continue

                next_item = self.chunks[next_idx]

                # 1. 静音占位块（如标题后 450ms 停顿）
                if isinstance(next_item, dict) and next_item.get("type") == "pause":
                    pause_s = max(0.05, float(next_item.get("durationMs", 450)) / 1000.0)
                    n_frames = max(1, int(round(pause_s / 0.024)))
                    cue_start = self._pushed_sec
                    self._push_silence_frames(n_frames)
                    cue_end = self._pushed_sec
                    self._push_index = next_idx
                    self._cues.append({
                        "kind": "pause",
                        "start_sec": cue_start,
                        "end_sec": cue_end,
                        "index": next_idx,
                        "text": "",
                        "session_id": my_session,
                    })
                    self._ensure_prefetched()
                    await self._process_cues()
                    continue

                # 2. 纯符号无发音内容直接跳过
                if not has_speakable_content(next_item):
                    self._push_index = next_idx
                    self._ensure_prefetched()
                    continue

                # 3. 语音块：等待预取完成（仅在缓冲偏低时补静音防卡顿）
                if next_idx not in self._prefetch_tasks:
                    self._ensure_prefetched()
                task = self._prefetch_tasks.get(next_idx)
                if task is None:
                    await asyncio.sleep(0.05)
                    continue

                while not task.done():
                    if my_session != self.session_id or my_epoch != self._stream_epoch or not self.enabled:
                        break
                    await self._process_cues()
                    if self._stream_queues and self._buffer_ahead() < 1.2:
                        self._push_silence_frames(5)
                    await asyncio.sleep(0.06)

                if my_session != self.session_id or my_epoch != self._stream_epoch or not self.enabled:
                    continue

                try:
                    frames, silent_frame = task.result()
                    self._prefetch_tasks.pop(next_idx, None)
                    self._silent_frame = silent_frame
                except asyncio.CancelledError:
                    continue
                except Exception as e:
                    self._prefetch_tasks.pop(next_idx, None)
                    self.consecutive_failures += 1
                    self.connection_status = "error"
                    logger.error(f"[remote] chunk[{next_idx}] 播放失败: {e}")
                    if self.consecutive_failures >= MAX_CONSECUTIVE_FAILURES:
                        await self._emit_bridge({"type": "AUDIO_ERROR", "error": str(e)})
                        self._push_index = next_idx
                        self.consecutive_failures = 0
                        self._ensure_prefetched()
                    else:
                        self._maintain_idle_silence()
                        await asyncio.sleep(CHUNK_RETRY_DELAY_S)
                        self._ensure_prefetched()
                    continue

                # 成功拿到音频帧，先在开始位置登记时间轴 cue（以便起播即同步高亮），
                # 再受背压限制分批推入流。
                self.consecutive_failures = 0
                self.connection_status = "ok"
                self._push_index = next_idx
                self._ensure_prefetched()

                cue_start = self._pushed_sec
                est_dur = sum(fd for _, fd in frames)
                self._cues.append({
                    "kind": "chunk",
                    "start_sec": cue_start,
                    "end_sec": cue_start + est_dur,
                    "index": next_idx,
                    "text": str(next_item),
                    "session_id": my_session,
                })
                await self._process_cues()

                f_idx = 0
                total_frames = len(frames)

                while f_idx < total_frames and my_session == self.session_id and my_epoch == self._stream_epoch and self.enabled:
                    await self._process_cues()
                    if not self._stream_queues or self.is_paused:
                        self._maintain_idle_silence()
                        await asyncio.sleep(0.06)
                        continue

                    ahead = self._buffer_ahead()
                    limit = MAX_BUFFER_AHEAD if self._has_reported_pos else INITIAL_PREFILL_MAX
                    if ahead > limit:
                        await asyncio.sleep(0.05)
                        continue

                    if self._seek_frames_delta != 0:
                        delta_f = self._seek_frames_delta
                        self._seek_frames_delta = 0
                        f_idx = max(0, min(total_frames, f_idx + delta_f))
                        if f_idx >= total_frames:
                            break

                    batch = bytearray()
                    batch_dur = 0.0
                    while f_idx < total_frames and batch_dur < TICK_SECONDS:
                        fb, fd = frames[f_idx]
                        batch.extend(fb)
                        batch_dur += fd
                        f_idx += 1

                    self._push_audio_bytes(bytes(batch), batch_dur)
                    await asyncio.sleep(0.02)

                await self._process_cues()

        except asyncio.CancelledError:
            return
        except Exception as e:
            logger.exception(f"[remote] stream loop 异常退出: {e}")

    # ---------------------------------------------------------------- WebSocket 通信
    async def _emit_bridge(self, payload: dict[str, Any]) -> None:
        for ws in list(self._bridge_sockets):
            try:
                await ws.send_json(payload)
            except Exception:
                self._bridge_sockets.discard(ws)

    def _phone_state_payload(self) -> dict[str, Any]:
        return {
            "type": "state",
            "isReading": self.is_reading,
            "isPaused": self.is_paused,
            "currentIndex": self.current_index,
            "chunksCount": len(self.chunks),
            "rate": self.rate,
            "voice": self.voice,
            "currentText": self.current_text,
        }

    async def _broadcast_phone_state(self) -> None:
        if not self._phone_sockets:
            return
        msg = self._phone_state_payload()
        for ws in list(self._phone_sockets):
            try:
                await ws.send_json(msg)
            except Exception:
                self._phone_sockets.discard(ws)

    async def handle_bridge_message(self, msg: dict[str, Any]) -> None:
        mtype = msg.get("type")
        if mtype == "play":
            await self.play(msg.get("chunks") or [], msg.get("voice"), msg.get("rate"))
        elif mtype == "append":
            await self.append(msg.get("chunks") or [], msg.get("voice"))
        elif mtype == "pause":
            await self.pause()
        elif mtype == "resume":
            await self.resume()
        elif mtype == "stop":
            await self.stop()
        elif mtype == "set_rate":
            await self.set_rate(float(msg.get("rate") or 1.0))
        elif mtype == "seek":
            self.seek(float(msg.get("delta") or 0))

    async def handle_bridge_ws(self, ws: WebSocket) -> None:
        """处理 Chrome 扩展 background.js 连接到 127.0.0.1:5010 的桥接 WebSocket。"""
        await ws.accept()
        self._bridge_sockets.add(ws)
        await ws.send_json({"type": "ready", "status": self.status_snapshot()})
        try:
            while True:
                msg = await ws.receive_json()
                mtype = msg.get("type")
                if mtype == "ping":
                    await ws.send_json({"type": "pong", "phoneConnected": len(self._stream_queues) > 0})
                else:
                    await self.handle_bridge_message(msg)
        except WebSocketDisconnect:
            pass
        except Exception as e:
            logger.debug(f"[remote] bridge ws closed: {e}")
        finally:
            self._bridge_sockets.discard(ws)

    async def _apply_phone_command(self, action: str, rate: float | None = None, delta: float | None = None) -> dict[str, Any]:
        if action == "pause":
            await self.pause()
            await self._emit_bridge({"type": "REMOTE_PAUSE"})
        elif action == "resume":
            await self.resume()
            await self._emit_bridge({"type": "REMOTE_RESUME"})
        elif action == "toggle":
            if self.is_paused:
                await self.resume()
                await self._emit_bridge({"type": "REMOTE_RESUME"})
            else:
                await self.pause()
                await self._emit_bridge({"type": "REMOTE_PAUSE"})
        elif action == "set_rate" and rate:
            await self.set_rate(rate)
            await self._emit_bridge({"type": "REMOTE_SET_RATE", "rate": float(rate)})
        elif action == "seek" and delta is not None:
            self.seek(float(delta))
        elif action == "jump_chunk":
            return await self.jump_chunk(int(delta or 1))
        elif action == "switch_to_pc":
            await self._emit_bridge({"type": "REMOTE_SWITCH_TO_PC"})
        else:
            raise HTTPException(status_code=400, detail="unknown action")
        return {"ok": True, "isPaused": self.is_paused, "rate": self.rate}

    # ---------------------------------------------------------------- 局域网子应用（仅 0.0.0.0:5011）
    def _verify_token(self, token: str | None) -> None:
        if not self.enabled or not self.token or token != self.token:
            raise HTTPException(status_code=403, detail="Invalid or expired pairing token")

    def _build_remote_app(self) -> FastAPI:
        rapp = FastAPI(title="FewType LAN Remote Speaker", docs_url=None, redoc_url=None, openapi_url=None)
        mgr = self

        @rapp.get("/remote/health")
        async def remote_health():
            return {"ok": True, "enabled": mgr.enabled}

        @rapp.get("/remote/state")
        async def remote_state_http(token: str = Query("")):
            mgr._verify_token(token)
            return JSONResponse(mgr._phone_state_payload())

        @rapp.get("/remote/icon.png")
        async def remote_icon():
            return Response(
                content=FEWTYPE_ICON_PNG,
                media_type="image/png",
                headers={
                    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
                    "Pragma": "no-cache",
                },
            )

        @rapp.get("/remote", response_class=HTMLResponse)
        async def remote_page(token: str = Query("")):
            mgr._verify_token(token)
            return HTMLResponse(content=_REMOTE_PLAYER_HTML.replace("__TOKEN__", token))

        @rapp.get("/remote/stream")
        async def remote_stream(request: Request, token: str = Query(""), sid: str = Query("")):
            mgr._verify_token(token)
            q: asyncio.Queue[bytes | None] = asyncio.Queue(maxsize=96)
            # 替换旧流会话的时间轴基准，若正在朗读则从当前所听句重推，避免丢字或重播
            mgr._active_sid = sid or f"s_{int(time.time() * 1000)}"
            mgr._pushed_sec = 0.0
            mgr._stream_connected_wall = time.monotonic()
            mgr._last_push_wall = time.monotonic()
            mgr._has_reported_pos = False
            mgr._reported_t = 0.0
            mgr._reported_wall = 0.0
            mgr._phone_paused = False
            mgr._cues.clear()
            if mgr.is_reading:
                mgr._stream_epoch += 1
                mgr._push_index = max(-1, mgr.current_index - 1)
                mgr._pushed_all = False
                mgr.ran_dry = False
                mgr._ensure_prefetched()

            # 先推 ~360ms 静音帧，让 iOS AVPlayer / Android Chrome 立即完成流头探测并进入播放态
            init_frames = 15
            init_dur = init_frames * (_DEFAULT_FRAME_DURATION if len(mgr._silent_frame) == 144 else 0.024)
            q.put_nowait(mgr._silent_frame * init_frames)
            mgr._pushed_sec += init_dur
            mgr._stream_queues.add(q)
            logger.info(f"[remote] 手机音频流已连接 sid={mgr._active_sid} (clients={len(mgr._stream_queues)})")
            await mgr._emit_bridge({"type": "PHONE_CONNECTED", "streamClients": len(mgr._stream_queues)})

            async def audio_generator():
                try:
                    while mgr.enabled:
                        if await request.is_disconnected():
                            break
                        try:
                            chunk = await asyncio.wait_for(q.get(), timeout=1.0)
                        except asyncio.TimeoutError:
                            continue
                        if chunk is None or not mgr.enabled:
                            break
                        yield chunk
                finally:
                    mgr._stream_queues.discard(q)
                    logger.info(f"[remote] 手机音频流已断开 (clients={len(mgr._stream_queues)})")
                    await mgr._emit_bridge({
                        "type": "PHONE_DISCONNECTED",
                        "streamClients": len(mgr._stream_queues),
                    })

            return StreamingResponse(
                audio_generator(),
                media_type="audio/mpeg",
                headers={
                    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
                    "Pragma": "no-cache",
                    "Accept-Ranges": "none",
                },
            )

        @rapp.post("/remote/cmd")
        async def remote_cmd(req: RemoteCmdRequest, token: str = Query("")):
            mgr._verify_token(token)
            return JSONResponse(await mgr._apply_phone_command(req.action, req.rate, req.delta))

        @rapp.websocket("/remote/ws")
        async def remote_ws(ws: WebSocket, token: str = Query("")):
            if not mgr.enabled or not mgr.token or token != mgr.token:
                await ws.close(code=1008)
                return
            await ws.accept()
            mgr._phone_sockets.add(ws)
            await mgr._emit_bridge({"type": "PHONE_CONNECTED", "streamClients": len(mgr._stream_queues)})
            await mgr._broadcast_phone_state()
            try:
                while True:
                    msg = await ws.receive_json()
                    action = msg.get("action") or msg.get("type")
                    if action == "ping":
                        await ws.send_json({"type": "pong"})
                    elif action == "playback_pos":
                        await mgr._on_playback_pos(msg.get("sid"), msg.get("t"), msg.get("paused"))
                    elif action:
                        await mgr._apply_phone_command(action, msg.get("rate"), msg.get("delta"))
            except WebSocketDisconnect:
                pass
            except Exception:
                pass
            finally:
                mgr._phone_sockets.discard(ws)
                await mgr._emit_bridge({
                    "type": "PHONE_DISCONNECTED",
                    "streamClients": len(mgr._stream_queues),
                })

        return rapp


remote_speaker = RemoteSpeakerManager()


# ---------------------------------------------------------------- 手机端播放器网页（零外部依赖）
_REMOTE_PLAYER_HTML = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>FewType 随身听书</title>
  <link rel="icon" type="image/png" href="/remote/icon.png?v=3&t=__TOKEN__" />
  <link rel="apple-touch-icon" href="/remote/icon.png?v=3&t=__TOKEN__" />
  <style>
    :root {
      --bg: #090D0A; --card: #121A15; --card2: #0B1E14;
      --accent: #10B981; --accent2: #34D399;
      --text: #ECFDF5; --muted: #6EE7B7; --muted2: #9CA3AF;
      --border: #27372D; --warn: #F59E0B;
    }
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    body {
      margin: 0; padding: 18px 16px 28px;
      background: var(--bg); color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Microsoft YaHei", sans-serif;
      min-height: 100vh; display: flex; flex-direction: column; gap: 14px;
    }
    .wx-banner {
      display: none; padding: 12px 14px; border-radius: 12px;
      background: #2B1F06; border: 1px solid #854D0E; color: #FDE68A;
      font-size: 13px; line-height: 1.5;
    }
    .header { display: flex; align-items: center; justify-content: space-between; }
    .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 17px; }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--muted2); display: inline-block; }
    .dot.ok { background: var(--accent2); box-shadow: 0 0 8px var(--accent2); }
    .dot.warn { background: var(--warn); }
    .badge {
      font-size: 12px; color: var(--muted); background: var(--card2);
      border: 1px solid var(--border); padding: 4px 10px; border-radius: 999px;
    }
    .card {
      background: var(--card); border: 1px solid var(--border);
      border-radius: 16px; padding: 16px;
    }
    .now-label { font-size: 12px; color: var(--muted); margin-bottom: 8px; }
    .now-text {
      font-size: 16px; line-height: 1.65; min-height: 88px; max-height: 220px;
      overflow-y: auto; color: var(--text); word-break: break-word;
    }
    .primary-btn {
      width: 100%; padding: 16px; border-radius: 16px;
      border: 1px solid var(--accent); background: var(--card2);
      color: var(--accent2); font-size: 18px; font-weight: 700; cursor: pointer;
    }
    .primary-btn:active { background: var(--accent); color: #04120B; }
    .row { display: flex; gap: 10px; }
    .btn {
      flex: 1; padding: 12px 10px; border-radius: 12px;
      border: 1px solid var(--border); background: var(--card);
      color: var(--text); font-size: 14px; font-weight: 600; cursor: pointer;
    }
    .btn:active { border-color: var(--accent); background: var(--card2); }
    .rate-box {
      display: flex; align-items: center; justify-content: space-between;
      gap: 12px; font-size: 14px; color: var(--muted);
    }
    select {
      background: var(--bg); color: var(--text); border: 1px solid var(--border);
      border-radius: 10px; padding: 8px 12px; font-size: 15px;
    }
    .switch-pc {
      margin-top: auto; width: 100%; padding: 13px; border-radius: 14px;
      border: 1px solid var(--border); background: transparent;
      color: var(--muted2); font-size: 14px; cursor: pointer;
    }
    .tip { font-size: 12px; color: var(--muted2); line-height: 1.5; text-align: center; }
  </style>
</head>
<body>
  <div id="wxBanner" class="wx-banner">
    检测到微信内置浏览器：锁屏后可能会中断音频。请点右上角「···」选择在默认浏览器（Safari / Chrome）中打开。
  </div>

  <div class="header">
    <div class="brand">
      <span id="connDot" class="dot"></span>
      <span>FewType 随身喇叭</span>
    </div>
    <span id="stateBadge" class="badge">等待连接</span>
  </div>

  <div class="card">
    <div class="now-label" id="progressInfo">当前朗读正文</div>
    <div class="now-text" id="nowText">点击下方按钮激活手机声音，电脑开始朗读后将在此同步显示并持续播音（支持锁屏走动听书）。</div>
  </div>

  <button id="mainBtn" class="primary-btn">▶ 点击激活手机音频并收听</button>

  <div class="row">
    <button id="prevChunk" class="btn">⏮ 上一句</button>
    <button id="nextChunk" class="btn">⏭ 下一句</button>
  </div>

  <div class="card rate-box">
    <span>朗读语速</span>
    <select id="rateSel">
      <option value="0.5">0.5x</option>
      <option value="0.75">0.75x</option>
      <option value="1" selected>1.0x</option>
      <option value="1.25">1.25x</option>
      <option value="1.5">1.5x</option>
      <option value="1.75">1.75x</option>
      <option value="2">2.0x</option>
      <option value="2.25">2.25x</option>
      <option value="2.5">2.5x</option>
    </select>
  </div>

  <div class="tip">激活后可直接锁屏放入口袋，并在锁屏界面控制暂停/继续。</div>
  <button id="switchPcBtn" class="switch-pc">🔊 切回电脑外放</button>

  <audio id="audio" playsinline preload="none"></audio>

  <script>
    const TOKEN = "__TOKEN__";
    const audio = document.getElementById("audio");
    const mainBtn = document.getElementById("mainBtn");
    const connDot = document.getElementById("connDot");
    const stateBadge = document.getElementById("stateBadge");
    const nowText = document.getElementById("nowText");
    const progressInfo = document.getElementById("progressInfo");
    const rateSel = document.getElementById("rateSel");
    const switchPcBtn = document.getElementById("switchPcBtn");

    if (/MicroMessenger/i.test(navigator.userAgent || "")) {
      document.getElementById("wxBanner").style.display = "block";
    }

    let audioActivated = false;
    let needFreshStream = false;
    let remoteState = { isReading: false, isPaused: false, rate: 1 };
    let ws = null;
    let suppressAudioEvents = false;
    let currentSid = "";
    let streamSeq = 0;
    let lastPosSentAt = 0;

    function streamUrl() {
      currentSid = "s" + (++streamSeq) + "_" + Date.now().toString(36);
      return (
        "/remote/stream?token=" +
        encodeURIComponent(TOKEN) +
        "&sid=" +
        encodeURIComponent(currentSid)
      );
    }

    function reportPlaybackPos(force) {
      if (!audioActivated || !currentSid) return;
      const now = Date.now();
      if (!force && now - lastPosSentAt < 250) return;
      lastPosSentAt = now;
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({
            action: "playback_pos",
            sid: currentSid,
            t: Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
            paused: !!audio.paused,
          }));
        } catch (e) {}
      }
    }

    async function sendCmd(action, extra) {
      const body = Object.assign({ action }, extra || {});
      try {
        const resp = await fetch("/remote/cmd?token=" + encodeURIComponent(TOKEN), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (resp.ok) {
          return await resp.json();
        }
      } catch (e) {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(body));
        }
      }
      return null;
    }

    let lastMediaKey = "";

    function splitLockScreenLines(text) {
      const clean = String(text || "").replace(/\s+/g, " ").trim();
      if (!clean) {
        return { title: "FewType 随身听书", artist: "\u00a0" };
      }
      // 苹果锁屏第一行约可完整容纳 26 个半角宽度（约 13 个汉字），超出无缝接到第二行
      const LINE1_MAX_UNITS = 26;
      let units = 0;
      let cut = 0;
      for (let i = 0; i < clean.length; i++) {
        const code = clean.charCodeAt(i);
        const w = code <= 0xff ? 1 : 2;
        if (units + w > LINE1_MAX_UNITS) break;
        units += w;
        cut = i + 1;
      }
      // 若恰好落在英文单词中间，稍微回退到空格处避免截断单词
      if (cut < clean.length && cut > 8 && /[A-Za-z0-9]/.test(clean[cut - 1]) && /[A-Za-z0-9]/.test(clean[cut])) {
        const sp = clean.lastIndexOf(" ", cut);
        if (sp >= Math.floor(cut * 0.5)) cut = sp + 1;
      }
      const title = clean.slice(0, cut).trimEnd();
      const rest = clean.slice(cut).trimStart();
      return { title: title || clean, artist: rest || "\u00a0" };
    }

    function updateMediaSessionMetadata() {
      if (!("mediaSession" in navigator)) return;
      let title = "FewType 随身听书";
      let artist = "等待电脑朗读";
      if (remoteState.isReading && remoteState.currentText) {
        const lines = splitLockScreenLines(remoteState.currentText);
        title = lines.title;
        artist = lines.artist;
      }
      const key = title + "|" + artist;
      if (key === lastMediaKey) return;
      lastMediaKey = key;
      try {
        navigator.mediaSession.metadata = new MediaMetadata({
          title,
          artist,
          album: "FewType 随身听书",
          artwork: [
            {
              src: location.origin + "/remote/icon.png?v=3&t=" + encodeURIComponent(TOKEN),
              sizes: "256x256",
              type: "image/png",
            },
          ],
        });
      } catch (e) {}
    }

    function setupMediaSession() {
      if (!("mediaSession" in navigator)) return;
      try {
        lastMediaKey = "";
        updateMediaSessionMetadata();
        navigator.mediaSession.setActionHandler("play", () => handleUserResume());
        navigator.mediaSession.setActionHandler("pause", () => handleUserPause());
        navigator.mediaSession.setActionHandler("previoustrack", () => handleJumpChunk(-1));
        navigator.mediaSession.setActionHandler("nexttrack", () => handleJumpChunk(1));
      } catch (e) {}
    }

    async function handleJumpChunk(delta) {
      const res = await sendCmd("jump_chunk", { delta });
      if (res && res.ok) {
        remoteState.isPaused = false;
        if (!res.pageEnded) {
          await startStreamPlayback();
        }
      }
    }

    async function startStreamPlayback() {
      suppressAudioEvents = true;
      try {
        audio.src = streamUrl();
        await audio.play();
        audioActivated = true;
        needFreshStream = false;
        setupMediaSession();
      } catch (e) {
        audioActivated = false;
        stateBadge.textContent = "请再点一次激活";
      } finally {
        setTimeout(() => { suppressAudioEvents = false; }, 300);
      }
      renderUI();
    }

    async function resumeExistingOrRestart() {
      if (!needFreshStream && audio.src && !audio.ended && !audio.error && audio.readyState >= 2) {
        suppressAudioEvents = true;
        try {
          await audio.play();
          audioActivated = true;
          setupMediaSession();
          reportPlaybackPos(true);
          renderUI();
          return;
        } catch (e) {
          // 回退重新拉流
        } finally {
          setTimeout(() => { suppressAudioEvents = false; }, 300);
        }
      }
      await startStreamPlayback();
    }

    function pauseLocalAudioOnly() {
      suppressAudioEvents = true;
      audio.pause();
      setTimeout(() => { suppressAudioEvents = false; }, 300);
    }

    async function handleUserPause() {
      pauseLocalAudioOnly();
      await sendCmd("pause");
      remoteState.isPaused = true;
      renderUI();
    }

    async function handleUserResume() {
      await sendCmd("resume");
      remoteState.isPaused = false;
      await resumeExistingOrRestart();
    }

    mainBtn.addEventListener("click", async () => {
      if (!audioActivated) {
        await startStreamPlayback();
        if (remoteState.isReading && remoteState.isPaused) {
          await sendCmd("resume");
        }
        return;
      }
      if (remoteState.isReading) {
        if (remoteState.isPaused || audio.paused) {
          await handleUserResume();
        } else {
          await handleUserPause();
        }
      } else {
        if (audio.paused) {
          await startStreamPlayback();
        } else {
          suppressAudioEvents = true;
          audio.pause();
          setTimeout(() => { suppressAudioEvents = false; }, 200);
          audioActivated = false;
          renderUI();
        }
      }
    });

    // 锁屏/耳机按键触发系统层 pause/play 时同步状态
    audio.addEventListener("pause", () => {
      if (suppressAudioEvents || !audioActivated) return;
      if (remoteState.isReading && !remoteState.isPaused) {
        sendCmd("pause");
      }
      renderUI();
    });
    audio.addEventListener("play", () => {
      if (suppressAudioEvents) return;
      audioActivated = true;
      if (remoteState.isReading && remoteState.isPaused) {
        sendCmd("resume");
      }
      reportPlaybackPos(true);
      renderUI();
    });
    audio.addEventListener("playing", () => reportPlaybackPos(true));
    audio.addEventListener("timeupdate", () => reportPlaybackPos(false));
    audio.addEventListener("ended", () => {
      if (!audioActivated) return;
      // 连续流不应主动结束；若遇系统/网络中断则自动重连流
      setTimeout(() => {
        if (audioActivated && !remoteState.isPaused) {
          startStreamPlayback();
        }
      }, 600);
    });
    audio.addEventListener("error", () => {
      if (!audioActivated) return;
      setTimeout(() => {
        if (audioActivated && !remoteState.isPaused) {
          startStreamPlayback();
        }
      }, 1200);
    });

    document.getElementById("prevChunk").addEventListener("click", () => handleJumpChunk(-1));
    document.getElementById("nextChunk").addEventListener("click", () => handleJumpChunk(1));
    rateSel.addEventListener("change", () => {
      sendCmd("set_rate", { rate: parseFloat(rateSel.value) });
    });
    switchPcBtn.addEventListener("click", async () => {
      suppressAudioEvents = true;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioActivated = false;
      await sendCmd("switch_to_pc");
      stateBadge.textContent = "已切回电脑";
      renderUI();
    });

    function renderUI() {
      if (remoteState.isReading) {
        progressInfo.textContent =
          "第 " + (Math.max(0, remoteState.currentIndex) + 1) + " / " + (remoteState.chunksCount || "?") + " 段";
        if (remoteState.currentText) {
          nowText.textContent = remoteState.currentText;
        }
      }
      if (remoteState.rate && [...rateSel.options].some((o) => Number(o.value) === Number(remoteState.rate))) {
        rateSel.value = String(remoteState.rate);
      }

      if (!audioActivated) {
        mainBtn.textContent = "▶ 点击激活手机音频并收听";
        stateBadge.textContent = remoteState.isReading ? "待激活手机音频" : "已连接 · 等待电脑朗读";
      } else if (remoteState.isReading && !remoteState.isPaused && !audio.paused) {
        mainBtn.textContent = "⏸ 暂停朗读";
        stateBadge.textContent = "正在播放（可锁屏）";
      } else if (remoteState.isReading) {
        mainBtn.textContent = "▶ 继续朗读";
        stateBadge.textContent = "已暂停";
      } else {
        mainBtn.textContent = "🔊 手机已就绪（等待电脑点开始）";
        stateBadge.textContent = "流保持就绪";
      }

      if ("mediaSession" in navigator) {
        try {
          if (audioActivated) updateMediaSessionMetadata();
          navigator.mediaSession.playbackState =
            audioActivated && !audio.paused && !remoteState.isPaused ? "playing" : "paused";
        } catch (e) {}
      }
    }

    async function syncAudioToRemoteState(wasReading, wasPaused) {
      if (!audioActivated) return;
      if (!remoteState.isReading) {
        if (wasReading || !audio.paused) {
          needFreshStream = true;
          pauseLocalAudioOnly();
        }
        return;
      }
      if (remoteState.isPaused) {
        if (!audio.paused) {
          pauseLocalAudioOnly();
        }
        return;
      }
      // remoteState.isReading && !remoteState.isPaused
      if (needFreshStream || audio.paused) {
        await resumeExistingOrRestart();
      }
    }

    function connectWs() {
      const proto = location.protocol === "https:" ? "wss://" : "ws://";
      ws = new WebSocket(proto + location.host + "/remote/ws?token=" + encodeURIComponent(TOKEN));
      ws.onopen = () => {
        connDot.className = "dot ok";
      };
      ws.onmessage = async (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg.type === "state") {
            const wasReading = !!remoteState.isReading;
            const wasPaused = !!remoteState.isPaused;
            remoteState = msg;
            await syncAudioToRemoteState(wasReading, wasPaused);
            renderUI();
          }
        } catch (e) {}
      };
      ws.onclose = () => {
        connDot.className = "dot warn";
        setTimeout(connectWs, 2000);
      };
    }

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && (!ws || ws.readyState !== WebSocket.OPEN)) {
        connectWs();
      }
    });

    connectWs();
    setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ action: "ping" }));
        reportPlaybackPos(true);
      }
    }, 15000);
    setInterval(() => {
      if (audioActivated && !audio.paused) {
        reportPlaybackPos(true);
      }
    }, 400);
    setInterval(async () => {
      if (!audioActivated) return;
      if (ws && ws.readyState === WebSocket.OPEN) return;
      try {
        const r = await fetch("/remote/state?token=" + encodeURIComponent(TOKEN), { cache: "no-store" });
        if (!r.ok) return;
        const msg = await r.json();
        const wasReading = !!remoteState.isReading;
        const wasPaused = !!remoteState.isPaused;
        remoteState = msg;
        await syncAudioToRemoteState(wasReading, wasPaused);
        renderUI();
      } catch (e) {}
    }, 1500);
    renderUI();
  </script>
</body>
</html>
"""
