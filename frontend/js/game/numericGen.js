import { rand } from "./random.js";

export function genFlowchart(difficulty) {
  if (difficulty === "mudah") {
    const A = rand(3, 20), B = rand(3, 20), C = rand(1, 10), D = rand(1, 8);
    const x = A + C, y = B - D;
    const answer = x + y;
    return {
      steps: [
        { type: "terminal", text: "Mulai" },
        { type: "process", text: `x = ${A}, y = ${B}` },
        { type: "process", text: `x = x + ${C}` },
        { type: "process", text: `y = y - ${D}` },
        { type: "process", text: "Output = x + y" },
        { type: "terminal", text: "Selesai" },
      ],
      answer,
    };
  }
  if (difficulty === "sulit") {
    const A = rand(2, 8), B = rand(5, 20), D = rand(1, 4);
    let a = A, b = B, c = 0;
    for (let i = 0; i < 3; i++) { c = c + a; a = a + D; }
    if (c > b) { b = c - b; } else { b = b + c; }
    let hasil = b % 2 === 0 ? b / 2 : b + 1;
    const answer = hasil;
    return {
      steps: [
        { type: "terminal", text: "Mulai" },
        { type: "process", text: `a = ${A}, b = ${B}, c = 0` },
        { type: "process", text: `Ulangi 3 kali: c = c + a, a = a + ${D}` },
        { type: "decision", text: "c > b ?", yes: "b = c - b", no: "b = b + c" },
        { type: "decision", text: "b genap ?", yes: "hasil = b / 2", no: "hasil = b + 1" },
        { type: "process", text: "Output = hasil" },
        { type: "terminal", text: "Selesai" },
      ],
      answer,
    };
  }
  // sedang
  const A = rand(2, 15), B = rand(2, 15), C = rand(1, 9), D = rand(1, 9), E = rand(1, 6);
  let x = A + C, y = B;
  if (x > y) { y = y + D; } else { x = x - D; }
  for (let i = 0; i < 2; i++) { y = y + E; }
  const answer = x + y;
  return {
    steps: [
      { type: "terminal", text: "Mulai" },
      { type: "process", text: `x = ${A}, y = ${B}` },
      { type: "process", text: `x = x + ${C}` },
      { type: "decision", text: "x > y ?", yes: `y = y + ${D}`, no: `x = x - ${D}` },
      { type: "process", text: `Ulangi 2 kali: y = y + ${E}` },
      { type: "process", text: "Output = x + y" },
      { type: "terminal", text: "Selesai" },
    ],
    answer,
  };
}

export function normalizeFlowchart(question) {
  return { steps: Array.isArray(question.steps) ? question.steps : [], answer: Number(question.answer) };
}
