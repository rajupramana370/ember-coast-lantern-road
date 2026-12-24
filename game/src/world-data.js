// Ember Coast world data: one hand-placed island coast, its landmarks,
// the lantern road that loops between them, and everything scattered on it.

export const WORLD = { w: 2600, h: 2600 };

export const LANDMARKS = [
  { id: 'market',      name: 'Harbour Market',  x: 620,  y: 1970, color: '#e8873a', icon: 'stall',
    blurb: 'Lanterns, salt fish and loud opinions.' },
  { id: 'pier',        name: 'Ember Pier',      x: 330,  y: 2190, color: '#4aa3c7', icon: 'anchor',
    blurb: 'Boats knock against the posts all night.' },
  { id: 'lighthouse',  name: 'Ember Lighthouse', x: 500, y: 470,  color: '#d84f3d', icon: 'tower',
    blurb: 'Its beam sweeps the whole coast road.' },
  { id: 'temple',      name: 'Hill Temple',     x: 1240, y: 440,  color: '#8a6fd6', icon: 'bell',
    blurb: 'A quiet bell above the river bend.' },
  { id: 'observatory', name: 'Observatory',     x: 2140, y: 540,  color: '#3f7fbf', icon: 'dome',
    blurb: 'Charts of stars, comets and weather.' },
  { id: 'windmill',    name: 'Windmill',        x: 2080, y: 1720, color: '#c9a13b', icon: 'mill',
    blurb: 'Flour for every village on the coast.' },
];

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id);
}

// The lantern road: a full loop a rider can follow around the whole coast.
export const ROAD_LOOP = [
  [620, 1970], [470, 2080], [400, 2190], [470, 2060], [540, 1720], [560, 1380],
  [580, 1020], [540, 720], [500, 470], [760, 500], [1010, 470], [1240, 440],
  [1560, 470], [1860, 500], [2140, 540], [2290, 850], [2300, 1240],
  [2200, 1520], [2080, 1720], [1880, 1960], [1680, 2070], [1480, 2080],
  [1240, 2040], [1010, 2000], [800, 1980], [620, 1970],
];

// Spurs: the north bridge road to the fields, and the village lane.
export const ROAD_SPURS = [
  [[1010, 2000], [1080, 1680], [1150, 1400], [1330, 1280], [1620, 1280], [1900, 1300], [2060, 1500], [2080, 1720]],
  [[1150, 1400], [1180, 980], [1210, 700], [1240, 440]],
  [[620, 1970], [760, 1830], [940, 1880], [1010, 2000]],
];

export const RIVER = [
  [1490, -60], [1430, 420], [1500, 900], [1440, 1280], [1500, 1700], [1470, 2080], [1530, 2660],
];
export const BRIDGES = [
  { x1: 1320, x2: 1630, y: 1280, half: 41 },
  { x1: 1360, x2: 1620, y: 2080, half: 41 },
];

export function coastX(y) {
  return 345 + 85 * Math.sin(y * 0.0021) + 45 * Math.sin(y * 0.0053 + 1.7);
}

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + dx * t, cy = ay + dy * t;
  return { d: Math.hypot(px - cx, py - cy), x: cx, y: cy, t };
}

export function distToPolyline(px, py, line) {
  let best = { d: Infinity, x: px, y: py, seg: 0, t: 0 };
  for (let i = 0; i < line.length - 1; i++) {
    const r = distToSegment(px, py, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]);
    if (r.d < best.d) best = { ...r, seg: i };
  }
  return best;
}

export function onBridge(x, y) {
  return BRIDGES.some((b) => x > b.x1 && x < b.x2 && Math.abs(y - b.y) < b.half);
}

export function onPier(x, y) {
  return x > 150 && x < 430 && Math.abs(y - 2190) < 46;
}

// Seeded scatter so every visit finds the same coast.
export function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const rng = makeRng(20261224);

function clearOfRoadsAndWater(x, y, margin) {
  if (x < coastX(y) + 70) return false;
  if (distToPolyline(x, y, RIVER).d < 95 + margin) return false;
  if (distToPolyline(x, y, ROAD_LOOP).d < 78 + margin) return false;
  for (const spur of ROAD_SPURS) if (distToPolyline(x, y, spur).d < 70 + margin) return false;
  for (const l of LANDMARKS) if (Math.hypot(x - l.x, y - l.y) < 150) return false;
  return true;
}

function scatter(count, region, margin = 0) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 60) {
    const x = region.x + rng() * region.w;
    const y = region.y + rng() * region.h;
    if (!clearOfRoadsAndWater(x, y, margin)) continue;
    if (out.some((p) => Math.hypot(p.x - x, p.y - y) < 56)) continue;
    out.push({ x, y, s: 0.8 + rng() * 0.55, v: rng() });
  }
  return out;
}

export const FORESTS = [
  { x: 1650, y: 120, w: 820, h: 520 },   // observatory pines
  { x: 640, y: 120, w: 420, h: 420 },    // north-west woods
  { x: 700, y: 820, w: 430, h: 620 },    // mid-coast grove
  { x: 1700, y: 2050, w: 760, h: 460 },  // south-east thicket
  { x: 820, y: 2150, w: 420, h: 360 },   // village orchard edge
];

export const TREES = [
  ...scatter(90, FORESTS[0]), ...scatter(55, FORESTS[1]), ...scatter(60, FORESTS[2]),
  ...scatter(70, FORESTS[3]), ...scatter(34, FORESTS[4]),
  ...scatter(46, { x: 520, y: 240, w: 1900, h: 2100 }),
];

export const PINES = scatter(70, { x: 1500, y: 80, w: 1000, h: 700 });
export const ROCKS = scatter(64, { x: 480, y: 140, w: 1980, h: 2300 }, -18);
export const FLOWERS = scatter(150, { x: 500, y: 200, w: 1950, h: 2200 }, -30);
export const BUSHES = scatter(90, { x: 500, y: 160, w: 1980, h: 2260 }, -10);

export const FIELDS = [
  { x: 1760, y: 1420, w: 330, h: 210, crop: '#d9b84a' },
  { x: 2140, y: 1420, w: 300, h: 210, crop: '#8fbf5a' },
  { x: 1760, y: 1680, w: 330, h: 220, crop: '#a8c95e' },
  { x: 2140, y: 1680, w: 300, h: 220, crop: '#e0a24a' },
  { x: 820, y: 1080, w: 300, h: 200, crop: '#cbb84f' },
  { x: 820, y: 1330, w: 300, h: 190, crop: '#93c25e' },
];

// Village + market houses, hand-placed around their lanes.
export const HOUSES = [
  [900, 1820, '#c96f4a'], [1010, 1790, '#4a7fc9'], [1120, 1840, '#c94a6b'], [950, 1960, '#57a773'],
  [1080, 1980, '#c9a13b'], [1180, 1940, '#7a5fc0'], [860, 2050, '#4aa3a2'], [1150, 2100, '#c96f4a'],
  [700, 1820, '#4a7fc9'], [760, 2050, '#c94a6b'], [520, 1840, '#57a773'], [700, 2140, '#c9a13b'],
  [1980, 1560, '#c96f4a'], [2240, 1600, '#4a7fc9'], [1250, 620, '#8a6fd6'], [2050, 720, '#3f7fbf'],
  [640, 620, '#d84f3d'], [1560, 620, '#57a773'], [640, 1150, '#c9a13b'], [2220, 1080, '#c96f4a'],
].map(([x, y, roof], i) => ({ x, y, roof, s: 0.92 + (i % 4) * 0.09, flip: i % 3 === 0 }));

export const STALLS = [
  [540, 1890, '#e8873a'], [660, 1870, '#4aa3c7'], [720, 1940, '#c94a6b'],
  [540, 2050, '#57a773'], [680, 2060, '#c9a13b'],
].map(([x, y, cloth]) => ({ x, y, cloth }));

export const LAMPPOSTS = ROAD_LOOP.filter((_, i) => i % 2 === 0)
  .map(([x, y]) => ({ x: x + 34, y: y - 26 }));

export const SHARDS = [
  [470, 2060], [560, 1500], [600, 900], [700, 560], [1010, 400], [1380, 520],
  [1700, 430], [2000, 640], [2330, 1000], [2260, 1400], [1980, 1830], [1700, 1980],
  [1480, 2000], [1180, 1900], [900, 1900], [1150, 1400], [1480, 1210], [1900, 1230],
  [1210, 760], [760, 1010], [900, 1600], [2050, 900], [380, 2190], [2400, 2050],
].map(([x, y], i) => ({ x, y, id: i, taken: false }));

export const WANDERERS = [
  { name: 'Mira the fisher', x: 520, y: 2110, color: '#4aa3c7', line: 'The pier lantern keeps the boats brave.' },
  { name: 'Old Tam', x: 660, y: 1920, color: '#c96f4a', line: 'Follow the coast road north to the lighthouse.' },
  { name: 'Pell', x: 980, y: 1900, color: '#57a773', line: 'Press E by the cart. Your feet will thank you.' },
  { name: 'Sister Wren', x: 1210, y: 560, color: '#8a6fd6', line: 'The temple bell rings softer at dusk.' },
  { name: 'Cosmo', x: 2080, y: 660, color: '#3f7fbf', line: 'A comet tonight, if the clouds behave.' },
  { name: 'Bram the miller', x: 2010, y: 1810, color: '#c9a13b', line: 'Mind the flour sacks by the windmill door.' },
  { name: 'Ilsa', x: 1480, y: 1340, color: '#c94a6b', line: 'Two bridges cross the river. This is the pretty one.' },
  { name: 'Fen', x: 820, y: 1180, color: '#4aa3a2', line: 'Ember shards glow near the old road stones.' },
  { name: 'Captain Rho', x: 380, y: 2130, color: '#37506b', line: 'Sailors read the lighthouse like a letter.' },
  { name: 'June', x: 2280, y: 1280, color: '#e8873a', line: 'The east road is fastest at golden hour.' },
].map((n, i) => ({ ...n, homeX: n.x, homeY: n.y, phase: i * 1.7, dir: 1, walk: 0 }));

export const HILLS = [
  { x: 1240, y: 450, r: 300 }, { x: 2140, y: 550, r: 330 },
  { x: 500, y: 480, r: 260 }, { x: 900, y: 300, r: 240 },
];
