import { trialHeaderHtml, livesHtml, trialDoneHtml } from "../shared/trialParts.js";
import { renderCubeTopology } from "../shared/topology.js";
import { TOPO_POOL, ALL_TOPOS, genSpatialQuestion, buildCustomSpatialQuestion } from "../game/spatialGen.js";

function esc(s) { return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

export function mountSpatialTrial(container, settings, { onFinish, onExit }) {
  const ROUNDS = settings.rounds, TIME = settings.time;
  const pool = TOPO_POOL[settings.difficulty] || TOPO_POOL.sedang;
  const customQuestions = Array.isArray(settings.questions) ? settings.questions : [];

  const makeQ = (index) => customQuestions.length
    ? buildCustomSpatialQuestion(customQuestions[index % customQuestions.length], ALL_TOPOS)
    : genSpatialQuestion(pool[Math.floor(Math.random() * pool.length)]);

  let round = 0;
  let q = makeQ(0);
  let score = 0;
  let timeLeft = TIME;
  let selected = null;
  let locked = false;
  let lives = 3;
  let done = false;
  let timerId = null;

  function clearTimer() { if (timerId) { clearTimeout(timerId); timerId = null; } }
  function finishIfDone() { if (done) { clearTimer(); onFinish(score); } }

  function tick() {
    clearTimer();
    if (done || locked) return;
    if (timeLeft <= 0) { answer(-1); return; }
    timerId = setTimeout(() => { timeLeft -= 1; patchTimer(); tick(); }, 1000);
  }

  function patchTimer() {
    const fill = container.querySelector("#nx-timer-fill");
    const label = container.querySelector("#nx-timer-label");
    if (fill) fill.style.width = `${(timeLeft / TIME) * 100}%`;
    if (label) label.textContent = `${timeLeft}s tersisa`;
  }

  function answer(idx) {
    if (locked) return;
    locked = true; selected = idx; clearTimer();
    const correct = idx === q.correct;
    if (correct) score += 15; else lives = Math.max(0, lives - 1);
    render();
    setTimeout(() => {
      if (lives <= 0 || round + 1 >= ROUNDS) { done = true; render(); finishIfDone(); return; }
      round += 1; q = makeQ(round); selected = null; locked = false; timeLeft = TIME;
      render(); tick();
    }, 750);
  }

  function render() {
    const rightSlot = `<div class="nx-header-status">${livesHtml(lives, "var(--c-spatial)")}<span class="nx-mono" style="color:var(--c-spatial)">${score} pts</span></div>`;
    let body;
    if (!done) {
      body = `
        <div class="nx-bar-track"><div class="nx-bar-fill" id="nx-timer-fill" style="width:${(timeLeft / TIME) * 100}%;background:var(--c-spatial)"></div></div>
        <div class="nx-spatial-context"><span>NODE ${String(round + 1).padStart(2, "0")} / ${String(ROUNDS).padStart(2, "0")}</span><span id="nx-timer-label">${timeLeft}s tersisa</span><span>Baca topologi kubus</span></div>
        <div class="nx-spatial-board">
          <div class="nx-spatial-board-label"><span>Susunan Kubus</span><span>${q.topo.nodes.length} node</span></div>
          ${renderCubeTopology(q.topo)}
        </div>
        <div class="nx-spatial-prompt"><h2>${esc(q.prompt)}</h2></div>
        <div class="nx-choice-col">
          ${q.options.map((opt, i) => {
            let cls = "nx-choice";
            if (locked) { if (i === q.correct) cls += " correct"; else if (i === selected) cls += " wrong"; }
            return `<button class="${cls}" data-idx="${i}" ${locked ? "disabled" : ""}><span class="nx-mono">${esc(opt)}</span></button>`;
          }).join("")}
        </div>
      `;
    } else {
      body = trialDoneHtml("var(--c-spatial)", score, ROUNDS * 15);
    }
    container.innerHTML = `<div class="nx-panel">${trialHeaderHtml("spatial", rightSlot)}${body}</div>`;
    container.querySelector('[data-action="exit-trial"]')?.addEventListener("click", onExit);
    container.querySelectorAll("[data-idx]").forEach((btn) => btn.addEventListener("click", () => answer(Number(btn.dataset.idx))));
  }

  render();
  tick();

  return () => { clearTimer(); container.innerHTML = ""; };
}
