import { icon } from "../icons.js";
import { api } from "../api.js";

export function renderLobby(container, { username, settings, room, onRoomChange, onEnter }) {
  let currentRoom = room;
  let message = "";
  let pinValue = "";

  function html() {
    return `
      <div class="nx-panel nx-lobby">
        <div class="nx-panel-head">
          <button class="nx-back" id="nx-lobby-back">${icon("arrow-left", { size: 15 })} Keluar</button>
          <div class="nx-trial-label nx-display">Room Multiplayer</div>
          <span class="nx-mono" style="font-size:12px;color:var(--muted)">${username}</span>
        </div>
        <div class="nx-lobby-hero">
          <span class="nx-kicker">Nexora Party Room</span>
          <h1 class="nx-display">Main bersama teman.</h1>
          <p>Buat room baru dan bagikan PIN, atau masukkan PIN dari host untuk bergabung.</p>
        </div>
        ${currentRoom ? `
        <div class="nx-room-active">
          <div class="nx-room-pin-label">ROOM PIN</div>
          <div class="nx-room-pin">${currentRoom.pin}<button id="nx-copy-pin" title="Salin PIN">${icon("copy", { size: 17 })}</button></div>
          <div class="nx-room-host">Host: <b>${currentRoom.host}</b></div>
          <div class="nx-player-list">
            <div class="nx-player-list-head"><span>${icon("users", { size: 15 })} Pemain bergabung</span><b>${currentRoom.players.length}</b></div>
            ${currentRoom.players.map((p) => `
              <div class="nx-player-row">
                <span class="nx-player-avatar">${p.username[0].toUpperCase()}</span>
                <span>${p.username}</span>
                ${p.username === currentRoom.host ? "<small>HOST</small>" : ""}
              </div>`).join("")}
          </div>
          <button class="nx-btn nx-btn-block" id="nx-lobby-start">Mulai bermain</button>
        </div>` : `
        <div class="nx-room-actions">
          <button class="nx-room-action" id="nx-create-room">
            <span class="nx-room-action-icon">${icon("plus", { size: 20 })}</span>
            <b>Buat room baru</b><span>Jadilah host dan bagikan PIN ke teman.</span>
          </button>
          <div class="nx-room-divider"><span>atau</span></div>
          <div class="nx-join-box">
            <label class="nx-field-label">PIN room</label>
            <div class="nx-join-input">
              <input class="nx-input" id="nx-pin-input" inputmode="numeric" maxlength="6" value="${pinValue}" placeholder="000000" />
              <button class="nx-btn" id="nx-join-room">Gabung</button>
            </div>
          </div>
        </div>`}
        ${message ? `<div class="nx-feedback">${message}</div>` : ""}
      </div>`;
  }

  function mount() {
    container.innerHTML = html();
    container.querySelector("#nx-lobby-back").addEventListener("click", () => onRoomChange(null, true));

    if (currentRoom) {
      container.querySelector("#nx-copy-pin").addEventListener("click", () => {
        navigator.clipboard?.writeText(currentRoom.pin);
        message = "PIN berhasil disalin.";
        mount();
      });
      container.querySelector("#nx-lobby-start").addEventListener("click", () => onEnter(currentRoom.settings));
    } else {
      container.querySelector("#nx-create-room").addEventListener("click", async () => {
        const res = await api.createRoom(username, settings);
        if (!res.ok) { message = res.message || "Backend room belum tersedia."; mount(); return; }
        currentRoom = res.data;
        onRoomChange(currentRoom);
        mount();
      });
      const pinInput = container.querySelector("#nx-pin-input");
      pinInput.addEventListener("input", (e) => { pinValue = e.target.value.replace(/\D/g, ""); e.target.value = pinValue; });
      container.querySelector("#nx-join-room").addEventListener("click", async () => {
        if (pinValue.length !== 6) { message = "PIN harus 6 angka."; mount(); return; }
        const res = await api.joinRoom(pinValue, username);
        if (!res.ok) { message = res.message || "Room tidak ditemukan."; mount(); return; }
        currentRoom = res.data;
        onRoomChange(currentRoom);
        mount();
      });
    }
  }

  mount();
  return () => { container.innerHTML = ""; };
}
