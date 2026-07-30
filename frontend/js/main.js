import { api } from "./api.js";
import { store, setScreen } from "./store.js";
import { applyGameMeta } from "./game/constants.js";
import { renderTopbar } from "./shared/topbar.js";
import { renderAccess } from "./screens/access.js";
import { renderLobby } from "./screens/lobby.js";
import { renderArena } from "./screens/arena.js";
import { renderSummary } from "./screens/summary.js";
import { renderAdmin } from "./screens/admin.js";
import { mountNumericTrial } from "./trials/numeric.js";
import { mountLogicTrial } from "./trials/logic.js";
import { mountMemoryTrial } from "./trials/memory.js";
import { mountSpatialTrial } from "./trials/spatial.js";

const root = document.getElementById("app");
let activeCleanup = null;

function mainContainer() {
  root.innerHTML = "";
  renderTopbar(root, store.user, handleLogout);
  const wrap = document.createElement("div");
  wrap.className = "nx-wrap";
  root.appendChild(wrap);
  return wrap;
}

async function bootstrap() {
  const [meRes, settingsRes, metaRes] = await Promise.all([api.me(), api.getSettings(), api.getGameMeta()]);
  if (settingsRes.ok) store.settings = settingsRes.data;
  if (metaRes.ok) { store.gameMeta = metaRes.data; applyGameMeta(metaRes.data); }

  if (meRes.ok && meRes.data) {
    store.user = meRes.data;
    const scoresRes = await api.getScores();
    if (scoresRes.ok) store.scores = scoresRes.data;
    setScreen(store.user.role === "player" ? "lobby" : "arena");
  } else {
    setScreen("access");
  }
  render();
}

async function handleLogout() {
  await api.logout();
  store.user = null;
  store.room = null;
  store.scores = { numeric: null, logic: null, memory: null, spatial: null };
  setScreen("access");
  render();
}

async function refreshScores() {
  const res = await api.getScores();
  if (res.ok) store.scores = res.data;
}

function goArena() { setScreen("arena"); render(); }

function enterTrial(key, container) {
  const finishers = {
    numeric: mountNumericTrial,
    logic: mountLogicTrial,
    memory: mountMemoryTrial,
    spatial: mountSpatialTrial,
  };
  return finishers[key](container, store.settings[key], {
    onFinish: async (score) => {
      await api.saveScore(key, score, store.user?.username);
      await refreshScores();
      goArena();
    },
    onExit: goArena,
  });
}

function render() {
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }

  if (store.screen === "loading") {
    root.innerHTML = `<div class="nx-loading"><div class="nx-spin-loader"></div>Memuat Nexora Party…</div>`;
    return;
  }

  if (store.screen === "access") {
    root.innerHTML = "";
    activeCleanup = renderAccess(root, {
      onLogin: async (user) => {
        store.user = user;
        const scoresRes = await api.getScores();
        if (scoresRes.ok) store.scores = scoresRes.data;
        setScreen(user.role === "player" ? "lobby" : "arena");
        render();
      },
    });
    return;
  }

  const wrap = mainContainer();

  if (store.screen === "lobby") {
    activeCleanup = renderLobby(wrap, {
      username: store.user.username,
      settings: store.settings,
      room: store.room,
      onRoomChange: (room, exit) => {
        store.room = room;
        if (exit) { setScreen("access"); handleLogout(); return; }
      },
      onEnter: (roomSettings) => {
        if (roomSettings) store.settings = { ...store.settings, ...roomSettings };
        setScreen("arena");
        render();
      },
    });
    return;
  }

  if (store.screen === "arena") {
    activeCleanup = renderArena(wrap, {
      scores: store.scores,
      settings: store.settings,
      role: store.user.role,
      onEnter: (key) => {
        setScreen(key);
        render();
      },
      onSummary: () => { setScreen("summary"); render(); },
      onAdmin: () => { setScreen("admin"); render(); },
    });
    return;
  }

  if (["numeric", "logic", "memory", "spatial"].includes(store.screen)) {
    activeCleanup = enterTrial(store.screen, wrap);
    return;
  }

  if (store.screen === "summary") {
    activeCleanup = renderSummary(wrap, {
      scores: store.scores,
      settings: store.settings,
      onBack: goArena,
    });
    return;
  }

  if (store.screen === "admin") {
    activeCleanup = renderAdmin(wrap, {
      settings: store.settings,
      gameMeta: store.gameMeta,
      onBack: goArena,
      onSettingsSaved: (settings) => { store.settings = settings; },
      onGameMetaSaved: (meta) => { store.gameMeta = meta; applyGameMeta(meta); },
    });
    return;
  }
}

bootstrap();
