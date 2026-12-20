// ---- 局域网手机听书桥接客户端（运行在 background service worker 中）----
import { voxResolveBridgeUrl } from "./bridge-url.js";
import {
  ensureOffscreenDocument,
  getOutputMode,
  isRemoteOutputActive,
  registerRemoteDispatcher,
  setOutputMode,
} from "./offscreen-client.js";
import { logEvent } from "./diagnostics.js";

let _ws = null;
let _wsBase = null;
let _wsReadyPromise = null;
let _pingTimer = null;
let _reconnectTimer = null;
let _offlineRetries = 0;
let _onPlaybackEvent = null;
let _onControlCommand = null;

async function probeRemoteBackendEnabled(base) {
  try {
    const resp = await fetch(base + "/api/remote/status", {
      cache: "no-store",
      signal: AbortSignal.timeout(1500),
    });
    if (!resp.ok) return { online: false, enabled: false };
    const st = await resp.json();
    return { online: true, enabled: Boolean(st && st.enabled) };
  } catch (e) {
    return { online: false, enabled: false };
  }
}

export function initRemoteBridge({ onPlaybackEvent, onControlCommand }) {
  _onPlaybackEvent = onPlaybackEvent;
  _onControlCommand = onControlCommand;
  registerRemoteDispatcher(dispatchToRemote);

  // Service Worker 被唤醒重启时，若仍处于手机输出模式则自动重连 WS 保活
  isRemoteOutputActive().then((active) => {
    if (active) {
      voxResolveBridgeUrl().then((base) => {
        if (base) ensureRemoteBridgeWs(base).catch(() => {});
      });
    }
  });
}

function clearTimers() {
  if (_pingTimer) {
    clearInterval(_pingTimer);
    _pingTimer = null;
  }
  if (_reconnectTimer) {
    clearTimeout(_reconnectTimer);
    _reconnectTimer = null;
  }
}

export function closeRemoteBridgeWs() {
  clearTimers();
  _wsReadyPromise = null;
  if (_ws) {
    try {
      _ws.onclose = null;
      _ws.close();
    } catch (e) {}
    _ws = null;
  }
}

function toWsUrl(httpBase) {
  return httpBase.replace(/^http/i, "ws") + "/ws/remote-bridge";
}

export async function ensureRemoteBridgeWs(baseOverride = null) {
  if (_ws && _ws.readyState === WebSocket.OPEN) {
    return _ws;
  }
  if (_wsReadyPromise) {
    return _wsReadyPromise;
  }
  const base = baseOverride || (await voxResolveBridgeUrl());
  if (!base) {
    throw new Error("本地 FewType 服务未启动");
  }
  const probe = await probeRemoteBackendEnabled(base);
  if (!probe.online) {
    throw new Error("本地 FewType 服务未就绪");
  }
  if (!probe.enabled) {
    await setOutputMode("local");
    throw new Error("手机听书模式未开启");
  }
  _wsBase = base;
  _offlineRetries = 0;

  _wsReadyPromise = new Promise((resolve, reject) => {
    const ws = new WebSocket(toWsUrl(base));
    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        _wsReadyPromise = null;
        try { ws.close(); } catch (e) {}
        reject(new Error("连接本地手机音频桥接超时"));
      }
    }, 5000);

    ws.onopen = () => {
      clearTimeout(timeout);
      _ws = ws;
      _wsReadyPromise = null;
      settled = true;
      clearTimers();
      // 每 15 秒发一次 ping：维持 MV3 Service Worker 在手机朗读期间不被 Chrome 休眠
      _pingTimer = setInterval(() => {
        if (_ws && _ws.readyState === WebSocket.OPEN) {
          try {
            _ws.send(JSON.stringify({ type: "ping" }));
          } catch (e) {}
        }
      }, 15000);
      resolve(ws);
    };

    ws.onerror = () => {
      if (!settled) {
        clearTimeout(timeout);
        _wsReadyPromise = null;
        settled = true;
        reject(new Error("无法连接本地手机音频桥接"));
      }
    };

    ws.onmessage = async (ev) => {
      let msg = null;
      try {
        msg = JSON.parse(ev.data);
      } catch (e) {
        return;
      }
      if (!msg || !msg.type) return;
      if (msg.type === "pong" || msg.type === "ready") return;

      if (msg.type === "REMOTE_SWITCH_TO_PC") {
        logEvent("background", "收到手机端请求：切回电脑播放");
        await switchRemoteToLocal();
        return;
      }
      if (msg.type === "REMOTE_PAUSE") {
        if (_onControlCommand) await _onControlCommand("PAUSE_READING");
        return;
      }
      if (msg.type === "REMOTE_RESUME") {
        if (_onControlCommand) await _onControlCommand("RESUME_READING");
        return;
      }
      if (msg.type === "REMOTE_SET_RATE") {
        if (msg.rate) {
          chrome.storage.local.set({ lastRate: msg.rate }).catch(() => {});
        }
        if (_onControlCommand) await _onControlCommand("SET_RATE", { rate: msg.rate });
        return;
      }
      if (
        msg.type === "AUDIO_STARTED" ||
        msg.type === "PLAYBACK_PROGRESS" ||
        msg.type === "HIGHLIGHT_CHUNK" ||
        msg.type === "AUDIO_ENDED" ||
        msg.type === "AUDIO_ERROR"
      ) {
        if (_onPlaybackEvent) await _onPlaybackEvent(msg);
      }
    };

    ws.onclose = async () => {
      if (_ws === ws) _ws = null;
      _wsReadyPromise = null;
      clearTimers();
      if (!(await isRemoteOutputActive())) return;

      const scheduleCheck = async () => {
        if (!(await isRemoteOutputActive())) return;
        const base = await voxResolveBridgeUrl();
        if (!base) {
          _offlineRetries += 1;
          if (_offlineRetries <= 6) {
            _reconnectTimer = setTimeout(scheduleCheck, 5000);
          }
          return;
        }
        const probe = await probeRemoteBackendEnabled(base);
        if (!probe.online) {
          _offlineRetries += 1;
          if (_offlineRetries <= 6) {
            _reconnectTimer = setTimeout(scheduleCheck, 5000);
          }
          return;
        }
        if (!probe.enabled) {
          await setOutputMode("local");
          return;
        }
        _offlineRetries = 0;
        ensureRemoteBridgeWs(base).catch(() => {});
      };

      _reconnectTimer = setTimeout(scheduleCheck, 2000);
    };
  });

  return _wsReadyPromise;
}

async function sendBridgeCommand(payload) {
  const base = _wsBase || (await voxResolveBridgeUrl());
  if (!base) {
    throw new Error("本地 FewType 服务未启动");
  }
  _wsBase = base;
  // 确保 WS 事件接收通道已拉起（不阻塞当前控制指令）
  ensureRemoteBridgeWs(base).catch(() => {});
  const resp = await fetch(base + "/api/remote/control", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!resp.ok) {
    throw new Error(`remote control HTTP ${resp.status}`);
  }
}

async function dispatchToRemote(message) {
  switch (message.type) {
    case "OFFSCREEN_PLAY":
      await sendBridgeCommand({
        type: "play",
        chunks: message.chunks || [],
        voice: message.voice,
        rate: message.rate,
      });
      return true;
    case "OFFSCREEN_APPEND":
      await sendBridgeCommand({
        type: "append",
        chunks: message.chunks || [],
        voice: message.voice,
      });
      return true;
    case "OFFSCREEN_PAUSE":
      await sendBridgeCommand({ type: "pause" });
      return true;
    case "OFFSCREEN_RESUME":
      await sendBridgeCommand({ type: "resume" });
      return true;
    case "OFFSCREEN_STOP":
      await sendBridgeCommand({ type: "stop" });
      return true;
    case "OFFSCREEN_SET_RATE":
      await sendBridgeCommand({ type: "set_rate", rate: message.rate });
      return true;
    case "OFFSCREEN_SEEK":
      await sendBridgeCommand({ type: "seek", delta: message.delta });
      return true;
    case "OFFSCREEN_RETRY":
      await sendBridgeCommand({ type: "resume" });
      return true;
    default:
      return false;
  }
}

async function exportActiveOffscreenState() {
  const existing = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
  });
  if (existing.length === 0) return null;
  try {
    return await chrome.runtime.sendMessage({ type: "OFFSCREEN_EXPORT_STATE", detach: true });
  } catch (e) {
    return null;
  }
}

export async function enableRemoteMode() {
  const base = await voxResolveBridgeUrl();
  if (!base) {
    return { ok: false, error: "无法连接本地 FewType 服务，请先启动 FewType 主程序。" };
  }
  const resp = await fetch(base + "/api/remote/enable", { method: "POST" });
  if (!resp.ok) {
    return { ok: false, error: `开启手机听书服务失败 (HTTP ${resp.status})` };
  }
  const status = await resp.json();
  await ensureRemoteBridgeWs(base);

  // 若电脑端当前正在朗读，接力当前进度到手机
  const localSnap = await exportActiveOffscreenState();
  await setOutputMode("remote");

  if (localSnap && localSnap.hasActive && Array.isArray(localSnap.chunks) && localSnap.chunks.length > 0) {
    const remain = localSnap.chunks.slice(localSnap.currentIndex || 0);
    if (remain.length > 0) {
      await sendBridgeCommand({
        type: "play",
        chunks: remain,
        voice: localSnap.voice,
        rate: localSnap.rate,
      });
      if (localSnap.isPaused) {
        await sendBridgeCommand({ type: "pause" });
      }
      logEvent("background", `已将电脑朗读接力到手机（剩余 ${remain.length} 块）`);
    }
  }

  return { ok: true, outputMode: "remote", ...status };
}

export async function switchRemoteToLocal(options = {}) {
  const disableLan = options.disable !== false;
  const resumeLocal = options.resumeLocal !== false;
  const base = await voxResolveBridgeUrl();
  let handoff = null;

  if (base) {
    try {
      const resp = await fetch(base + "/api/remote/stop_handoff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ disable: disableLan }),
      });
      if (resp.ok) {
        handoff = await resp.json();
      }
    } catch (e) {
      logEvent("background", `切回电脑查询远程状态失败: ${e.message || e}`);
    }
  }

  await setOutputMode("local");
  closeRemoteBridgeWs();

  let resumed = false;
  if (resumeLocal && handoff && handoff.isReading && Array.isArray(handoff.chunks) && handoff.chunks.length > 0) {
    const remain = handoff.chunks.slice(handoff.currentIndex || 0);
    if (remain.length > 0) {
      await ensureOffscreenDocument();
      await chrome.runtime.sendMessage({
        type: "OFFSCREEN_PLAY",
        chunks: remain,
        voice: handoff.voice,
        rate: handoff.rate,
      });
      if (handoff.isPaused) {
        await chrome.runtime.sendMessage({ type: "OFFSCREEN_PAUSE" });
      }
      resumed = true;
      logEvent("background", `已一键切回电脑播放（从剩余 ${remain.length} 块接续）`);
    }
  }

  return { ok: true, outputMode: "local", resumed };
}

export async function getRemoteStatus(options = {}) {
  const outputMode = await getOutputMode();
  const base = await voxResolveBridgeUrl();
  if (!base) {
    if (options.autoResetIfDisconnected && outputMode === "remote") {
      await setOutputMode("local");
      closeRemoteBridgeWs();
      return { ok: false, outputMode: "local", bridgeOnline: false, enabled: false };
    }
    return { ok: false, outputMode, bridgeOnline: false, enabled: false };
  }
  try {
    const resp = await fetch(base + "/api/remote/status", { cache: "no-store" });
    if (!resp.ok) {
      return { ok: false, outputMode, bridgeOnline: true, enabled: false };
    }
    const status = await resp.json();
    // 若本地是 remote 模式但后端已被重启（enabled=false），自动修正回 local
    if (outputMode === "remote" && !status.enabled) {
      await setOutputMode("local");
      closeRemoteBridgeWs();
      return { ok: true, outputMode: "local", bridgeOnline: true, ...status };
    }
    // 手机确实连着时，强制保持/同步为 remote 模式（含扩展重载恢复场景）
    if (status.enabled && status.phoneConnected) {
      if (outputMode !== "remote") {
        await setOutputMode("remote");
        ensureRemoteBridgeWs(base).catch(() => {});
      }
      return { ok: true, outputMode: "remote", bridgeOnline: true, ...status };
    }
    // popup 打开时若手机未连接：默认回到 PC 模式且不自动接续外放（避免弹开插件突然出声）
    if (options.autoResetIfDisconnected && !status.phoneConnected && (outputMode === "remote" || status.enabled)) {
      await switchRemoteToLocal({ disable: true, resumeLocal: false });
      return {
        ok: true,
        outputMode: "local",
        bridgeOnline: true,
        ...status,
        enabled: false,
        phoneConnected: false,
      };
    }
    return { ok: true, outputMode, bridgeOnline: true, ...status };
  } catch (e) {
    return { ok: false, outputMode, bridgeOnline: false, enabled: false };
  }
}
