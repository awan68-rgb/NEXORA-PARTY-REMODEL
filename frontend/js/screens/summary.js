import { icon } from "../icons.js";
import { TRIAL_META, trialMeta, getMax, rankTier } from "../game/constants.js";

export function renderSummary(container, { scores, settings, onBack }) {
  const total = Object.values(scores).reduce((a, b) => a + (b || 0), 0);
  const tier = rankTier(total);

  const cards = Object.keys(TRIAL_META).map((key) => {
    const t = trialMeta(key);
    const s = scores[key];
    const max = getMax(key, settings);
    return `
      <div class="nx-summary-card">
        <div style="color:${t.color}">${icon(t.icon, { size: 22 })}</div>
        <div class="nx-summary-card-name">${t.name}</div>
        <div class="nx-summary-card-score nx-mono" style="color:${t.color}">${s !== null ? `${s}/${max}` : "–"}</div>
      </div>`;
  }).join("");

  container.innerHTML = `
    <div class="nx-panel">
      <div class="nx-panel-head">
        <button class="nx-back" id="nx-summary-back">${icon("arrow-left", { size: 15 })} Arena</button>
        <div class="nx-trial-label nx-display">Ringkasan Juara</div>
        <div></div>
      </div>
      <div class="nx-summary-hero">
        <div style="color:var(--c-brand-2)">${icon("trophy", { size: 34 })}</div>
        <h1 class="nx-display">${tier}</h1>
        <div class="nx-mono" style="font-size:28px;font-weight:800;color:var(--c-brand-2)">${total} pts</div>
      </div>
      <div class="nx-summary-grid">${cards}</div>
      <div class="nx-actions-row"><button class="nx-btn" id="nx-summary-back-2">Kembali ke Arena</button></div>
    </div>
  `;
  container.querySelector("#nx-summary-back").addEventListener("click", onBack);
  container.querySelector("#nx-summary-back-2").addEventListener("click", onBack);
  return () => { container.innerHTML = ""; };
}
