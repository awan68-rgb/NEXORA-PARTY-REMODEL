import { icon } from "../icons.js";
import { TRIAL_META, trialMeta, getMax, rankTier } from "../game/constants.js";

export function renderArena(container, { scores, settings, role, onEnter, onSummary, onAdmin }) {
  const total = Object.values(scores).reduce((a, b) => a + (b || 0), 0);
  const tier = rankTier(total);
  const playedCount = Object.values(scores).filter((v) => v !== null).length;

  const gates = Object.keys(TRIAL_META).map((key) => {
    const t = trialMeta(key);
    const s = scores[key];
    const max = getMax(key, settings);
    return `
      <button class="nx-gate" data-trial="${key}" style="--gate-color:${t.color}">
        <div class="nx-gate-icon" style="background:${t.color}22;color:${t.color}">${icon(t.icon, { size: 20 })}</div>
        <div class="nx-gate-name nx-display">${t.name}</div>
        <div class="nx-gate-desc">${t.desc}</div>
        <div class="nx-gate-footer">
          <span style="color:${s !== null ? t.color : "var(--muted)"}">${s !== null ? `${s} / ${max}` : "Belum dicoba"}</span>
          <span class="nx-gate-cta">${s !== null ? "Ulangi →" : "Masuk →"}</span>
        </div>
        <span class="nx-gate-diff">Level: ${settings[key].difficulty}</span>
      </button>`;
  }).join("");

  container.innerHTML = `
    <div class="nx-hero">
      <div class="nx-eyebrow">Arena Sistem Informasi · Empat Tantangan</div>
      <h1 class="nx-title nx-display">NEXORA</h1>
      <p class="nx-sub">Ruang tantangan modern untuk menguji algoritma, investigasi data, memori kode, dan penalaran jaringan.</p>
    </div>
    <div class="nx-medallion-wrap">
      <div class="nx-medallion">
        <div class="nx-ring"></div><div class="nx-ring2"></div>
        <div class="nx-medallion-core">
          <div class="nx-medallion-score nx-mono">${total}</div>
          <div class="nx-medallion-label">Nexora Score</div>
          <div class="nx-medallion-tier nx-display">${tier}</div>
        </div>
      </div>
    </div>
    <div class="nx-gates">${gates}</div>
    <div class="nx-actions-row">
      ${role === "admin" ? `<button class="nx-btn nx-btn-ghost" id="nx-go-admin">${icon("settings", { size: 14 })} Kelola Soal</button>` : ""}
      ${playedCount > 0 ? `<button class="nx-btn nx-btn-ghost" id="nx-go-summary">${icon("trophy", { size: 14 })} Lihat Ringkasan Juara</button>` : ""}
    </div>
  `;

  container.querySelectorAll("[data-trial]").forEach((btn) => {
    btn.addEventListener("click", () => onEnter(btn.dataset.trial));
  });
  container.querySelector("#nx-go-admin")?.addEventListener("click", onAdmin);
  container.querySelector("#nx-go-summary")?.addEventListener("click", onSummary);

  return () => { container.innerHTML = ""; };
}
