import { trialHeaderHtml, livesHtml, answerFeedbackHtml, trialDoneHtml } from "../shared/trialParts.js";
import { renderFlowchart } from "../shared/flowchart.js";
import { genFlowchart, normalizeFlowchart } from "../game/numericGen.js";

const KEYS = ["7", "8", "9", "4", "5", "6", "1", "2", "3", "±", "0", "⌫"];

export function mountNumericTrial(container, settings, { onFinish, onExit }) {
  const ROUNDS = settings.rounds, TIME = settings.time;
  const customQuestions = Array.isArray(settings.questions) ? settings.questions : [];
  const makeFlow = (index) => customQuestions.length ? normalizeFlowchart(customQuestions[index % customQuestions.length]) : genFlowchart(settings.difficulty);

  let round = 0;
  let flow = makeFlow(0);
  let score = 0;
  let timeLeft = TIME;
  let done = false;
  let feedback = "";
  let feedbackStatus = null;
  let lives = 3;
  let timerId = null;
  let advancing = false;
  let inputStr = "";

  function clearTimer() { if (timerId) { clearTimeout(timerId); timerId = null; } }
  function finishIfDone() { if (done) { clearTimer(); onFinish(score); } }

  function tick() {
    clearTimer();
    if (done) return;
    if (timeLeft <= 0) { advance(true); return; }
    timerId = setTimeout(() => { timeLeft -= 1; patchTimer(); tick(); }, 1000);
  }

  // Update HANYA elemen timer, tanpa render ulang seluruh DOM (mencegah kedip & reset scroll/fokus).
  function patchTimer() {
    const fill = container.querySelector("#nx-timer-fill");
    const label = container.querySelector("#nx-timer-label");
    if (fill) fill.style.width = `${(timeLeft / TIME) * 100}%`;
    if (label) label.textContent = `${timeLeft}s tersisa`;
  }

  function advance(timedOut = false) {
    if (advancing) return;
    if (timedOut) {
      feedbackStatus = "incorrect";
      feedback = settings.revealAnswer ? `Waktu habis — jawaban benar: ${flow.answer}` : "Waktu habis.";
      lives = Math.max(0, lives - 1);
      if (lives <= 0) { done = true; render(); finishIfDone(); return; }
    }
    if (round + 1 >= ROUNDS) { done = true; render(); finishIfDone(); return; }
    advancing = true;
    render();
    setTimeout(() => {
      advancing = false;
      round += 1; flow = makeFlow(round); feedbackStatus = null; feedback = ""; timeLeft = TIME; inputStr = "";
      render(); tick();
    }, 650);
  }

  function pressKey(k) {
    if (done || advancing) return;
    if (k === "⌫") inputStr = inputStr.slice(0, -1);
    else if (k === "±") inputStr = inputStr.startsWith("-") ? inputStr.slice(1) : (inputStr ? `-${inputStr}` : "-");
    else if (inputStr.replace("-", "").length < 7) inputStr += k;
    updateDisplay();
  }

  function updateDisplay() {
    const disp = container.querySelector("#nx-numeric-display");
    if (disp) disp.textContent = inputStr || "0";
    const submitBtn = container.querySelector("#nx-numeric-submit");
    if (submitBtn) submitBtn.disabled = inputStr === "" || inputStr === "-";
  }

  function submit() {
    if (done || advancing || inputStr === "" || inputStr === "-") return;
    const correct = Number(inputStr) === flow.answer;
    if (correct) {
      score += 20; feedbackStatus = "correct"; feedback = "Jawaban tepat. Lanjut ke flowchart berikutnya.";
      advance();
    } else {
      feedbackStatus = "incorrect";
      feedback = settings.revealAnswer ? `Jawaban benar: ${flow.answer}` : "Periksa lagi alur operasinya.";
      lives = Math.max(0, lives - 1);
      if (lives <= 0) { done = true; render(); finishIfDone(); } else { advance(); }
    }
  }

  function render() {
    const rightSlot = `<div class="nx-header-status">${livesHtml(lives, "var(--c-numeric)")}<span class="nx-mono" style="color:var(--c-numeric)">${score} pts</span></div>`;
    let body;
    if (!done) {
      body = `
        <div class="nx-bar-track"><div class="nx-bar-fill" id="nx-timer-fill" style="width:${(timeLeft / TIME) * 100}%;background:var(--c-numeric)"></div></div>
        <div class="nx-trial-context">
          <span>FLOWCHART ${String(round + 1).padStart(2, "0")} / ${String(ROUNDS).padStart(2, "0")}</span>
          <span id="nx-timer-label">${timeLeft}s tersisa</span>
          <span>Lacak nilai akhir Output</span>
        </div>
        ${renderFlowchart(flow.steps)}
        <div class="nx-keypad-wrap">
          <div class="nx-keypad-display"><span class="nx-keypad-display-label">Output =</span><span id="nx-numeric-display" class="nx-mono">${inputStr || "0"}</span></div>
          <div class="nx-keypad-grid">
            ${KEYS.map((k) => `<button type="button" class="nx-keypad-btn${["±", "⌫"].includes(k) ? " nx-keypad-btn-fn" : ""}" data-key="${k}" ${advancing ? "disabled" : ""}>${k}</button>`).join("")}
          </div>
          <button class="nx-btn nx-btn-block" id="nx-numeric-submit" style="background:var(--c-numeric)" ${advancing || inputStr === "" ? "disabled" : ""}>Submit Jawaban</button>
        </div>
        ${answerFeedbackHtml(feedbackStatus, feedback)}
      `;
    } else {
      body = trialDoneHtml("var(--c-numeric)", score, ROUNDS * 20);
    }
    container.innerHTML = `<div class="nx-panel">${trialHeaderHtml("numeric", rightSlot)}${body}</div>`;

    container.querySelector('[data-action="exit-trial"]')?.addEventListener("click", onExit);
    container.querySelectorAll("[data-key]").forEach((btn) => btn.addEventListener("click", () => pressKey(btn.dataset.key)));
    container.querySelector("#nx-numeric-submit")?.addEventListener("click", submit);
  }

  render();
  tick();

  return () => { clearTimer(); container.innerHTML = ""; };
}
