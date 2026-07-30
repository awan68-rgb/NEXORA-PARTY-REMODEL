export const TRIAL_META = {
  numeric: { name: "Flowforge", desc: "Baca alur algoritma, ikuti operasi, lalu temukan nilai Output.", color: "var(--c-numeric)", icon: "git-branch" },
  logic: { name: "Data Noir", desc: "Saring database tersangka dan pecahkan kasus lewat deduksi.", color: "var(--c-logic)", icon: "search" },
  memory: { name: "Code Vault", desc: "Simpan source code dalam ingatan, lalu buktikan lewat recall dan trace.", color: "var(--c-memory)", icon: "file-code" },
  spatial: { name: "Nodecraft", desc: "Baca susunan kubus dan pecahkan koneksi topologi melalui penalaran spatial.", color: "var(--c-spatial)", icon: "network" },
};

export const DEFAULT_SETTINGS = {
  numeric: { difficulty: "sedang", rounds: 6, time: 45, revealAnswer: true, questions: [] },
  logic: { difficulty: "sedang", suspectCount: 60, time: 240, story: "Sebuah artefak berharga raib dari ruang arsip. Telusuri data tersangka dan cocokkan setiap petunjuk deduksi untuk mengungkap pelakunya.", suspects: [], deductions: [] },
  memory: { difficulty: "sedang", memorizeTime: 300, questionCount: 20, answerTime: 20, codeLines: [], questions: [] },
  spatial: { difficulty: "sedang", rounds: 8, time: 15, questions: [] },
};

export const PRESETS = {
  numeric: { mudah: { rounds: 5, time: 55, revealAnswer: true }, sedang: { rounds: 6, time: 45, revealAnswer: true }, sulit: { rounds: 7, time: 35, revealAnswer: false } },
  logic: { mudah: { suspectCount: 30, time: 300 }, sedang: { suspectCount: 60, time: 240 }, sulit: { suspectCount: 100, time: 180 } },
  memory: { mudah: { memorizeTime: 360, questionCount: 14 }, sedang: { memorizeTime: 300, questionCount: 20 }, sulit: { memorizeTime: 240, questionCount: 20 } },
  spatial: { mudah: { rounds: 6, time: 20 }, sedang: { rounds: 8, time: 15 }, sulit: { rounds: 10, time: 12 } },
};

let _metaOverrides = {};
export function applyGameMeta(meta) { _metaOverrides = meta || {}; }
export function trialMeta(key) {
  const base = TRIAL_META[key];
  const override = _metaOverrides[key];
  if (!override) return base;
  return { ...base, name: override.title || base.name, desc: override.desc || base.desc };
}

export function getMax(key, settings) {
  if (key === "numeric") return settings.numeric.rounds * 20;
  if (key === "logic") return 100;
  if (key === "memory") return settings.memory.questionCount * 10;
  if (key === "spatial") return settings.spatial.rounds * 15;
  return 100;
}

export function rankTier(total) {
  if (total >= 450) return "Legend of the Arena";
  if (total >= 320) return "Gold Champion";
  if (total >= 170) return "Silver Contender";
  if (total > 0) return "Bronze Initiate";
  return "Unranked";
}
