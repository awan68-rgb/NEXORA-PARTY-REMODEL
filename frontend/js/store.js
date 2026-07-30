import { DEFAULT_SETTINGS } from "./game/constants.js";

export const store = {
  screen: "loading", // loading | access | lobby | arena | numeric | logic | memory | spatial | summary | admin
  user: null, // { role, username }
  scores: { numeric: null, logic: null, memory: null, spatial: null },
  settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
  gameMeta: null,
  room: null,
};

export function setScreen(screen) {
  store.screen = screen;
}
