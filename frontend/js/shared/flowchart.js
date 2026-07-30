// Flowchart renderer — semua konektor dirutekan ORTHOGONAL (siku 90°, tanpa garis miring),
// dengan sudut membulat halus supaya terasa modern, bukan gaya diagram lama.

const W = 640;
const CX = W / 2;
const TERM_W = 220, TERM_H = 48;
const PROC_W = 300, PROC_H = 58;
const DIA_W = 220, DIA_H = 110;
const BR_W = 216, BR_H = 56;
const BR_OFFSET = 164;
const GAP = 40;
const STUB = 22;
const BR_GAP_Y = 30;
const MERGE_GAP = 26;
const PAD_TOP = 24, PAD_BOTTOM = 24;
const CORNER_R = 12;

function computeLayout(steps) {
  const shapes = [];
  const lines = [];
  let y = PAD_TOP;

  steps.forEach((step, i) => {
    const isLast = i === steps.length - 1;

    if (step.type !== "decision") {
      const isTerminal = step.type === "terminal";
      const w = isTerminal ? TERM_W : PROC_W;
      const h = isTerminal ? TERM_H : PROC_H;
      const top = y;
      shapes.push({ kind: isTerminal ? "terminal" : "process", x: CX, y: top, w, h, text: step.text, id: `n${i}` });
      y = top + h;
      if (!isLast) { lines.push({ points: [[CX, y], [CX, y + GAP]], arrow: true }); y += GAP; }
      return;
    }

    const diaTop = y;
    shapes.push({ kind: "decision", x: CX, y: diaTop, w: DIA_W, h: DIA_H, text: step.text, id: `n${i}` });
    const diaBottom = diaTop + DIA_H;

    const branchTopY = diaBottom + BR_GAP_Y;
    const leftX = CX - BR_OFFSET;
    const rightX = CX + BR_OFFSET;
    const stubY = diaBottom + STUB;

    shapes.push({ kind: "branch", tone: "no", x: leftX, y: branchTopY, w: BR_W, h: BR_H, text: step.no, id: `n${i}-no` });
    shapes.push({ kind: "branch", tone: "yes", x: rightX, y: branchTopY, w: BR_W, h: BR_H, text: step.yes, id: `n${i}-yes` });

    // Konektor SIKU: turun dari diamond -> belok horizontal -> turun ke kotak cabang. Tidak ada garis miring.
    lines.push({ points: [[CX, diaBottom], [CX, stubY], [leftX, stubY], [leftX, branchTopY]], arrow: true, tone: "no", label: "TIDAK", labelAt: [(CX + leftX) / 2, stubY] });
    lines.push({ points: [[CX, diaBottom], [CX, stubY], [rightX, stubY], [rightX, branchTopY]], arrow: true, tone: "yes", label: "YA", labelAt: [(CX + rightX) / 2, stubY] });

    const branchBottom = branchTopY + BR_H;
    y = branchBottom;

    if (!isLast) {
      const mergeY = branchBottom + MERGE_GAP;
      lines.push({ points: [[leftX, branchBottom], [leftX, mergeY], [CX, mergeY]], tone: "no" });
      lines.push({ points: [[rightX, branchBottom], [rightX, mergeY], [CX, mergeY]], tone: "yes" });
      lines.push({ points: [[CX, mergeY], [CX, mergeY + GAP]], arrow: true });
      y = mergeY + GAP;
    }
  });

  return { shapes, lines, height: y + PAD_BOTTOM };
}

function esc(str) {
  return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function dist(x0, y0, x1, y1) { return Math.hypot(x1 - x0, y1 - y0); }
function towards(x, y, tx, ty, d) { const len = dist(x, y, tx, ty) || 1; return [x + (tx - x) / len * d, y + (ty - y) / len * d]; }

// Ubah polyline siku jadi path dengan sudut membulat halus (bukan tekukan tajam ala diagram lama).
function roundedPath(points, r = CORNER_R) {
  if (points.length < 2) return "";
  if (points.length === 2) return `M ${points[0][0]},${points[0][1]} L ${points[1][0]},${points[1][1]}`;
  let d = `M ${points[0][0]},${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x0, y0] = points[i - 1], [x1, y1] = points[i], [x2, y2] = points[i + 1];
    const d1 = Math.min(r, dist(x0, y0, x1, y1) / 2);
    const d2 = Math.min(r, dist(x1, y1, x2, y2) / 2);
    const p1 = towards(x1, y1, x0, y0, d1);
    const p2 = towards(x1, y1, x2, y2, d2);
    d += ` L ${p1[0]},${p1[1]} Q ${x1},${y1} ${p2[0]},${p2[1]}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last[0]},${last[1]}`;
  return d;
}

function shapeSvg(shape) {
  const { kind, x, y, w, h, text } = shape;
  if (kind === "terminal") {
    return `<g filter="url(#nx-fc-shadow)"><rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" class="nx-fc-terminal"/><text x="${x}" y="${y + h / 2 + 5}" text-anchor="middle" class="nx-fc-terminal-text">${esc(text)}</text></g>`;
  }
  if (kind === "process") {
    return `<g filter="url(#nx-fc-shadow)"><rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="12" class="nx-fc-process"/><text x="${x}" y="${y + h / 2 + 5}" text-anchor="middle" class="nx-fc-process-text">${esc(text)}</text></g>`;
  }
  if (kind === "decision") {
    const hw = w / 2, hh = h / 2;
    const points = `${x},${y} ${x + hw},${y + hh} ${x},${y + h} ${x - hw},${y + hh}`;
    return `<g filter="url(#nx-fc-shadow)"><polygon points="${points}" class="nx-fc-decision"/><foreignObject x="${x - hw + 22}" y="${y + hh - 30}" width="${hw * 2 - 44}" height="60"><div xmlns="http://www.w3.org/1999/xhtml" class="nx-fc-decision-text">${esc(text)}</div></foreignObject></g>`;
  }
  return `<g filter="url(#nx-fc-shadow)"><rect x="${x - w / 2}" y="${y}" width="${w}" height="${h}" rx="10" class="nx-fc-branch nx-fc-branch-${shape.tone}"/><text x="${x}" y="${y + h / 2 + 5}" text-anchor="middle" class="nx-fc-process-text">${esc(text)}</text></g>`;
}

function lineSvg(line) {
  const marker = line.tone === "yes" ? "url(#nx-arrow-yes)" : line.tone === "no" ? "url(#nx-arrow-no)" : "url(#nx-arrow)";
  const strokeVar = line.tone === "yes" ? "var(--c-spatial)" : line.tone === "no" ? "var(--c-logic)" : "var(--c-numeric)";
  const d = roundedPath(line.points);
  const label = line.label ? `<text x="${line.labelAt[0] + (line.tone === "yes" ? 10 : -10)}" y="${line.labelAt[1] - 8}" text-anchor="${line.tone === "yes" ? "start" : "end"}" class="nx-fc-branch-label nx-fc-branch-label-${line.tone}">${line.label}</text>` : "";
  return `<g><path d="${d}" class="nx-fc-line" style="stroke:${strokeVar}" fill="none" ${line.arrow ? `marker-end="${marker}"` : ""}/>${label}</g>`;
}

export function renderFlowchart(steps) {
  if (!steps || !steps.length) return "";
  const { shapes, lines, height } = computeLayout(steps);
  return `
    <div class="nx-fc-wrap">
      <svg viewBox="0 0 ${W} ${height}" width="100%" height="${height}" class="nx-fc-svg" role="img" aria-label="Diagram alur algoritma">
        <defs>
          <linearGradient id="nx-fc-grad-terminal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffcf7a"/>
            <stop offset="100%" stop-color="#ff9d3d"/>
          </linearGradient>
          <linearGradient id="nx-fc-grad-decision" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ff7d95"/>
            <stop offset="100%" stop-color="#ff4d6f"/>
          </linearGradient>
          <marker id="nx-arrow" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="var(--c-numeric)"/></marker>
          <marker id="nx-arrow-yes" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="var(--c-spatial)"/></marker>
          <marker id="nx-arrow-no" markerWidth="9" markerHeight="9" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="var(--c-logic)"/></marker>
          <filter id="nx-fc-shadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#000000" flood-opacity="0.35"/>
          </filter>
        </defs>
        ${lines.map(lineSvg).join("")}
        ${shapes.map(shapeSvg).join("")}
      </svg>
      <div class="nx-fc-legend">
        <span><i class="nx-fc-swatch nx-fc-swatch-terminal"></i>Mulai / Selesai</span>
        <span><i class="nx-fc-swatch nx-fc-swatch-process"></i>Proses</span>
        <span><i class="nx-fc-swatch nx-fc-swatch-decision"></i>Decision</span>
      </div>
    </div>`;
}
