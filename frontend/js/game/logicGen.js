import { rand, shuffle } from "./random.js";

export const BULAN = ["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];
export const KOTA = ["Jakarta","Bandung","Surabaya","Medan","Semarang","Yogyakarta","Makassar","Denpasar"];
export const PEKERJAAN = ["Programmer","Dokter","Guru","Pengacara","Koki","Polisi","Wiraswasta","Seniman"];
export const GOLDAR = ["A","B","AB","O"];
export const STATUS = ["Menikah","Lajang"];
const FIRST = ["Bagas","Citra","Dimas","Eka","Fajar","Gita","Hendra","Indah","Joko","Kartika","Lukman","Maya","Nanda","Oki","Putri","Rian","Sari","Tono","Umi","Vino","Wulan","Yoga","Zahra","Bayu","Diah"];
const LAST = ["Saputra","Wijaya","Kurniawan","Pratama","Santoso","Hidayat","Permata","Nugraha","Setiawan","Anggraini","Firmansyah","Puspita","Ramadhan","Utami"];
export const COLS = ["nama","bulan","kota","pekerjaan","goldar","status","tinggi"];

export function genSuspects(n) {
  const list = [];
  for (let id = 1; id <= n; id++) {
    list.push({
      id, nama: `${FIRST[rand(0, FIRST.length - 1)]} ${LAST[rand(0, LAST.length - 1)]}`,
      bulan: BULAN[rand(0, 11)], kota: KOTA[rand(0, KOTA.length - 1)], pekerjaan: PEKERJAAN[rand(0, PEKERJAAN.length - 1)],
      goldar: GOLDAR[rand(0, 3)], status: STATUS[rand(0, 1)], tinggi: rand(150, 192),
    });
  }
  return list;
}

export function buildCase(suspectCount, difficulty) {
  const suspects = genSuspects(suspectCount);
  const target = suspects[rand(0, suspects.length - 1)];
  const useHots = difficulty !== "mudah";
  const keys = shuffle(["bulan", "kota", "pekerjaan", "goldar", "status", "tinggi"]);
  const clues = []; const tests = [];

  const addEquality = (k) => {
    const TXT = { bulan: `Pelaku lahir di bulan ${target.bulan}.`, kota: `Pelaku tinggal di kota ${target.kota}.`, pekerjaan: `Pelaku bekerja sebagai ${target.pekerjaan}.`, goldar: `Golongan darah pelaku adalah ${target.goldar}.`, status: `Status pernikahan pelaku: ${target.status}.` };
    clues.push(TXT[k]); tests.push((s) => s[k] === target[k]);
  };

  for (const k of keys) {
    if (k === "tinggi") {
      if (useHots && rand(0, 1) === 0) {
        const lo = target.tinggi - rand(3, 6), hi = target.tinggi + rand(3, 6);
        clues.push(`Tinggi badan pelaku berada di antara ${lo} cm dan ${hi} cm.`);
        tests.push((s) => s.tinggi >= lo && s.tinggi <= hi);
      } else {
        const above = target.tinggi >= 170;
        clues.push(`Tinggi badan pelaku ${above ? "170 cm ke atas" : "di bawah 170 cm"}.`);
        tests.push((s) => (above ? s.tinggi >= 170 : s.tinggi < 170));
      }
    } else if (k === "bulan" && useHots && rand(0, 1) === 0) {
      const tIdx = BULAN.indexOf(target.bulan);
      const before = rand(0, 1) === 0;
      const offset = rand(1, 3);
      const pivot = before ? Math.min(tIdx + offset, 11) : Math.max(tIdx - offset, 0);
      const dirText = before ? "sebelum" : "setelah";
      clues.push(`Pelaku lahir ${dirText} bulan ${BULAN[pivot]} (tidak termasuk bulan tersebut).`);
      tests.push((s) => { const idx = BULAN.indexOf(s.bulan); return before ? idx < pivot : idx > pivot; });
    } else if (k === "kota" && useHots && rand(0, 1) === 0) {
      const others = KOTA.filter((c) => c !== target.kota);
      const wrong = others[rand(0, others.length - 1)];
      clues.push(`Pelaku TIDAK tinggal di kota ${wrong}.`);
      tests.push((s) => s.kota !== wrong);
    } else if (k === "pekerjaan" && useHots && rand(0, 1) === 0) {
      const others = PEKERJAAN.filter((p) => p !== target.pekerjaan);
      const alt = others[rand(0, others.length - 1)];
      const opts = shuffle([target.pekerjaan, alt]);
      clues.push(`Pekerjaan pelaku adalah ${opts[0]} atau ${opts[1]}.`);
      tests.push((s) => s.pekerjaan === target.pekerjaan || s.pekerjaan === alt);
    } else if (k === "goldar" && useHots && rand(0, 1) === 0) {
      const others = GOLDAR.filter((g) => g !== target.goldar);
      const wrong = others[rand(0, others.length - 1)];
      clues.push(`Golongan darah pelaku BUKAN ${wrong}.`);
      tests.push((s) => s.goldar !== wrong);
    } else {
      addEquality(k);
    }
    const filtered = suspects.filter((s) => tests.every((fn) => fn(s)));
    if (filtered.length === 1) break;
  }
  let filtered = suspects.filter((s) => tests.every((fn) => fn(s)));
  for (const k of keys) {
    if (filtered.length === 1) break;
    addEquality(k === "tinggi" ? "status" : k);
    filtered = suspects.filter((s) => tests.every((fn) => fn(s)));
  }
  // "clues" adalah pernyataan deduktif yang dipakai untuk menyaring tersangka —
  // ditampilkan ke pemain sebagai satu-satunya sumber petunjuk ("deductions").
  return { suspects, target, deductions: clues };
}

export function buildCustomCase(settings) {
  const suspects = Array.isArray(settings.suspects) ? settings.suspects.map((row, index) => ({ id: row.id ?? index + 1, ...row })) : [];
  if (!suspects.length) return null;
  const target = suspects.find((row) => String(row.id) === String(settings.targetId)) || suspects[0];
  return { suspects, target, deductions: settings.deductions || [], story: settings.story || "" };
}

export function parseQuery(raw) {
  const q = raw.trim().replace(/;$/, "");
  const m = q.match(/^select\s+(.+?)\s+from\s+(\w+)(?:\s+where\s+(.+))?$/i);
  if (!m) return { error: "Format query tidak dikenali. Contoh: SELECT * FROM tersangka" };
  const colsPart = m[1].trim();
  const table = m[2].trim().toLowerCase();
  const wherePart = m[3];
  if (table !== "tersangka") return { error: `Tabel "${m[2]}" tidak ditemukan. Coba: SELECT * FROM tersangka` };
  let cols;
  if (colsPart === "*") cols = COLS;
  else {
    cols = colsPart.split(",").map((c) => c.trim().toLowerCase());
    for (const c of cols) if (!COLS.includes(c)) return { error: `Kolom "${c}" tidak ada di tabel tersangka.` };
  }
  let conds = [];
  if (wherePart) {
    const parts = wherePart.split(/\s+and\s+/i);
    for (const p of parts) {
      const cm = p.trim().match(/^(\w+)\s*(=|!=|>=|<=|>|<)\s*'?([^']+?)'?$/);
      if (!cm) return { error: `Kondisi WHERE tidak valid: "${p}"` };
      const col = cm[1].toLowerCase(); const op = cm[2]; let val = cm[3].trim();
      if (!COLS.includes(col)) return { error: `Kolom "${col}" tidak ada di tabel tersangka.` };
      conds.push({ col, op, val });
    }
  }
  return { cols, conds };
}

export function applyQuery(suspects, cols, conds) {
  return suspects.filter((s) => conds.every(({ col, op, val }) => {
    const field = s[col];
    if (col === "tinggi") {
      const num = Number(val);
      if (op === "=") return field === num; if (op === "!=") return field !== num;
      if (op === ">") return field > num; if (op === "<") return field < num;
      if (op === ">=") return field >= num; if (op === "<=") return field <= num;
    } else {
      const sval = String(field).toLowerCase(); const v = val.toLowerCase();
      if (op === "=") return sval === v; if (op === "!=") return sval !== v;
      return true;
    }
    return true;
  }));
}

// --- Tetap disediakan untuk keperluan lain (mis. admin) meski trial utama pakai query ---
export function distinctValues(suspects, col) {
  return Array.from(new Set(suspects.map((s) => s[col]))).sort((a, b) => String(a).localeCompare(String(b)));
}
