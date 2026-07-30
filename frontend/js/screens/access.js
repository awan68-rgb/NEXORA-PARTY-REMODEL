import { icon } from "../icons.js";
import { api } from "../api.js";

export function renderAccess(container, { onLogin }) {
  let role = "player";
  let error = "";
  let pwVisible = false;

  function html() {
    return `
      <div class="nx-access-shell">
        <div class="nx-access-card">
          <div class="nx-access-mark">N</div>
          <span class="nx-kicker">Nexora Party · Arena Sistem Informasi</span>
          <h1 class="nx-display">Masuk ke arena</h1>
          <p class="nx-access-sub">Pilih akses untuk mulai bermain atau mengelola tantangan.</p>
          <div class="nx-role-tabs">
            <button type="button" data-role="player" class="${role === "player" ? "active" : ""}">${icon("user", { size: 15 })} Player</button>
            <button type="button" data-role="admin" class="${role === "admin" ? "active" : ""}">${icon("shield", { size: 15 })} Admin</button>
          </div>
          <form id="nx-login-form">
            <div class="nx-field-group">
              <label class="nx-field-label">${role === "admin" ? "Username admin" : "Nama pemain"}</label>
              <input class="nx-input" id="nx-username" autocomplete="username" value="" placeholder="${role === "admin" ? "admin" : "Contoh: Budi"}" autofocus />
            </div>
            ${role === "admin" ? `
            <div class="nx-field-group">
              <label class="nx-field-label">Password</label>
              <div class="nx-password-wrap">
                <input class="nx-input" id="nx-password" type="${pwVisible ? "text" : "password"}" autocomplete="current-password" placeholder="Password admin" />
                <button type="button" class="nx-pw-toggle" id="nx-pw-toggle" title="${pwVisible ? "Sembunyikan" : "Lihat"} password" aria-label="Toggle lihat password">
                  ${icon(pwVisible ? "eye-off" : "eye", { size: 17 })}
                </button>
              </div>
            </div>` : ""}
            <button class="nx-btn nx-btn-block" type="submit">${icon("key", { size: 15 })} Masuk sebagai ${role}</button>
          </form>
          ${error ? `<div class="nx-error-banner">${error}</div>` : ""}
          <small class="nx-access-note">Admin mengelola soal &amp; papan skor. Player hanya bermain dan bergabung ke room.</small>
        </div>
      </div>`;
  }

  function mount() {
    container.innerHTML = html();

    container.querySelectorAll("[data-role]").forEach((btn) => {
      btn.addEventListener("click", () => { role = btn.dataset.role; error = ""; mount(); });
    });

    const pwToggle = container.querySelector("#nx-pw-toggle");
    if (pwToggle) {
      pwToggle.addEventListener("click", () => {
        pwVisible = !pwVisible;
        const usernameVal = container.querySelector("#nx-username")?.value ?? "";
        const passwordVal = container.querySelector("#nx-password")?.value ?? "";
        mount();
        container.querySelector("#nx-username").value = usernameVal;
        const pw = container.querySelector("#nx-password");
        if (pw) { pw.value = passwordVal; pw.focus(); pw.setSelectionRange(pw.value.length, pw.value.length); }
      });
    }

    container.querySelector("#nx-login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const username = container.querySelector("#nx-username").value.trim();
      const password = container.querySelector("#nx-password")?.value ?? "";
      const submitBtn = e.target.querySelector("button[type=submit]");
      submitBtn.disabled = true;
      const res = await api.login({ role, username, password });
      submitBtn.disabled = false;
      if (!res.ok) {
        error = res.message || (role === "admin" ? "Username atau password admin salah." : "Username minimal 2 karakter.");
        mount();
        return;
      }
      onLogin(res.data);
    });
  }

  mount();
  return () => { container.innerHTML = ""; };
}
