import { icon } from "../icons.js";
import { api } from "../api.js";
import { TRIAL_META, PRESETS } from "../game/constants.js";
import { ALL_TOPOS } from "../game/spatialGen.js";
import { renderTopoPreview } from "../shared/topology.js";

function esc(s) { return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
function uid() { return Math.random().toString(36).slice(2, 9); }

export function renderAdmin(container, { settings, gameMeta, onBack, onSettingsSaved, onGameMetaSaved }) {
  let tab = "settings"; // settings | questions | identity | leaderboard
  let qTrial = "numeric"; // sub-tab for questions
  let local = clone(settings);
  let meta = clone(gameMeta || {});
  let savedFlash = "";
  let leaderboard = null;
  let leaderboardError = "";

  function flash(msg) { savedFlash = msg; render(); setTimeout(() => { savedFlash = ""; render(); }, 2200); }

  async function saveSettings() {
    const res = await api.saveSettings(local);
    if (res.ok) { onSettingsSaved(res.data); flash("Pengaturan tersimpan."); } else flash(res.message || "Gagal menyimpan.");
  }
  async function saveMeta() {
    const res = await api.saveGameMeta(meta);
    if (res.ok) { onGameMetaSaved(res.data); flash("Identitas game tersimpan."); } else flash(res.message || "Gagal menyimpan.");
  }
  async function loadLeaderboard() {
    const res = await api.getLeaderboard();
    if (res.ok) leaderboard = res.data; else leaderboardError = res.message || "Gagal memuat papan skor.";
    render();
  }
  async function resetScores() {
    if (!confirm("Reset semua skor sesi saat ini?")) return;
    await api.resetScores();
    flash("Skor sesi direset.");
  }

  // ---------------- SETTINGS TAB ----------------
  function settingsTabHtml() {
    return Object.keys(TRIAL_META).map((key) => {
      const t = TRIAL_META[key];
      const s = local[key];
      const diffButtons = ["mudah", "sedang", "sulit"].map((d) => `<button type="button" class="nx-diff-btn ${s.difficulty === d ? "active" : ""}" data-trial="${key}" data-diff="${d}">${d}</button>`).join("");

      let fields = "";
      if (key === "numeric") {
        fields = `
          <div class="nx-field-grid">
            <div><label class="nx-field-label">Jumlah ronde</label><input class="nx-input-num" type="number" min="1" data-trial="numeric" data-field="rounds" value="${s.rounds}" /></div>
            <div><label class="nx-field-label">Waktu / ronde (detik)</label><input class="nx-input-num" type="number" min="5" data-trial="numeric" data-field="time" value="${s.time}" /></div>
          </div>
          <label class="nx-toggle-row"><input type="checkbox" data-trial="numeric" data-field="revealAnswer" ${s.revealAnswer ? "checked" : ""} /> Tampilkan jawaban benar saat salah/timeout</label>`;
      } else if (key === "logic") {
        fields = `
          <div class="nx-field-grid">
            <div><label class="nx-field-label">Jumlah tersangka (acak)</label><input class="nx-input-num" type="number" min="10" data-trial="logic" data-field="suspectCount" value="${s.suspectCount}" /></div>
            <div><label class="nx-field-label">Waktu investigasi (detik)</label><input class="nx-input-num" type="number" min="30" data-trial="logic" data-field="time" value="${s.time}" /></div>
          </div>
          <label class="nx-field-label">Cerita kasus</label>
          <textarea class="nx-textarea" rows="2" data-trial="logic" data-field="story">${esc(s.story)}</textarea>`;
      } else if (key === "memory") {
        fields = `
          <div class="nx-field-grid">
            <div><label class="nx-field-label">Waktu hafalan (detik)</label><input class="nx-input-num" type="number" min="30" data-trial="memory" data-field="memorizeTime" value="${s.memorizeTime}" /></div>
            <div><label class="nx-field-label">Jumlah soal recall</label><input class="nx-input-num" type="number" min="4" data-trial="memory" data-field="questionCount" value="${s.questionCount}" /></div>
            <div><label class="nx-field-label">Waktu jawab / soal (detik, 0 = tanpa batas)</label><input class="nx-input-num" type="number" min="0" data-trial="memory" data-field="answerTime" value="${s.answerTime}" /></div>
          </div>`;
      } else if (key === "spatial") {
        fields = `
          <div class="nx-field-grid">
            <div><label class="nx-field-label">Jumlah ronde</label><input class="nx-input-num" type="number" min="1" data-trial="spatial" data-field="rounds" value="${s.rounds}" /></div>
            <div><label class="nx-field-label">Waktu / ronde (detik)</label><input class="nx-input-num" type="number" min="5" data-trial="spatial" data-field="time" value="${s.time}" /></div>
          </div>`;
      }

      return `
        <div class="nx-admin-card">
          <div class="nx-admin-head" style="color:${t.color}">${icon(t.icon, { size: 18 })}<b class="nx-display" style="color:var(--text)">${t.name}</b></div>
          <div class="nx-diff-row">${diffButtons}</div>
          ${fields}
        </div>`;
    }).join("") + `<button class="nx-btn nx-btn-block" id="nx-save-settings">${icon("check", { size: 15 })} Simpan Semua Pengaturan</button>`;
  }

  // ---------------- QUESTIONS TAB ----------------
  const SHAPE_LABEL = { terminal: "Start / End", process: "Proses", decision: "Decision" };

  function shapeVisual(step, qIdx, stepIdx) {
    const base = `data-numeric-q="${qIdx}" data-numeric-step="${stepIdx}"`;
    if (step.type === "decision") {
      return `
        <div class="nx-shape-decision-vis">
          <input class="nx-shape-input" ${base} data-numeric-shape-field="text" value="${esc(step.text || "")}" placeholder="Kondisi, mis. x > y ?" />
        </div>
        <div class="nx-shape-branch-inputs">
          <div class="nx-shape-branch-field"><label>Jika YA</label><input class="nx-input nx-input-sm" ${base} data-numeric-shape-field="yes" value="${esc(step.yes || "")}" placeholder="mis. y = y + 1" /></div>
          <div class="nx-shape-branch-field"><label>Jika TIDAK</label><input class="nx-input nx-input-sm" ${base} data-numeric-shape-field="no" value="${esc(step.no || "")}" placeholder="mis. x = x - 1" /></div>
        </div>`;
    }
    const cls = step.type === "terminal" ? "nx-shape-terminal-vis" : "nx-shape-process-vis";
    const placeholder = step.type === "terminal" ? "Mulai / Selesai" : "mis. x = x + 1";
    return `<div class="${cls}"><input class="nx-shape-input" ${base} data-numeric-shape-field="text" value="${esc(step.text || "")}" placeholder="${placeholder}" /></div>`;
  }

  function numericQuestionsHtml() {
    const list = local.numeric.questions || [];
    return `
      <div class="nx-numeric-editor-head"><b>Soal kustom Flowforge (opsional)</b><button class="nx-btn nx-btn-sm" id="nx-add-numeric-q">${icon("plus", { size: 13 })} Tambah Flowchart</button></div>
      <p class="nx-timer-hint">Kosongkan untuk memakai generator acak bawaan. Susun alur dengan shape di bawah — tinggal ketik langsung di dalam tiap shape, urutan bisa diseret (drag) atau pakai tombol panah.</p>
      ${list.map((q, qi) => `
        <div class="nx-numeric-question">
          <div class="nx-numeric-question-head"><b>Flowchart #${qi + 1}</b><button class="nx-icon-danger" data-remove-numeric="${qi}">${icon("trash", { size: 12 })} Hapus</button></div>
          <div class="nx-shape-list" data-shape-list="${qi}">
            ${(q.steps || []).map((step, si) => `
              <div class="nx-shape-item" draggable="true" data-shape-item="${qi}:${si}">
                <span class="nx-shape-drag" title="Seret untuk urutkan">${icon("sliders", { size: 14, cls: "nx-shape-drag-icon" })}</span>
                <div class="nx-shape-body">
                  <span class="nx-shape-type-badge nx-shape-badge-${step.type}">${SHAPE_LABEL[step.type] || step.type}</span>
                  <div class="nx-shape-visual-wrap">${shapeVisual(step, qi, si)}</div>
                </div>
                <div class="nx-shape-actions">
                  <button type="button" class="nx-shape-move-btn" data-move-up="${qi}:${si}" title="Naik">▲</button>
                  <button type="button" class="nx-shape-move-btn" data-move-down="${qi}:${si}" title="Turun">▼</button>
                  <button type="button" class="nx-shape-del-btn" data-del-step="${qi}:${si}" title="Hapus shape">${icon("trash", { size: 12 })}</button>
                </div>
              </div>`).join("") || `<p class="nx-timer-hint">Belum ada shape. Tambahkan dari toolbar di bawah.</p>`}
          </div>
          <div class="nx-shape-toolbar">
            <button type="button" class="nx-btn nx-btn-sm nx-btn-ghost" data-add-shape="${qi}:terminal">${icon("plus", { size: 12 })} Start/End</button>
            <button type="button" class="nx-btn nx-btn-sm nx-btn-ghost" data-add-shape="${qi}:process">${icon("plus", { size: 12 })} Proses</button>
            <button type="button" class="nx-btn nx-btn-sm nx-btn-ghost" data-add-shape="${qi}:decision">${icon("plus", { size: 12 })} Decision</button>
          </div>
          <label class="nx-field-label" style="margin-top:6px">Jawaban akhir (Output)</label>
          <input class="nx-input-num" type="number" data-numeric-idx="${qi}" data-numeric-field="answer" value="${q.answer ?? 0}" />
        </div>`).join("") || `<p class="nx-timer-hint">Belum ada soal kustom.</p>`}
    `;
  }

  function logicQuestionsHtml() {
    const s = local.logic;
    const suspects = s.suspects || [];
    return `
      <div class="nx-editor-section-title"><span class="nx-section-number">1</span><div><b>Import data tersangka</b><small>Unggah file Excel (.xlsx / .xlsm) berkolom nama, bulan, kota, pekerjaan, goldar, status, tinggi — atau tempel CSV manual</small></div></div>
      <label class="nx-btn nx-btn-sm nx-btn-ghost nx-file-btn">${icon("upload", { size: 14 })} Pilih file .xlsx / .xlsm
        <input type="file" id="nx-suspects-file" accept=".xlsx,.xlsm,.xls,.csv" style="display:none" />
      </label>
      <span id="nx-file-name" class="nx-timer-hint" style="margin-left:10px"></span>
      <div class="nx-room-divider" style="margin:16px 0"><span>atau tempel CSV</span></div>
      <textarea class="nx-textarea nx-mono" rows="3" id="nx-suspects-csv" placeholder="Budi Santoso,Januari,Jakarta,Programmer,A,Lajang,175"></textarea>
      <div class="nx-actions-row" style="margin-top:10px"><button class="nx-btn nx-btn-sm" id="nx-import-suspects">Import ke daftar</button></div>

      <div class="nx-suspect-workspace">
        <div class="nx-suspect-workspace-head">
          <b>${suspects.length} tersangka kustom</b>
          ${suspects.length ? `<span class="nx-target-badge">Target: ${esc((suspects.find((x) => String(x.id) === String(s.targetId)) || suspects[0])?.nama || "-")}</span>` : ""}
        </div>
        ${suspects.length ? `
        <div class="nx-table-wrap" style="max-height:220px">
          <table class="nx-table"><thead><tr><th></th><th>Nama</th><th>Bulan</th><th>Kota</th><th>Pekerjaan</th><th>Goldar</th><th>Tinggi</th></tr></thead>
          <tbody>${suspects.map((sp) => `<tr><td><input type="radio" name="nx-target" data-target-id="${sp.id}" ${String(s.targetId) === String(sp.id) ? "checked" : ""} /></td><td>${esc(sp.nama)}</td><td>${esc(sp.bulan)}</td><td>${esc(sp.kota)}</td><td>${esc(sp.pekerjaan)}</td><td>${esc(sp.goldar)}</td><td>${sp.tinggi}</td></tr>`).join("")}</tbody></table>
        </div>` : `<p class="nx-timer-hint">Belum ada tersangka kustom — trial memakai generator acak.</p>`}
      </div>

      <div class="nx-editor-section-title"><span class="nx-section-number">2</span><div><b>Petunjuk Deduksi</b><small>Satu-satunya sumber petunjuk yang dilihat pemain saat investigasi</small></div></div>
      <div id="nx-deductions-list">${(s.deductions || []).map((d, i) => `<div class="nx-inline-editor"><input class="nx-input" data-deduction-idx="${i}" value="${esc(d)}" placeholder="mis. Pelaku lahir di bulan Januari" /><button class="nx-icon-danger" data-remove-deduction="${i}">${icon("trash", { size: 12 })}</button></div>`).join("")}</div>
      <button class="nx-btn nx-btn-sm nx-btn-ghost" id="nx-add-deduction">${icon("plus", { size: 13 })} Tambah Deduksi</button>
    `;
  }

  function optionEditor(prefix, i, q) {
    const opts = q.options && q.options.length ? q.options : ["", "", "", ""];
    return opts.map((opt, oi) => `
      <div class="nx-option-row">
        <input type="radio" name="${prefix}-correct-${i}" data-${prefix}-idx="${i}" data-${prefix}-correct-opt="${oi}" ${q.correct === oi ? "checked" : ""} />
        <input class="nx-input" data-${prefix}-idx="${i}" data-${prefix}-opt="${oi}" value="${esc(opt)}" placeholder="Opsi ${oi + 1}" />
      </div>`).join("");
  }

  function memoryQuestionsHtml() {
    const s = local.memory;
    const lines = (s.codeLines || []).join("\n");
    const qs = s.questions || [];
    return `
      <div class="nx-editor-section-title"><span class="nx-section-number">1</span><div><b>Source code untuk dihafal</b><small>Kosongkan untuk pakai contoh bawaan</small></div></div>
      <textarea class="nx-textarea nx-mono" rows="6" id="nx-code-lines">${esc(lines)}</textarea>

      <div class="nx-admin-subhead"><b>Soal recall kustom</b><button class="nx-btn nx-btn-sm" id="nx-add-memory-q">${icon("plus", { size: 13 })} Tambah</button></div>
      ${qs.map((q, i) => `
        <div class="nx-question-card">
          <div class="nx-numeric-question-head"><b>Soal #${i + 1}</b><button class="nx-icon-danger" data-remove-memory="${i}">${icon("trash", { size: 12 })} Hapus</button></div>
          <textarea class="nx-textarea" rows="2" data-memory-idx="${i}" data-memory-field="prompt" placeholder="Pertanyaan">${esc(q.prompt || "")}</textarea>
          ${optionEditor("memory", i, q)}
        </div>`).join("") || `<p class="nx-timer-hint">Belum ada soal kustom — generator otomatis akan dipakai.</p>`}
    `;
  }

  function spatialQuestionsHtml() {
    const qs = local.spatial.questions || [];
    return `
      <div class="nx-admin-subhead"><b>Soal Nodecraft kustom</b><button class="nx-btn nx-btn-sm" id="nx-add-spatial-q">${icon("plus", { size: 13 })} Tambah</button></div>
      ${qs.map((q, i) => {
        const topo = ALL_TOPOS.find((t) => t.id === q.topoId) || ALL_TOPOS[0];
        return `
        <div class="nx-question-card">
          <div class="nx-numeric-question-head"><b>Soal #${i + 1}</b><button class="nx-icon-danger" data-remove-spatial="${i}">${icon("trash", { size: 12 })} Hapus</button></div>
          <label class="nx-field-label">Topologi</label>
          <select class="nx-select" data-spatial-idx="${i}" data-spatial-field="topoId">
            ${ALL_TOPOS.map((t) => `<option value="${t.id}" ${t.id === (q.topoId || topo.id) ? "selected" : ""}>${t.name}</option>`).join("")}
          </select>
          <div class="nx-topo-preview">${renderTopoPreview(topo)}</div>
          <textarea class="nx-textarea" rows="2" data-spatial-idx="${i}" data-spatial-field="prompt" placeholder="Pertanyaan">${esc(q.prompt || "")}</textarea>
          ${optionEditor("spatial", i, q)}
        </div>`;
      }).join("") || `<p class="nx-timer-hint">Belum ada soal kustom — generator otomatis akan dipakai.</p>`}
    `;
  }

  function questionsTabHtml() {
    const subtabs = Object.keys(TRIAL_META).map((k) => `<button class="nx-admin-tab ${qTrial === k ? "active" : ""}" data-qtab="${k}">${TRIAL_META[k].name}</button>`).join("");
    let body = "";
    if (qTrial === "numeric") body = numericQuestionsHtml();
    else if (qTrial === "logic") body = logicQuestionsHtml();
    else if (qTrial === "memory") body = memoryQuestionsHtml();
    else body = spatialQuestionsHtml();
    return `<div class="nx-admin-tabs">${subtabs}</div><div class="nx-admin-card">${body}</div>
      <button class="nx-btn nx-btn-block" id="nx-save-questions">${icon("check", { size: 15 })} Simpan Soal Kustom</button>`;
  }

  // ---------------- IDENTITY TAB ----------------
  function identityTabHtml() {
    return Object.keys(TRIAL_META).map((key) => {
      const t = TRIAL_META[key];
      const m = meta[key] || { title: t.name, desc: t.desc };
      return `
        <div class="nx-admin-card">
          <div class="nx-admin-head" style="color:${t.color}">${icon(t.icon, { size: 18 })}<b class="nx-display" style="color:var(--text)">${key}</b></div>
          <div class="nx-meta-editor">
            <label class="nx-field-label">Judul tampilan</label>
            <input class="nx-input" data-meta-trial="${key}" data-meta-field="title" value="${esc(m.title)}" />
            <label class="nx-field-label" style="margin-top:10px">Deskripsi</label>
            <textarea class="nx-textarea" rows="2" data-meta-trial="${key}" data-meta-field="desc">${esc(m.desc)}</textarea>
          </div>
        </div>`;
    }).join("") + `<button class="nx-btn nx-btn-block" id="nx-save-meta">${icon("check", { size: 15 })} Simpan Identitas</button>`;
  }

  // ---------------- LEADERBOARD TAB ----------------
  function leaderboardTabHtml() {
    if (leaderboard === null) return `<div class="nx-lb-empty">Memuat papan skor…</div>`;
    if (leaderboardError) return `<div class="nx-lb-empty">${esc(leaderboardError)}</div>`;
    if (!leaderboard.length) return `<div class="nx-lb-empty">Belum ada skor tercatat.</div>`;
    return `
      <div class="nx-lb-table-wrap">
        <table class="nx-lb-table">
          <thead><tr><th>#</th><th>Pemain</th><th>Flowforge</th><th>Data Noir</th><th>Code Vault</th><th>Nodecraft</th><th>Total</th></tr></thead>
          <tbody>${leaderboard.map((row, i) => `<tr><td class="nx-lb-rank">${i + 1}</td><td>${esc(row.playerName)}</td><td>${row.numeric ?? "-"}</td><td>${row.logic ?? "-"}</td><td>${row.memory ?? "-"}</td><td>${row.spatial ?? "-"}</td><td class="nx-lb-total">${row.total}</td></tr>`).join("")}</tbody>
        </table>
      </div>
      <div class="nx-actions-row" style="margin-top:16px"><button class="nx-btn nx-btn-danger" id="nx-reset-scores">${icon("trash", { size: 14 })} Reset Skor Sesi</button></div>`;
  }

  function render() {
    let body;
    if (tab === "settings") body = settingsTabHtml();
    else if (tab === "questions") body = questionsTabHtml();
    else if (tab === "identity") body = identityTabHtml();
    else body = leaderboardTabHtml();

    container.innerHTML = `
      <div class="nx-panel">
        <div class="nx-panel-head">
          <button class="nx-back" id="nx-admin-back">${icon("arrow-left", { size: 15 })} Arena</button>
          <div class="nx-trial-label nx-display">Admin Panel</div>
          <span class="nx-mono nx-saved-check" style="font-size:12px">${savedFlash}</span>
        </div>
        <div class="nx-admin-tabs">
          <button class="nx-admin-tab ${tab === "settings" ? "active" : ""}" data-tab="settings">${icon("sliders", { size: 14 })} Pengaturan</button>
          <button class="nx-admin-tab ${tab === "questions" ? "active" : ""}" data-tab="questions">${icon("file-code", { size: 14 })} Soal Kustom</button>
          <button class="nx-admin-tab ${tab === "identity" ? "active" : ""}" data-tab="identity">${icon("type", { size: 14 })} Identitas Game</button>
          <button class="nx-admin-tab ${tab === "leaderboard" ? "active" : ""}" data-tab="leaderboard">${icon("trophy", { size: 14 })} Papan Skor</button>
        </div>
        ${body}
      </div>`;

    bindEvents();
  }

  function bindEvents() {
    container.querySelector("#nx-admin-back").addEventListener("click", onBack);
    container.querySelectorAll("[data-tab]").forEach((btn) => btn.addEventListener("click", () => {
      tab = btn.dataset.tab;
      if (tab === "leaderboard") { leaderboard = null; render(); loadLeaderboard(); return; }
      render();
    }));

    if (tab === "settings") {
      container.querySelectorAll("[data-diff]").forEach((btn) => btn.addEventListener("click", () => {
        const trial = btn.dataset.trial, diff = btn.dataset.diff;
        local[trial] = { ...local[trial], difficulty: diff, ...(PRESETS[trial][diff] || {}) };
        render();
      }));
      container.querySelectorAll("[data-trial][data-field]").forEach((el) => {
        el.addEventListener("change", () => {
          const trial = el.dataset.trial, field = el.dataset.field;
          let val = el.type === "checkbox" ? el.checked : el.type === "number" ? Number(el.value) : el.value;
          local[trial][field] = val;
        });
      });
      container.querySelector("#nx-save-settings").addEventListener("click", saveSettings);
    }

    if (tab === "questions") {
      container.querySelectorAll("[data-qtab]").forEach((btn) => btn.addEventListener("click", () => { qTrial = btn.dataset.qtab; render(); }));
      container.querySelector("#nx-save-questions")?.addEventListener("click", saveSettings);

      if (qTrial === "numeric") {
        container.querySelector("#nx-add-numeric-q")?.addEventListener("click", () => {
          local.numeric.questions = local.numeric.questions || [];
          local.numeric.questions.push({ steps: [{ type: "terminal", text: "Mulai" }, { type: "process", text: "" }, { type: "terminal", text: "Selesai" }], answer: 0 });
          render();
        });
        container.querySelectorAll("[data-remove-numeric]").forEach((btn) => btn.addEventListener("click", () => { local.numeric.questions.splice(Number(btn.dataset.removeNumeric), 1); render(); }));
        container.querySelectorAll("[data-numeric-idx][data-numeric-field='answer']").forEach((el) => el.addEventListener("change", () => { local.numeric.questions[Number(el.dataset.numericIdx)].answer = Number(el.value); }));

        // Toolbar: tambah shape baru ke flowchart tertentu
        container.querySelectorAll("[data-add-shape]").forEach((btn) => btn.addEventListener("click", () => {
          const [qi, type] = btn.dataset.addShape.split(":");
          const q = local.numeric.questions[Number(qi)];
          q.steps = q.steps || [];
          const blank = type === "decision" ? { type, text: "", yes: "", no: "" } : { type, text: "" };
          q.steps.push(blank);
          render();
        }));
        // Ketik langsung di dalam shape
        container.querySelectorAll("[data-numeric-shape-field]").forEach((el) => el.addEventListener("input", () => {
          const qi = Number(el.dataset.numericQ), si = Number(el.dataset.numericStep), field = el.dataset.numericShapeField;
          local.numeric.questions[qi].steps[si][field] = el.value;
        }));
        // Hapus / naik / turun shape
        container.querySelectorAll("[data-del-step]").forEach((btn) => btn.addEventListener("click", () => {
          const [qi, si] = btn.dataset.delStep.split(":").map(Number);
          local.numeric.questions[qi].steps.splice(si, 1);
          render();
        }));
        container.querySelectorAll("[data-move-up]").forEach((btn) => btn.addEventListener("click", () => {
          const [qi, si] = btn.dataset.moveUp.split(":").map(Number);
          if (si <= 0) return;
          const steps = local.numeric.questions[qi].steps;
          [steps[si - 1], steps[si]] = [steps[si], steps[si - 1]];
          render();
        }));
        container.querySelectorAll("[data-move-down]").forEach((btn) => btn.addEventListener("click", () => {
          const [qi, si] = btn.dataset.moveDown.split(":").map(Number);
          const steps = local.numeric.questions[qi].steps;
          if (si >= steps.length - 1) return;
          [steps[si + 1], steps[si]] = [steps[si], steps[si + 1]];
          render();
        }));
        // Drag & drop reorder shape (drop langsung ke posisi yang diinginkan)
        let dragFrom = null;
        container.querySelectorAll("[data-shape-item]").forEach((el) => {
          el.addEventListener("dragstart", () => { dragFrom = el.dataset.shapeItem; el.classList.add("nx-shape-dragging"); });
          el.addEventListener("dragend", () => { el.classList.remove("nx-shape-dragging"); });
          el.addEventListener("dragover", (e) => e.preventDefault());
          el.addEventListener("drop", (e) => {
            e.preventDefault();
            if (!dragFrom) return;
            const [fromQi, fromSi] = dragFrom.split(":").map(Number);
            const [toQi, toSi] = el.dataset.shapeItem.split(":").map(Number);
            if (fromQi !== toQi || fromSi === toSi) return;
            const steps = local.numeric.questions[fromQi].steps;
            const [moved] = steps.splice(fromSi, 1);
            steps.splice(toSi, 0, moved);
            dragFrom = null;
            render();
          });
        });
      } else if (qTrial === "logic") {
        async function importFromRows(rows) {
          local.logic.suspects = rows.map((r, i) => ({ id: i + 1, ...r }));
          if (!local.logic.targetId && local.logic.suspects.length) local.logic.targetId = local.logic.suspects[0].id;
          render();
        }
        container.querySelector("#nx-import-suspects")?.addEventListener("click", () => {
          const raw = container.querySelector("#nx-suspects-csv").value.trim();
          if (!raw) return;
          const rows = raw.split("\n").map((line) => line.split(",").map((c) => c.trim())).filter((c) => c.length >= 7)
            .map((r) => ({ nama: r[0], bulan: r[1], kota: r[2], pekerjaan: r[3], goldar: r[4], status: r[5], tinggi: Number(r[6]) }));
          importFromRows(rows);
        });
        container.querySelector("#nx-suspects-file")?.addEventListener("change", async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const nameLabel = container.querySelector("#nx-file-name");
          if (nameLabel) nameLabel.textContent = `Memproses "${file.name}"…`;
          try {
            if (typeof XLSX === "undefined") throw new Error("Pustaka pembaca Excel belum siap, coba lagi sesaat.");
            const buf = await file.arrayBuffer();
            const wb = XLSX.read(buf, { type: "array" });
            const sheet = wb.Sheets[wb.SheetNames[0]];
            const raw = XLSX.utils.sheet_to_json(sheet, { defval: "" });
            const norm = (k) => String(k).trim().toLowerCase();
            const pick = (obj, ...keys) => { for (const k of keys) if (obj[k] !== undefined && obj[k] !== "") return obj[k]; return ""; };
            const rows = raw.map((row) => {
              const obj = {}; Object.keys(row).forEach((k) => { obj[norm(k)] = row[k]; });
              return {
                nama: pick(obj, "nama", "name"),
                bulan: pick(obj, "bulan", "month"),
                kota: pick(obj, "kota", "city"),
                pekerjaan: pick(obj, "pekerjaan", "job", "profesi"),
                goldar: pick(obj, "goldar", "golongan darah", "blood"),
                status: pick(obj, "status"),
                tinggi: Number(pick(obj, "tinggi", "height") || 0),
              };
            }).filter((r) => r.nama);
            if (!rows.length) throw new Error("Tidak ada baris valid ditemukan di file ini.");
            await importFromRows(rows);
            if (nameLabel) nameLabel.textContent = `✓ ${rows.length} tersangka diimpor dari "${file.name}"`;
          } catch (err) {
            if (nameLabel) nameLabel.textContent = `Gagal membaca file: ${err.message}`;
          }
        });
        container.querySelectorAll("[data-target-id]").forEach((el) => el.addEventListener("change", () => { local.logic.targetId = el.dataset.targetId; }));
        container.querySelector("#nx-add-deduction")?.addEventListener("click", () => { local.logic.deductions = local.logic.deductions || []; local.logic.deductions.push(""); render(); });
        container.querySelectorAll("[data-deduction-idx]").forEach((el) => el.addEventListener("input", () => { local.logic.deductions[Number(el.dataset.deductionIdx)] = el.value; }));
        container.querySelectorAll("[data-remove-deduction]").forEach((btn) => btn.addEventListener("click", () => { local.logic.deductions.splice(Number(btn.dataset.removeDeduction), 1); render(); }));
      } else if (qTrial === "memory") {
        container.querySelector("#nx-code-lines")?.addEventListener("change", (e) => { local.memory.codeLines = e.target.value.split("\n"); });
        container.querySelector("#nx-add-memory-q")?.addEventListener("click", () => {
          local.memory.questions = local.memory.questions || [];
          local.memory.questions.push({ id: uid(), prompt: "", options: ["", "", "", ""], correct: 0 });
          render();
        });
        container.querySelectorAll("[data-remove-memory]").forEach((btn) => btn.addEventListener("click", () => { local.memory.questions.splice(Number(btn.dataset.removeMemory), 1); render(); }));
        bindOptionEditor("memory", local.memory.questions);
      } else if (qTrial === "spatial") {
        container.querySelector("#nx-add-spatial-q")?.addEventListener("click", () => {
          local.spatial.questions = local.spatial.questions || [];
          local.spatial.questions.push({ id: uid(), topoId: ALL_TOPOS[0].id, prompt: "", options: ["", "", "", ""], correct: 0 });
          render();
        });
        container.querySelectorAll("[data-remove-spatial]").forEach((btn) => btn.addEventListener("click", () => { local.spatial.questions.splice(Number(btn.dataset.removeSpatial), 1); render(); }));
        container.querySelectorAll("[data-spatial-idx][data-spatial-field]").forEach((el) => el.addEventListener("change", () => {
          const i = Number(el.dataset.spatialIdx), field = el.dataset.spatialField;
          local.spatial.questions[i][field] = el.value;
          if (field === "topoId") render();
        }));
        bindOptionEditor("spatial", local.spatial.questions);
      }
    }

    if (tab === "identity") {
      container.querySelectorAll("[data-meta-trial]").forEach((el) => el.addEventListener("change", () => {
        const trial = el.dataset.metaTrial, field = el.dataset.metaField;
        meta[trial] = meta[trial] || {};
        meta[trial][field] = el.value;
      }));
      container.querySelector("#nx-save-meta").addEventListener("click", saveMeta);
    }

    if (tab === "leaderboard") {
      container.querySelector("#nx-reset-scores")?.addEventListener("click", resetScores);
    }
  }

  function bindOptionEditor(prefix, list) {
    container.querySelectorAll(`[data-${prefix}-idx][data-${prefix}-field="prompt"]`).forEach((el) => el.addEventListener("input", () => { list[Number(el.dataset[`${prefix}Idx`])].prompt = el.value; }));
    container.querySelectorAll(`[data-${prefix}-idx][data-${prefix}-opt]`).forEach((el) => el.addEventListener("input", () => {
      const i = Number(el.dataset[`${prefix}Idx`]), oi = Number(el.dataset[`${prefix}Opt`]);
      list[i].options[oi] = el.value;
    }));
    container.querySelectorAll(`[data-${prefix}-idx][data-${prefix}-correct-opt]`).forEach((el) => el.addEventListener("change", () => {
      const i = Number(el.dataset[`${prefix}Idx`]), oi = Number(el.dataset[`${prefix}CorrectOpt`]);
      list[i].correct = oi;
    }));
  }

  render();
  return () => { container.innerHTML = ""; };
}
