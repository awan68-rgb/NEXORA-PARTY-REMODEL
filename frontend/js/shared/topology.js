function project(node, topo) {
  const [width, height] = topo.vb;
  const maxX = Math.max(...topo.nodes.map((item) => item.x), 1);
  const maxY = Math.max(...topo.nodes.map((item) => item.y), 1);
  return { x: 40 + (node.x / maxX) * (width - 80), y: 30 + (node.y / maxY) * (height - 60) };
}

function cubeSvg(node, point) {
  const size = 16;
  const depth = 7;
  return `<g class="nx-cube-node" transform="translate(${point.x} ${point.y})">
    <polygon points="0,0 ${size},${-depth / 2} ${size * 2},0 ${size},${depth / 2}" class="nx-cube-top"/>
    <polygon points="0,0 ${size},${depth / 2} ${size},${size + depth / 2} 0,${size}" class="nx-cube-left"/>
    <polygon points="${size},${depth / 2} ${size * 2},0 ${size * 2},${size} ${size},${size + depth / 2}" class="nx-cube-right"/>
    <text x="${size}" y="${size / 2 + 5}" text-anchor="middle" class="nx-cube-label">${node.id}</text>
  </g>`;
}

export function renderCubeTopology(topo) {
  const points = Object.fromEntries(topo.nodes.map((node) => [node.id, project(node, topo)]));
  const edges = topo.edges.map(([from, to]) => `<line x1="${points[from].x + 16}" y1="${points[from].y + 8}" x2="${points[to].x + 16}" y2="${points[to].y + 8}" class="nx-cube-edge"/>`).join("");
  const nodes = topo.nodes.map((node) => cubeSvg(node, points[node.id])).join("");
  return `<svg class="nx-cube-topology" viewBox="0 0 ${topo.vb[0]} ${topo.vb[1]}" role="img" aria-label="Topologi kubus ${topo.name}">
    <defs><pattern id="nx-cube-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(255,255,255,.06)" stroke-width=".7"/></pattern></defs>
    <rect width="100%" height="100%" rx="12" fill="url(#nx-cube-grid)"/>
    ${edges}
    ${nodes}
  </svg>`;
}

export function renderTopoPreview(topo) {
  return renderCubeTopology(topo);
}
