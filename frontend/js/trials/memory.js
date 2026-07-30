import { trialHeaderHtml, livesHtml, trialDoneHtml } from "../shared/trialParts.js";
import { CODE_LINES, buildMemoryQuestions, normalizeMemoryQuestions } from "../game/memoryGen.js";

function esc(s) { return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

export function mountMemoryTrial(container, settings, { onFinish, onExit }) {
  const codeLines = Array.isArray(settings.codeLines) && settings.codeLines.length ? settings.codeLines : CODE_LINES;
  const customQ = normalizeMemoryQuestions(settings.questions, settings.questionCount);
  const questions = customQ.length ? customQ : buildMemoryQuestions(settings.questionCount);
  const ANSWER_TIME = settings.answerTime || 0;

  let phase = "memorize"; // memorize -> quiz -> done
  let memTimeLeft = settings.memorizeTime;
  let qIndex = 0;
  let qTimeLeft = ANSWER_TIME;
  let selected = null;
  let locked = false;
  let score = 0;
  let lives = 3;
  let done = false;
  let timerId = null;

  function clearTimer() { if (timerId) { clearTimeout(timerId); timerId = null; } }
  function finishIfDone() { if (done) { clearTimer(); onFinish(score); } }

  function startQuiz() { phase = "quiz"; qTimeLeft = ANSWER_TIME; render(); tickQuiz(); }

  function tickMemorize() {
    clearTimer();
    if (memTimeLeft <= 0) { startQuiz(); return; }
    timerId = setTimeout(() => { memTimeLeft -= 1; patchMemorizeTimer(); tickMemorize(); }, 1000);
  }
  function tickQuiz() {
    clearTimer();
    if (!ANSWER_TIME || locked) return;
    if (qTimeLeft <= 0) { answer(-1); return; }
    timerId = setTimeout(() => { qTimeLeft -= 1; patchQuizTimer(); tickQuiz(); }, 1000);
  }

  function patchMemorizeTimer() {
    const fill = container.querySelector("#nx-timer-fill");
    const label = container.querySelector("#nx-timer-label");
    if (fill) fill.style.width = `${(memTimeLeft / settings.memorizeTime) * 100}%`;
    if (label) label.textContent = `${memTimeLeft}s tersisa`;
  }
  function patchQuizTimer() {
    const fill = container.querySelector("#nx-timer-fill");
    const label = container.querySelector("#nx-timer-label");
    if (fill) fill.style.width = `${(qTimeLeft / ANSWER_TIME) * 100}%`;
    if (label) label.textContent = `${qTimeLeft}s`;
  }

  function answer(idx) {
    if (locked || phase !== "quiz") return;
    locked = true; clearTimer();
    selected = idx;
    const q = questions[qIndex];
    const correct = idx === q.correct;
    if (correct) score += 10; else lives = Math.max(0, lives - 1);
    render();
    setTimeout(() => {
      if (lives <= 0 || qIndex + 1 >= questions.length) { done = true; phase = "done"; render(); finishIfDone(); return; }
      qIndex += 1; selected = null; locked = false; qTimeLeft = ANSWER_TIME;
      render(); tickQuiz();
    }, 900);
  }

  function render() {
    const rightSlot = phase === "quiz" ? `<div class="nx-header-status">${livesHtml(lives, "var(--c-memory)")}<span class="nx-mono" style="color:var(--c-memory)">${score} pts</span></div>` : "";
    let body;

    if (phase === "memorize") {
      body = `
        <div class="nx-bar-track"><div class="nx-bar-fill" id="nx-timer-fill" style="width:${(memTimeLeft / settings.memorizeTime) * 100}%;background:var(--c-memory)"></div></div>
        <div class="nx-trial-context"><span>MODE HAFALAN</span><span id="nx-timer-label">${memTimeLeft}s tersisa</span><span>Pelajari tiap baris</span></div>
        <div class="nx-code-panel nx-mono">${codeLines.map((line, i) => `<div class="nx-code-line"><span class="nx-code-lineno">${i + 1}</span><span>${esc(line) || "&nbsp;"}</span></div>`).join("")}</div>
        <div class="nx-actions-row"><button class="nx-btn" style="background:var(--c-memory)" id="nx-skip-memorize">Saya sudah siap →</button></div>
      `;
    } else if (phase === "quiz") {
      const q = questions[qIndex];
      body = `
        ${ANSWER_TIME ? `<div class="nx-bar-track"><div class="nx-bar-fill" id="nx-timer-fill" style="width:${(qTimeLeft / ANSWER_TIME) * 100}%;background:var(--c-memory)"></div></div>` : ""}
        <div class="nx-trial-context"><span>RECALL ${String(qIndex + 1).padStart(2, "0")} / ${String(questions.length).padStart(2, "0")}</span><span id="nx-timer-label">${ANSWER_TIME ? `${qTimeLeft}s` : "Tanpa batas waktu"}</span><span>Ingat kode dengan tepat</span></div>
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
      body = trialDoneHtml("var(--c-memory)", score, questions.length * 10);
    }

    container.innerHTML = `<div class="nx-panel">${trialHeaderHtml("memory", rightSlot)}${body}</div>`;
    container.querySelector('[data-action="exit-trial"]')?.addEventListener("click", onExit);
    container.querySelector("#nx-skip-memorize")?.addEventListener("click", () => { clearTimer(); startQuiz(); });
    container.querySelectorAll("[data-idx]").forEach((btn) => btn.addEventListener("click", () => answer(Number(btn.dataset.idx))));
  }

  render();
  tickMemorize();

  return () => { clearTimer(); container.innerHTML = ""; };
}
