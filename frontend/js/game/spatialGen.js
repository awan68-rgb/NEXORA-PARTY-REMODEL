import { rand, shuffle, uniqueNear } from "./random.js";

function circlePositions(ids, cx, cy, r, startAngleDeg) {
  const n = ids.length;
  return ids.map((id, i) => {
    const angle = ((startAngleDeg || -90) + (360 / n) * i) * Math.PI / 180;
    return { id, x: Math.round(cx + r * Math.cos(angle)), y: Math.round(cy + r * Math.sin(angle)) };
  });
}
function ringEdges(ids) { return ids.map((id, i) => [id, ids[(i + 1) % ids.length]]); }
function partialMeshEdges(ids) {
  const set = new Set(); const edges = []; const n = ids.length;
  for (let i = 0; i < n; i++) { [1, 2].forEach((off) => { const j = (i + off) % n; const key = [ids[i], ids[j]].sort().join("-"); if (!set.has(key)) { set.add(key); edges.push([ids[i], ids[j]]); } }); }
  return edges;
}

const STAR_NODES = [{ id: "Z", x: 150, y: 100 }, ...circlePositions(["A", "B", "C", "D", "E"], 150, 100, 70)];
const RING_NODES = circlePositions(["A", "B", "C", "D", "E"], 150, 100, 75);
const BUS_NODES = ["A", "B", "C", "D", "E"].map((id, i) => ({ id, x: 40 + i * 60, y: 100 }));
const MESH_NODES = [{ id: "A", x: 90, y: 40 }, { id: "B", x: 220, y: 40 }, { id: "C", x: 220, y: 160 }, { id: "D", x: 90, y: 160 }];
const TREE5_NODES = [{ id: "R", x: 150, y: 25 }, { id: "B1", x: 90, y: 90 }, { id: "B2", x: 210, y: 90 }, { id: "L1", x: 55, y: 160 }, { id: "L2", x: 125, y: 160 }, { id: "L3", x: 210, y: 160 }];

const HYBRID_OUTER = circlePositions(["A", "B", "C", "D", "E", "F"], 180, 140, 95);
const HYBRID_NODES = [{ id: "H", x: 180, y: 140 }, ...HYBRID_OUTER];
const HYBRID_EDGES = [...HYBRID_OUTER.map((o) => ["H", o.id]), ...ringEdges(HYBRID_OUTER.map((o) => o.id))];

const PMESH_NODES = circlePositions(["A", "B", "C", "D", "E", "F", "G"], 180, 140, 100);
const PMESH_EDGES = partialMeshEdges(PMESH_NODES.map((n) => n.id));

const TREE_BIG_NODES = [
  { id: "R", x: 180, y: 30 }, { id: "B1", x: 70, y: 120 }, { id: "B2", x: 180, y: 120 }, { id: "B3", x: 300, y: 120 },
  { id: "L1", x: 30, y: 220 }, { id: "L2", x: 100, y: 220 }, { id: "L3", x: 150, y: 220 }, { id: "L4", x: 210, y: 220 }, { id: "L5", x: 260, y: 220 }, { id: "L6", x: 330, y: 220 },
];
const TREE_BIG_EDGES = [["R","B1"],["R","B2"],["R","B3"],["B1","L1"],["B1","L2"],["B2","L3"],["B2","L4"],["B3","L5"],["B3","L6"]];

const BUSR_NODES = ["A","B","C","D","E","F","G"].map((id, i) => ({ id, x: 30 + i * 55, y: 130 }));
const BUSR_EDGES = []; for (let i = 0; i < BUSR_NODES.length - 1; i++) BUSR_EDGES.push([BUSR_NODES[i].id, BUSR_NODES[i + 1].id]); BUSR_EDGES.push(["B", "F"]);

const TOPO_SMALL = [
  { id: "star", name: "Star (Bintang)", type: "Star", identifiable: true, vb: [300, 200], nodes: STAR_NODES, edges: STAR_NODES.filter((n) => n.id !== "Z").map((n) => ["Z", n.id]) },
  { id: "ring", name: "Ring (Cincin)", type: "Ring", identifiable: true, vb: [300, 200], nodes: RING_NODES, edges: ringEdges(RING_NODES.map((n) => n.id)) },
  { id: "bus", name: "Bus", type: "Bus", identifiable: true, vb: [300, 200], nodes: BUS_NODES, edges: [["A","B"],["B","C"],["C","D"],["D","E"]] },
  { id: "mesh", name: "Mesh (Jala)", type: "Mesh", identifiable: true, vb: [300, 200], nodes: MESH_NODES, edges: [["A","B"],["A","C"],["A","D"],["B","C"],["B","D"],["C","D"]] },
  { id: "tree", name: "Tree (Pohon)", type: "Tree", identifiable: true, vb: [300, 200], nodes: TREE5_NODES, edges: [["R","B1"],["R","B2"],["B1","L1"],["B1","L2"],["B2","L3"]] },
];
const TOPO_BIG = [
  { id: "hybrid", name: "Hybrid Star-Ring", type: "Hybrid", identifiable: false, vb: [360, 260], nodes: HYBRID_NODES, edges: HYBRID_EDGES },
  { id: "partialmesh", name: "Partial Mesh", type: "Mesh", identifiable: false, vb: [360, 260], nodes: PMESH_NODES, edges: PMESH_EDGES },
  { id: "multitree", name: "Multi-level Tree", type: "Tree", identifiable: false, vb: [360, 260], nodes: TREE_BIG_NODES, edges: TREE_BIG_EDGES },
  { id: "busredundant", name: "Bus dengan Redundansi", type: "Bus", identifiable: false, vb: [360, 260], nodes: BUSR_NODES, edges: BUSR_EDGES },
];
export const TOPO_POOL = {
  mudah: TOPO_SMALL.filter((t) => ["star", "ring", "bus"].includes(t.id)),
  sedang: TOPO_SMALL,
  sulit: TOPO_BIG,
};
export const ALL_TOPOS = [...TOPO_SMALL, ...TOPO_BIG];

function buildAdj(nodes, edges) { const adj = {}; nodes.forEach((n) => (adj[n.id] = [])); edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); }); return adj; }
function bfsShortest(adj, start, end) {
  if (start === end) return 0;
  const visited = new Set([start]); let queue = [[start, 0]];
  while (queue.length) { const [cur, d] = queue.shift(); for (const nb of adj[cur]) { if (nb === end) return d + 1; if (!visited.has(nb)) { visited.add(nb); queue.push([nb, d + 1]); } } }
  return -1;
}
function reachableWithinHops(adj, start, maxHops) {
  const dist = { [start]: 0 }; let queue = [start];
  while (queue.length) { const cur = queue.shift(); for (const nb of adj[cur]) { if (!(nb in dist)) { dist[nb] = dist[cur] + 1; if (dist[nb] <= maxHops) queue.push(nb); } } }
  return Object.keys(dist).filter((k) => dist[k] > 0 && dist[k] <= maxHops).length;
}
function componentsExcluding(nodes, edges, excludeId) {
  const remain = nodes.filter((n) => n.id !== excludeId).map((n) => n.id);
  const adj = {}; remain.forEach((id) => (adj[id] = []));
  edges.forEach(([a, b]) => { if (a !== excludeId && b !== excludeId) { adj[a].push(b); adj[b].push(a); } });
  const visited = new Set(); let comp = 0;
  remain.forEach((id) => { if (!visited.has(id)) { comp++; let queue = [id]; visited.add(id); while (queue.length) { const cur = queue.shift(); adj[cur].forEach((nb) => { if (!visited.has(nb)) { visited.add(nb); queue.push(nb); } }); } } });
  return comp;
}

export function genSpatialQuestion(topo) {
  const adj = buildAdj(topo.nodes, topo.edges);
  const ids = topo.nodes.map((n) => n.id);
  const types = ["edge", "remove", "reach", "neighbors"];
  if (ids.length >= 2) types.push("path");
  if (topo.identifiable) types.push("identify");
  const type = types[rand(0, types.length - 1)];

  if (type === "identify") {
    const others = shuffle(["Star", "Ring", "Bus", "Mesh", "Tree"].filter((t) => t !== topo.type)).slice(0, 3);
    const options = shuffle([topo.type, ...others]);
    return { topo, prompt: "Pola topologi apa yang terbentuk dari susunan kubus ini?", options, correct: options.indexOf(topo.type) };
  }
  if (type === "edge") {
    const correct = topo.edges.length;
    const options = uniqueNear(correct, 3, 1).map(String);
    return { topo, prompt: "Berapa total koneksi antar-kubus pada susunan ini?", options, correct: options.indexOf(String(correct)) };
  }
  if (type === "path") {
    const a = ids[rand(0, ids.length - 1)]; let b = ids[rand(0, ids.length - 1)];
    let tries = 0; while (b === a && tries < 10) { b = ids[rand(0, ids.length - 1)]; tries++; }
    const d = bfsShortest(adj, a, b);
    if (d <= 0) return genSpatialQuestion(topo);
    const options = uniqueNear(d, 3, 0).map(String);
    return { topo, prompt: `Berapa langkah minimum dari Kubus ${a} ke Kubus ${b} jika hanya mengikuti koneksi?`, options, correct: options.indexOf(String(d)) };
  }
  if (type === "remove") {
    const id = ids[rand(0, ids.length - 1)];
    const comp = componentsExcluding(topo.nodes, topo.edges, id);
    const options = uniqueNear(comp, 3, 1).map(String);
    return { topo, prompt: `Jika Kubus ${id} diangkat, menjadi berapa kelompok kubus yang terputus?`, options, correct: options.indexOf(String(comp)) };
  }
  if (type === "neighbors") {
    const id = ids[rand(0, ids.length - 1)];
    const correct = adj[id].length;
    const options = uniqueNear(correct, 3, 1).map(String);
    return { topo, prompt: `Kubus ${id} bersentuhan langsung dengan berapa kubus lain?`, options, correct: options.indexOf(String(correct)) };
  }
  const start = ids[rand(0, ids.length - 1)];
  const correct = reachableWithinHops(adj, start, 2);
  const options = uniqueNear(correct, 3, 0).map(String);
  return { topo, prompt: `Dari Kubus ${start}, berapa kubus lain yang bisa dicapai dalam maksimal 2 langkah koneksi?`, options, correct: options.indexOf(String(correct)) };
}

export function buildCustomSpatialQuestion(question, pool) {
  const topo = pool.find((item) => item.id === question.topoId) || pool[0];
  return { ...question, topo, correct: Number(question.correct) };
}
