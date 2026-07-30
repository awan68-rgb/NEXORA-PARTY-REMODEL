import { trialHeaderHtml, livesHtml, answerFeedbackHtml, trialDoneHtml } from "../shared/trialParts.js";
import { icon } from "../icons.js";
import { buildCase, buildCustomCase, parseQuery, applyQuery } from "../game/logicGen.js";

function esc(s) { return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

export function mountLogicTrial(container, settings, { onFinish, onExit }) {
  const TIME = settings.time;
  const data = buildCustomCase(settings) || buildCase(settings.suspectCount, settings.difficulty);

  let queryText = "SELECT * FROM tersangka";
  let result = null;
  let queryError = null;
  let selectedId = null;
  let timeLeft = TIME;
  let wrongAttempts = 0;
  let feedbackStatus = null;
  let feedback = "";
  let lives = 3;
  let done = false;
  let score = 0;
  let timerId = null;

  function clearTimer() { if (timerId) { clearTimeout(timerId); timerId = null; } }
  function finishIfDone() { if (done) { clearTimer(); onFinish(score); } }

  function tick() {
    clearTimer();
    if (done) return;
    if (timeLeft <= 0) { lives = 0; feedbackStatus = "incorrect"; feedback = "Waktu investigasi habis. Berkas kasus ditutup."; done = true; render(); finishIfDone(); return; }
    timerId = setTimeout(() => { timeLeft -= 1; patchTimer(); tick(); }, 1000);
  }

  // Patch parsial — hanya elemen jam & progress bar yang diperbarui tiap detik, bukan seluruh layar.
  function patchTimer() {
    const fill = container.querySelector("#nx-timer-fill");
    const label = container.querySelector("#nx-timer-label");
    if (fill) fill.style.width = `${(timeLeft / TIME) * 100}%`;
    if (label) label.textContent = `${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}`;
  }

  function runQuery() {
    const parsed = parseQuery(queryText);
    if (parsed.error) { queryError = parsed.error; result = null; render(); return; }
    queryError = null;
    const rows = applyQuery(data.suspects, parsed.cols, parsed.conds || []);
    result = { cols: parsed.cols, rows };
    render();
  }

  function accuse() {
    if (selectedId === null || done) return;
    if (String(selectedId) === String(data.target.id)) {
      score = Math.max(100 - wrongAttempts * 15, 20);
      feedbackStatus = "correct"; feedback = "Tepat. Bukti-bukti mengarah kepadanya — kasus ditutup.";
      render();
      setTimeout(() => { done = true; render(); finishIfDone(); }, 650);
    } else {
      wrongAttempts += 1; lives = Math.max(0, lives - 1);
      feedbackStatus = "incorrect"; feedback = "Bukan dia. Cocokkan lagi setiap petunjuk dengan hasil query Anda.";
      if (lives <= 0) { done = true; }
      render();
      finishIfDone();
    }
  }

  function render() {
    const rightSlot = `<div class="nx-header-status">${livesHtml(lives, "var(--c-logic)")}<span class="nx-mono" id="nx-timer-label" style="color:var(--c-logic)">${Math.floor(timeLeft / 60)}:${String(timeLeft % 60).padStart(2, "0")}</span></div>`;
    let body;
    if (!done) {
      const deductions = (data.deductions || []).length
        ? data.deductions.map((d, i) => `<div><span>${String(i + 1).padStart(2, "0")}</span>${esc(d)}</div>`).join("")
        : `<div><span>—</span>Belum ada petunjuk deduksi untuk kasus ini.</div>`;

      const resultBlock = result ? `
        <div class="nx-results-heading">
          <div><span class="nx-kicker">Hasil Pencarian</span><h3>${result.rows.length} nama cocok dengan kriteria</h3></div>
          <span class="nx-results-tip">Klik satu baris untuk menandai tersangka</span>
        </div>
        <div class="nx-table-wrap">
          <table class="nx-table">
            <thead><tr>${result.cols.map((c) => `<th>${c}</th>`).join("")}</tr></thead>
            <tbody>
              ${result.rows.map((s) => `
                <tr data-id="${s.id}" class="${String(selectedId) === String(s.id) ? "selected" : ""}">
                  ${result.cols.map((c) => `<td>${c === "tinggi" ? `${esc(s[c])} cm` : esc(s[c])}</td>`).join("")}
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
        <div class="nx-accuse-bar">
          <span>${selectedId === null ? "Pilih satu nama dari daftar untuk melanjutkan." : "Nama sudah ditandai — siap diajukan sebagai tersangka utama."}</span>
          <button class="nx-btn" style="background:var(--c-logic)" id="nx-accuse-btn" ${selectedId === null ? "disabled" : ""}>Ajukan Tuduhan</button>
        </div>` : "";

      body = `
        <div class="nx-bar-track"><div class="nx-bar-fill" id="nx-timer-fill" style="width:${(timeLeft / TIME) * 100}%;background:var(--c-logic)"></div></div>
        <div class="nx-noir-dossier">
          <div class="nx-noir-dossier-tag">Berkas Kasus · Rahasia</div>
          <h2 class="nx-display">Siapa yang sebenarnya bertanggung jawab?</h2>
          ${data.story ? `<p>${esc(data.story)}</p>` : ""}
        </div>
        <section class="nx-evidence-block">
          <div class="nx-block-heading"><span class="nx-block-icon">${icon("search", { size: 13 })}</span><div><b>Petunjuk Deduksi</b><small>Cocokkan setiap poin dengan hasil pencarian Anda</small></div></div>
          <div class="nx-deduction-list">${deductions}</div>
        </section>
        <section class="nx-console">
          <div class="nx-console-head">
            <div><span class="nx-kicker">Terminal Pencarian</span><h3>Cari di data tersangka</h3></div>
            <span class="nx-row-count">${data.suspects.length} data</span>
          </div>
          <div class="nx-db-hint"><span class="nx-db-dot"></span> Sumber data <b>tersangka</b> siap dicari. Jalankan <span class="nx-mono">SELECT *</span> untuk melihat semua kolom yang tersedia.</div>
          <textarea class="nx-textarea nx-mono" id="nx-query-input" rows="2" spellcheck="false">${esc(queryText)}</textarea>
          <div class="nx-query-actions">
            <div class="nx-query-hint">Contoh: <span class="nx-mono">SELECT nama, bulan FROM tersangka WHERE goldar = 'AB'</span><br />Gabungkan beberapa syarat dengan <span class="nx-mono">AND</span> untuk mempersempit hasil.</div>
            <button class="nx-btn nx-btn-sm" style="background:var(--c-logic)" id="nx-run-query">Cari</button>
          </div>
        </section>
        ${queryError ? `<div class="nx-query-error">⚠ ${esc(queryError)}</div>` : ""}
        ${resultBlock}
        ${answerFeedbackHtml(feedbackStatus, feedback)}
      `;
    } else {
      const note = score > 0 ? `Tersangka berhasil diungkap: ${esc(data.target.nama)}` : `Pelaku sebenarnya adalah ${esc(data.target.nama)} — kali ini lolos.`;
      body = trialDoneHtml("var(--c-logic)", score, 100, note);
    }
    container.innerHTML = `<div class="nx-panel nx-panel-noir">${trialHeaderHtml("logic", rightSlot)}${body}</div>`;

    container.querySelector('[data-action="exit-trial"]')?.addEventListener("click", onExit);
    const queryInput = container.querySelector("#nx-query-input");
    if (queryInput) queryInput.addEventListener("input", (e) => { queryText = e.target.value; });
    container.querySelector("#nx-run-query")?.addEventListener("click", runQuery);
    container.querySelectorAll("[data-id]").forEach((row) => {
      row.addEventListener("click", () => { selectedId = row.dataset.id; render(); });
    });
    container.querySelector("#nx-accuse-btn")?.addEventListener("click", accuse);
  }

  render();
  tick();

  return () => { clearTimer(); container.innerHTML = ""; };
}
