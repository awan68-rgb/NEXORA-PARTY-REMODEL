import { icon } from "../icons.js";

export function renderTopbar(root, user, onLogout) {
  const bar = document.createElement("div");
  bar.className = "nx-topbar";
  bar.innerHTML = `
    <div class="nx-brand nx-display"><span class="nx-brand-mark">N</span> Nexora Party</div>
    ${user ? `
    <div class="nx-topbar-right">
      <div class="nx-user-chip">
        <span class="nx-user-avatar">${(user.username || "?")[0].toUpperCase()}</span>
        <span>${user.username}<br /><span class="nx-user-role">${user.role}</span></span>
      </div>
      <button class="nx-logout-btn" id="nx-logout-btn">${icon("log-out", { size: 14 })} Logout</button>
    </div>` : ""}
  `;
  root.appendChild(bar);
  if (user) {
    bar.querySelector("#nx-logout-btn").addEventListener("click", onLogout);
  }
}
