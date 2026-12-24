// Terrain painting: the whole coast is baked once onto an offscreen canvas
// (sea, sand, fields, river, roads, bridges, pier), then animated water,
// foam and drifting cloud shadows are drawn live on top each frame.

import {
  WORLD, ROAD_LOOP, ROAD_SPURS, RIVER, BRIDGES, FIELDS, HILLS,
  coastX, makeRng, distToPolyline,
} from './world-data.js';

function tracePath(ctx, line) {
  ctx.beginPath();
  ctx.moveTo(line[0][0], line[0][1]);
  for (let i = 1; i < line.length - 1; i++) {
    const mx = (line[i][0] + line[i + 1][0]) / 2;
    const my = (line[i][1] + line[i + 1][1]) / 2;
    ctx.quadraticCurveTo(line[i][0], line[i][1], mx, my);
  }
  ctx.lineTo(line[line.length - 1][0], line[line.length - 1][1]);
}

function paintSeaAndSand(ctx, rng) {
  const sea = ctx.createLinearGradient(0, 0, 700, 0);
  sea.addColorStop(0, '#1d6f8e');
  sea.addColorStop(0.7, '#2e93ad');
  sea.addColorStop(1, '#57b8c4');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  // deep-water patches
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = `rgba(16,84,110,${0.10 + rng() * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(rng() * 520, rng() * WORLD.h, 60 + rng() * 150, 24 + rng() * 50, rng() * 3, 0, 7);
    ctx.fill();
  }
  // landmass east of the coastline
  ctx.beginPath();
  ctx.moveTo(coastX(-40), -40);
  for (let y = -40; y <= WORLD.h + 40; y += 40) ctx.lineTo(coastX(y), y);
  ctx.lineTo(WORLD.w + 40, WORLD.h + 40);
  ctx.lineTo(WORLD.w + 40, -40);
  ctx.closePath();
  const grass = ctx.createLinearGradient(0, 0, WORLD.w, WORLD.h);
  grass.addColorStop(0, '#79b657');
  grass.addColorStop(0.5, '#6cab52');
  grass.addColorStop(1, '#5d9c4c');
  ctx.fillStyle = grass;
  ctx.fill();
  // meadow mottling
  for (let i = 0; i < 1400; i++) {
    const x = 420 + rng() * 2180, y = rng() * WORLD.h;
    if (x < coastX(y) + 30) continue;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(146,199,96,0.20)' : 'rgba(74,130,62,0.20)';
    ctx.beginPath();
    ctx.ellipse(x, y, 26 + rng() * 80, 14 + rng() * 40, rng() * 3, 0, 7);
    ctx.fill();
  }
  // sand band along the shore
  ctx.beginPath();
  for (let y = -40; y <= WORLD.h + 40; y += 40) {
    const x = coastX(y);
    if (y === -40) ctx.moveTo(x - 26, y); else ctx.lineTo(x - 26, y);
  }
  for (let y = WORLD.h + 40; y >= -40; y -= 40) ctx.lineTo(coastX(y) + 78, y);
  ctx.closePath();
  ctx.fillStyle = '#ecd29a';
  ctx.fill();
  ctx.fillStyle = 'rgba(255,244,205,0.55)';
  for (let i = 0; i < 500; i++) {
    const y = rng() * WORLD.h;
    ctx.fillRect(coastX(y) - 10 + rng() * 80, y, 3, 2);
  }
}

function paintHillsAndFields(ctx, rng) {
  for (const hill of HILLS) {
    const g = ctx.createRadialGradient(hill.x, hill.y - 30, 30, hill.x, hill.y, hill.r);
    g.addColorStop(0, 'rgba(168,205,110,0.85)');
    g.addColorStop(0.75, 'rgba(120,175,84,0.45)');
    g.addColorStop(1, 'rgba(120,175,84,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(hill.x, hill.y, hill.r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,140,70,0.35)';
    ctx.lineWidth = 3;
    for (const f of [0.45, 0.68, 0.9]) {
      ctx.beginPath(); ctx.arc(hill.x, hill.y, hill.r * f, 0.25, Math.PI - 0.25); ctx.stroke();
    }
  }
  for (const f of FIELDS) {
    ctx.fillStyle = f.crop;
    ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.strokeStyle = 'rgba(90,70,30,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(f.x, f.y, f.w, f.h);
    ctx.strokeStyle = 'rgba(255,255,230,0.28)';
    ctx.lineWidth = 5;
    for (let x = f.x + 16; x < f.x + f.w - 8; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, f.y + 8); ctx.lineTo(x, f.y + f.h - 8); ctx.stroke();
    }
    for (let i = 0; i < 130; i++) {
      ctx.fillStyle = `rgba(70,90,30,${0.15 + rng() * 0.2})`;
      ctx.fillRect(f.x + rng() * f.w, f.y + rng() * f.h, 4, 7);
    }
  }
}

function paintRiver(ctx) {
  tracePath(ctx, RIVER);
  ctx.strokeStyle = '#8a6b46';
  ctx.lineWidth = 112; ctx.lineCap = 'round'; ctx.stroke();
  tracePath(ctx, RIVER);
  const g = ctx.createLinearGradient(1350, 0, 1600, 0);
  g.addColorStop(0, '#2e93ad'); g.addColorStop(0.5, '#4db3c9'); g.addColorStop(1, '#2e93ad');
  ctx.strokeStyle = g;
  ctx.lineWidth = 94; ctx.stroke();
  tracePath(ctx, RIVER);
  ctx.strokeStyle = 'rgba(220,248,255,0.35)';
  ctx.lineWidth = 26; ctx.stroke();
}

function paintRoad(ctx, line, width) {
  tracePath(ctx, line);
  ctx.strokeStyle = '#a97e4f';
  ctx.lineWidth = width + 14; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  tracePath(ctx, line);
  ctx.strokeStyle = '#d9b57c';
  ctx.lineWidth = width; ctx.stroke();
  tracePath(ctx, line);
  ctx.strokeStyle = 'rgba(255,240,200,0.5)';
  ctx.lineWidth = width * 0.42; ctx.stroke();
}

function paintBridge(ctx, b) {
  const y = b.y;
  ctx.fillStyle = 'rgba(30,50,60,0.35)';
  ctx.fillRect(b.x1, y - b.half + 14, b.x2 - b.x1, b.half * 2);
  ctx.fillStyle = '#9a6b42';
  ctx.fillRect(b.x1, y - b.half, b.x2 - b.x1, b.half * 2);
  ctx.fillStyle = '#b07f4f';
  for (let x = b.x1 + 6; x < b.x2 - 10; x += 30) ctx.fillRect(x, y - b.half + 4, 22, b.half * 2 - 8);
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(b.x1, y - b.half - 6, b.x2 - b.x1, 12);
  ctx.fillRect(b.x1, y + b.half - 6, b.x2 - b.x1, 12);
  for (let x = b.x1 + 14; x < b.x2; x += 62) {
    ctx.fillRect(x, y - b.half - 16, 10, 22);
    ctx.fillRect(x, y + b.half - 6, 10, 22);
  }
}

function paintPierAndPlazas(ctx, rng) {
  // pier deck into the sea
  ctx.fillStyle = 'rgba(20,60,80,0.4)';
  ctx.fillRect(150, 2162, 290, 84);
  ctx.fillStyle = '#9a6b42';
  ctx.fillRect(150, 2148, 290, 84);
  ctx.fillStyle = '#b07f4f';
  for (let x = 156; x < 432; x += 28) ctx.fillRect(x, 2152, 20, 76);
  ctx.fillStyle = '#6e4a2c';
  for (let x = 160; x < 440; x += 56) { ctx.fillRect(x, 2136, 10, 20); ctx.fillRect(x, 2224, 10, 20); }
  // cobbled plazas at market and village
  for (const [cx, cy, r] of [[620, 1970, 168], [1010, 1940, 182], [500, 500, 98], [2080, 1740, 122]]) {
    ctx.fillStyle = '#d8bf96';
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    for (let i = 0; i < 200; i++) {
      const a = rng() * 7, d = Math.sqrt(rng()) * (r - 10);
      ctx.fillStyle = rng() > 0.5 ? 'rgba(168,138,92,0.32)' : 'rgba(242,226,188,0.42)';
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.82, 6 + rng() * 6, 4 + rng() * 4, a, 0, 7);
      ctx.fill();
    }
  }
}

export function buildTerrainCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.w;
  canvas.height = WORLD.h;
  const ctx = canvas.getContext('2d');
  const rng = makeRng(987654);
  paintSeaAndSand(ctx, rng);
  paintHillsAndFields(ctx, rng);
  paintRiver(ctx);
  paintRoad(ctx, ROAD_LOOP, 54);
  for (const spur of ROAD_SPURS) paintRoad(ctx, spur, 44);
  paintPierAndPlazas(ctx, rng);
  for (const b of BRIDGES) paintBridge(ctx, b);
  // stepping stones + road edge pebbles
  for (let i = 0; i < 700; i++) {
    const seg = ROAD_LOOP[Math.floor(rng() * (ROAD_LOOP.length - 1))];
    const x = seg[0] + (rng() - 0.5) * 90, y = seg[1] + (rng() - 0.5) * 90;
    if (distToPolyline(x, y, ROAD_LOOP).d > 52) continue;
    ctx.fillStyle = 'rgba(140,105,64,0.55)';
    ctx.beginPath(); ctx.ellipse(x, y, 5 + rng() * 6, 4, rng() * 3, 0, 7); ctx.fill();
  }
  return canvas;
}

// Live water: foam breathing on the shore, river flow streaks, sea sparkle.
export function drawAnimatedWater(ctx, view, time) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let y = Math.max(0, view.y - 60); y < view.y + view.h + 60; y += 34) {
    const x = coastX(y) - 22 + Math.sin(time * 1.6 + y * 0.02) * 9;
    if (y === Math.max(0, view.y - 60)) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let y = Math.max(0, view.y - 60); y < view.y + view.h + 60; y += 34) {
    const x = coastX(y) - 58 + Math.sin(time * 1.2 + y * 0.017 + 2) * 12;
    if (y === Math.max(0, view.y - 60)) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // sparkle flecks on sea and river
  ctx.fillStyle = 'rgba(230,252,255,0.8)';
  const rng = makeRng(Math.floor(time * 2) * 7919 + 13);
  for (let i = 0; i < 70; i++) {
    const x = view.x + rng() * view.w, y = view.y + rng() * view.h;
    const inSea = x < coastX(y) - 30;
    const inRiver = distToPolyline(x, y, RIVER).d < 40;
    if (!inSea && !inRiver) continue;
    ctx.fillRect(x, y, 10 + rng() * 14, 2.5);
  }
  ctx.restore();
}

// Soft cloud shadows drifting over the land (parallax depth cue).
export function drawCloudShadows(ctx, view, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,60,50,0.10)';
  for (let i = 0; i < 7; i++) {
    const span = WORLD.w + 900;
    const x = ((i * 613 + time * 26) % span) - 450;
    const y = (i * 389) % WORLD.h;
    if (x < view.x - 420 || x > view.x + view.w + 420 || y < view.y - 260 || y > view.y + view.h + 260) continue;
    ctx.beginPath();
    ctx.ellipse(x, y, 300, 105, 0.2, 0, 7);
    ctx.ellipse(x + 170, y + 36, 210, 82, 0.2, 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

// The dashed lantern-route guide from the player toward the quest target:
// a shortest path over the whole road network (loop + spurs), so the guide
// always follows real roads, bridges included, never cuts across fields.
const ROAD_NETWORK = [ROAD_LOOP, ...ROAD_SPURS];

function nearestOnNetwork(p) {
  let best = null;
  ROAD_NETWORK.forEach((line, li) => {
    const r = distToPolyline(p.x, p.y, line);
    if (!best || r.d < best.d) best = { ...r, line: li };
  });
  return best;
}

export function routePoints(from, to) {
  // Graph nodes: every road vertex, plus the projections of from/to.
  const nodes = [];
  const nodeIndex = new Map();
  const addNode = (x, y) => {
    const key = `${Math.round(x)},${Math.round(y)}`;
    if (nodeIndex.has(key)) return nodeIndex.get(key);
    nodeIndex.set(key, nodes.length);
    nodes.push({ x, y, edges: [] });
    return nodes.length - 1;
  };
  const link = (a, b) => {
    if (a === b) return;
    const w = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
    nodes[a].edges.push([b, w]);
    nodes[b].edges.push([a, w]);
  };
  for (const line of ROAD_NETWORK) {
    let prev = null;
    for (const [x, y] of line) {
      const idx = addNode(x, y);
      if (prev !== null) link(prev, idx);
      prev = idx;
    }
  }
  const attach = (p) => {
    const near = nearestOnNetwork(p);
    const line = ROAD_NETWORK[near.line];
    const a = addNode(line[near.seg][0], line[near.seg][1]);
    const b = addNode(line[near.seg + 1][0], line[near.seg + 1][1]);
    const mid = addNode(near.x, near.y);
    link(mid, a);
    link(mid, b);
    return mid;
  };
  const start = attach(from);
  const goal = attach(to);
  // Dijkstra over ~70 nodes.
  const dist = nodes.map(() => Infinity);
  const prev = nodes.map(() => -1);
  const done = nodes.map(() => false);
  dist[start] = 0;
  for (;;) {
    let u = -1;
    for (let i = 0; i < nodes.length; i++) {
      if (!done[i] && (u === -1 || dist[i] < dist[u])) u = i;
    }
    if (u === -1 || dist[u] === Infinity || u === goal) break;
    done[u] = true;
    for (const [v, w] of nodes[u].edges) {
      if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
  }
  const pts = [[to.x, to.y]];
  let cur = goal;
  while (cur !== -1) {
    pts.push([nodes[cur].x, nodes[cur].y]);
    if (cur === start) break;
    cur = prev[cur];
  }
  pts.push([from.x, from.y]);
  return pts.reverse();
}

export function drawRouteGuide(ctx, from, to, time) {
  const pts = routePoints(from, to);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.setLineDash([13, 21]);
  ctx.lineDashOffset = -time * 52;
  ctx.strokeStyle = 'rgba(255,176,64,0.95)';
  ctx.lineWidth = 10;
  tracePath(ctx, pts);
  ctx.stroke();
  ctx.setLineDash([]);
  // pulsing beacon ring on the target
  const pulse = 54 + Math.sin(time * 3.2) * 10;
  ctx.strokeStyle = 'rgba(255,176,64,0.9)';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(to.x, to.y, pulse, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,150,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(to.x, to.y, pulse + 22, 0, 7); ctx.stroke();
  ctx.restore();
  return pts;
}
