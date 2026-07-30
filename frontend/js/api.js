const BASE_URL = window.__NEXORA_API_URL__ || "/api";

async function request(path, options = {}) {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      credentials: "include",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) return { ok: false, status: res.status, message: json?.message || "Terjadi kesalahan.", data: null };
    return { ok: true, status: res.status, data: json?.data ?? null, message: null };
  } catch (err) {
    console.warn(`[api] gagal request ke ${path}:`, err.message);
    return { ok: false, status: 0, message: "Tidak dapat terhubung ke server.", data: null };
  }
}

export const api = {
  login: (credentials) => request("/auth/login", { method: "POST", body: JSON.stringify(credentials) }),
  logout: () => request("/auth/logout", { method: "POST" }),
  me: () => request("/auth/me"),
  getScores: () => request("/scores"),
  saveScore: (trialKey, score, playerName) => request("/scores", { method: "POST", body: JSON.stringify({ trialKey, score, playerName }) }),
  resetScores: () => request("/scores", { method: "DELETE" }),
  getLeaderboard: () => request("/scores/leaderboard"),
  getSettings: () => request("/settings"),
  saveSettings: (settings) => request("/settings", { method: "PUT", body: JSON.stringify(settings) }),
  getGameMeta: () => request("/game-meta"),
  saveGameMeta: (meta) => request("/game-meta", { method: "PUT", body: JSON.stringify(meta) }),
  createRoom: (username, settings) => request("/rooms", { method: "POST", body: JSON.stringify({ username, settings }) }),
  joinRoom: (pin, username) => request("/rooms/join", { method: "POST", body: JSON.stringify({ pin, username }) }),
  getRoom: (pin) => request(`/rooms/${pin}`),
};
