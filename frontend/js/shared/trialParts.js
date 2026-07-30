import { icon } from "../icons.js";
import { trialMeta } from "../game/constants.js";

export function trialHeaderHtml(trialKey, rightSlotHtml = "") {
  const t = trialMeta(trialKey);
  return `
    <div class="nx-panel-head">
      <button class="nx-back" data-action="exit-trial">${icon("arrow-left", { size: 15 })} Arena</button>
      <div class="nx-trial-label nx-display" style="color:${t.color}">${t.name}</div>
      <div style="min-width:60px;text-align:right">${rightSlotHtml}</div>
    </div>`;
}

export function livesHtml(value = 3, color = "var(--c-logic)") {
  const dots = [0, 1, 2].map((i) => `<span class="nx-life-dot${i < value ? " active" : ""}" style="--life-color:${color}">◆</span>`).join("");
  return `<div class="nx-lives"><span class="nx-lives-label">Nyawa</span><span class="nx-life-dots">${dots}</span></div>`;
}

export function answerFeedbackHtml(status, message) {
  if (!status) return "";
  return `<div class="nx-answer-feedback ${status}"><strong>${status === "correct" ? "BENAR" : "KURANG TEPAT"}</strong><span>${message}</span></div>`;
}

export function trialDoneHtml(color, score, max, note) {
  return `
    <div class="nx-trial-done">
      <div class="nx-trophy-wrap" style="color:${color}">${icon("trophy", { size: 28 })}</div>
      <div class="nx-trial-done-title nx-display">Trial Selesai</div>
      ${note ? `<div class="nx-trial-done-note">${note}</div>` : ""}
      <div class="nx-trial-done-score nx-mono" style="color:${color}">${score} / ${max}</div>
      <button class="nx-btn" style="background:${color};color:#08080f" data-action="exit-trial">Kembali ke Arena</button>
    </div>`;
}
