import { rand, shuffle, uniqueNear } from "./random.js";

export const CODE_LINES = [
  "function hitungDiskon(pesanan) {","  let total = 0;","  let diskon = 0;","  const MEMBER_DISKON = 0.1;","  const REGULER_DISKON = 0.05;","",
  "  for (let i = 0; i < pesanan.length; i++) {","    const item = pesanan[i];","    total += item.harga * item.qty;","  }","",
  "  if (total > 500000) {","    diskon = MEMBER_DISKON;","  } else if (total > 200000) {","    diskon = REGULER_DISKON;","  } else {","    diskon = 0;","  }","",
  "  const potongan = total * diskon;","  let totalAkhir = total - potongan;","",
  "  if (totalAkhir < 0) {","    totalAkhir = 0;","  }","",
  "  return {","    total: total,","    diskon: diskon,","    potongan: potongan,","    totalAkhir: totalAkhir","  };","}",
];
const FAKE_LINES = ["console.log(total);","let pajak = total * 0.11;","if (item.stok <= 0) continue;","return null;","const DISKON_MAX = 0.5;","total = Math.round(total);"];
const HARD_QUESTIONS = [
  { prompt: "Jika kurung kurawal `{` pada baris 1 dihapus, apa yang terjadi?", options: ["Kode mengalami error (SyntaxError)", "Kode tetap berjalan normal", "Hasil total menjadi 0", "Tidak ada perubahan sama sekali"], correct: 0 },
  { prompt: "Jika kurung kurawal pembuka `{` pada baris 7 (for loop) dihapus, apa yang terjadi?", options: ["Kode mengalami error (SyntaxError)", "Loop berjalan tanpa henti", "total otomatis jadi 0", "Program tetap sukses jalan"], correct: 0 },
  { prompt: "Jika tanda kurung tutup `)` pada baris 12 (`if (total > 500000)`) dihapus, apa yang terjadi?", options: ["Kode mengalami error (SyntaxError)", "diskon otomatis jadi 0.1", "Kode tetap berjalan normal", "totalAkhir menjadi negatif"], correct: 0 },
  { prompt: "Jika array `pesanan` kosong ([]), berapa nilai akhir `total`?", options: ["0", "null", "undefined", "Error"], correct: 0 },
  { prompt: "Jika `total` bernilai 600000, berapa nilai `diskon` setelah baris 12–18 dieksekusi?", options: ["0.1", "0.05", "0", "undefined"], correct: 0 },
];
const ORDER_QUESTIONS = [
  { prompt: "Urutan blok kode yang dieksekusi dari awal hingga akhir adalah?", options: [
    "Inisialisasi variabel → Loop hitung total → Cek syarat diskon → Hitung potongan → Cek totalAkhir negatif → Return hasil",
    "Return hasil → Loop hitung total → Inisialisasi variabel → Cek syarat diskon",
    "Cek syarat diskon → Inisialisasi variabel → Loop hitung total → Return hasil",
    "Hitung potongan → Inisialisasi variabel → Cek totalAkhir negatif → Loop hitung total",
  ], correct: 0 },
];

function hitungDiskonReal(pesanan) {
  let total = 0;
  for (let i = 0; i < pesanan.length; i++) { total += pesanan[i].harga * pesanan[i].qty; }
  let diskon = total > 500000 ? 0.1 : total > 200000 ? 0.05 : 0;
  const potongan = total * diskon;
  let totalAkhir = total - potongan;
  if (totalAkhir < 0) totalAkhir = 0;
  return { total, diskon, potongan, totalAkhir };
}

function genTraceQuestion() {
  const itemCount = rand(1, 2);
  const items = Array.from({ length: itemCount }, () => ({ harga: rand(1, 8) * 50000, qty: rand(1, 4) }));
  const result = hitungDiskonReal(items);
  const field = ["total", "diskon", "totalAkhir"][rand(0, 2)];
  const itemsText = "[" + items.map((it) => `{harga: ${it.harga}, qty: ${it.qty}}`).join(", ") + "]";
  const label = { total: "total", diskon: "diskon", totalAkhir: "totalAkhir" }[field];
  const correctVal = result[field];
  let options;
  if (field === "diskon") {
    options = shuffle(Array.from(new Set([0, 0.05, 0.1, 0.15])).map(String));
  } else {
    const nums = uniqueNear(correctVal, 3, 0);
    options = nums.map(String);
  }
  const correctStr = String(correctVal);
  return { prompt: `Jika pesanan = ${itemsText}, berapa nilai \`${label}\` yang dihasilkan?`, options, correct: options.indexOf(correctStr) };
}

export function buildMemoryQuestions(count) {
  const meaningfulIdx = CODE_LINES.map((l, i) => i).filter((i) => { const t = CODE_LINES[i].trim(); return t.length > 3 && t !== "{" && t !== "}"; });
  const used = new Set(); const lineQs = [];
  while (lineQs.length < 6) {
    const idx = meaningfulIdx[rand(0, meaningfulIdx.length - 1)];
    if (used.has(idx)) continue; used.add(idx);
    const distractIdx = shuffle(meaningfulIdx.filter((i) => i !== idx)).slice(0, 3);
    const options = shuffle([CODE_LINES[idx].trim(), ...distractIdx.map((i) => CODE_LINES[i].trim())]);
    lineQs.push({ prompt: `Baris ke-${idx + 1} berisi kode:`, options, correct: options.indexOf(CODE_LINES[idx].trim()) });
  }
  const notPartQs = shuffle(FAKE_LINES).slice(0, 3).map((fake) => {
    const realIdx = shuffle(meaningfulIdx).slice(0, 3);
    const options = shuffle([fake, ...realIdx.map((i) => CODE_LINES[i].trim())]);
    return { prompt: "Manakah baris kode di bawah ini yang BUKAN bagian dari source code tersebut?", options, correct: options.indexOf(fake) };
  });
  const traceQs = Array.from({ length: 8 }, genTraceQuestion);
  const all = shuffle([...lineQs, ...notPartQs, ...HARD_QUESTIONS, ...ORDER_QUESTIONS, ...traceQs]);
  return all.slice(0, count);
}

export function normalizeMemoryQuestions(questions, count) {
  return (Array.isArray(questions) ? questions : []).filter((q) => q && q.prompt && Array.isArray(q.options) && q.options.length > 1).slice(0, count);
}
