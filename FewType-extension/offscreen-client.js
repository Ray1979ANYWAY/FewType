// ---- offscreen document 与局域网手机播放路由管理（平台无关，三平台共用）----

export const OUTPUT_MODE_KEY = "fewtypeOutputMode"; // "local" | "remote"
let _remoteDispatcher = null;

export function registerRemoteDispatcher(fn) {
  _remoteDispatcher = fn;
}

export async function getOutputMode() {
  try {
    const res = await chrome.storage.session.get(OUTPUT_MODE_KEY);
    return res[OUTPUT_MODE_KEY] === "remote" ? "remote" : "local";
  } catch (e) {
    return "local";
  }
}

export async function setOutputMode(mode) {
  const normalized = mode === "remote" ? "remote" : "local";
  await chrome.storage.session.set({ [OUTPUT_MODE_KEY]: normalized });
  return normalized;
}

export async function isRemoteOutputActive() {
  return (await getOutputMode()) === "remote";
}

export async function hasActivePlaybackContext() {
  if (await isRemoteOutputActive()) {
    return true;
  }
  const existing = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
  });
  return existing.length > 0;
}

export async function ensureOffscreenDocument() {
  const existing = await chrome.runtime.getContexts({
    contextTypes: ["OFFSCREEN_DOCUMENT"],
  });
  if (existing.length > 0) return;

  await chrome.offscreen.createDocument({
    url: "offscreen.html",
    reasons: ["AUDIO_PLAYBACK"],
    justification: "持续朗读电子书正文，需要独立于 popup 播放音频",
  });
}

// Chrome 会把长时间没有真的在播放声音的 offscreen document 强制关掉（防止扩展假装播放骗后台常驻资源）。
// 这里每次发送前都重新确认存在，发送失败就重建后重试，而不是假设"之前建过了就一直在"；
// 若当前处于局域网手机输出模式，则直接路由到远程桥接控制器（不创建本地静音 offscreen）。
export async function sendToOffscreen(message, retries = 3, delayMs = 250) {
  if ((await isRemoteOutputActive()) && typeof _remoteDispatcher === "function") {
    return await _remoteDispatcher(message);
  }
  for (let attempt = 0; attempt < retries; attempt++) {
    await ensureOffscreenDocument();
    try {
      await chrome.runtime.sendMessage(message);
      return true;
    } catch (e) {
      if (attempt === retries - 1) throw e;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}
