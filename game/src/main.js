// Ember Coast: The Lantern Road — game state and loop. An open-world coast
// crossed on foot or by motor cart, carrying a lit lantern from landmark
// to landmark around one looping road.

import {
  WORLD, LANDMARKS, TREES, PINES, HOUSES, STALLS, SHARDS, WANDERERS,
  RIVER, coastX, distToPolyline, ROAD_LOOP, ROAD_SPURS,
  onBridge, onPier, makeRng,
} from './world-data.js';
import { buildTerrainCanvas } from './terrain.js';
import { createQuestState, updateQuest, questTarget } from './quests.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawWorld } from './render-world.js';
import { drawHud, drawTitleScreen, drawPauseScreen, drawVictoryScreen } from './render-hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const terrainCanvas = buildTerrainCanvas();
const audio = createAudio();
const shot = new URLSearchParams(location.search).get('shot');

const npcLooks = [
  ['#3a2c1e', '#c98a5e'], ['#6b6b6b', '#e8b48c'], ['#201812', '#8a5a3c'],
  ['#7a4a22', '#f0c8a0'], ['#2c2c3a', '#d9a06b'], ['#4a3220', '#e8b48c'],
  ['#8a3a2c', '#f0c8a0'], ['#1e1e1e', '#a06a42'], ['#5a5a5a', '#c98a5e'],
  ['#b57a3a', '#f0c8a0'],
];

function freshState() {
  return {
    mode: 'title', // title | play | pause | victory
    time: 0,
    elapsed: 0,
    dayT: 0.30, // 0 dawn .. 1 deep dusk, cycles slowly
    dusk: 0,
    zoom: 0.92,
    screen: { w: 1280, h: 720 },
    view: { x: 0, y: 0, w: 1400, h: 800 },
    player: { x: 660, y: 1905, heading: -Math.PI / 2, speed: 0 },
    playerSprite: {
      x: 660, y: 1905, color: '#1f7a72', trousers: '#4a4238', hair: '#3a2415',
      skin: '#e8b48c', facing: 1, moving: false, walkPhase: 0, idlePhase: 0,
      scale: 1.3, lantern: true, scarf: true, pack: true, dusk: 0,
    },
    vehicle: { x: 745, y: 1935, facing: 1, wheel: 0, speed: 0 },
    mounted: false,
    stamina: 1,
    shards: 0,
    quest: createQuestState(),
    npcs: WANDERERS.map((n, i) => ({
      ...n, hair: npcLooks[i][0], skin: npcLooks[i][1],
      facing: 1, moving: false, walk: 0, wait: i * 0.8,
    })),
    nearNpc: null,
    particles: [],
    prompt: '',
    mapOpen: false,
    camX: 660, camY: 1905,
    stepAcc: 0,
  };
}

let state = freshState();

function resetShards() {
  for (const sh of SHARDS) sh.taken = false;
}

function restart() {
  const keepMode = 'play';
  state = freshState();
  state.mode = keepMode;
  resetShards();
  snapCamera();
}

function snapCamera() {
  state.camX = state.player.x;
  state.camY = state.player.y;
}

const input = createInput(canvas, {
  onInteract: toggleMount,
  onToggleMap: () => { if (state.mode === 'play') state.mapOpen = !state.mapOpen; },
  onTogglePause: () => {
    if (state.mode === 'play') state.mode = 'pause';
    else if (state.mode === 'pause') state.mode = 'play';
  },
  onConfirm: confirm,
  onRestart: () => { if (state.mode !== 'title') restart(); },
  onZoom: (factor) => {
    state.zoom = Math.max(0.52, Math.min(1.4, state.zoom * factor));
  },
});

function confirm() {
  audio.unlock();
  if (state.mode === 'title') {
    state.mode = 'play';
    snapCamera();
  } else if (state.mode === 'victory') {
    state.mode = 'play';
  }
}

function toggleMount() {
  if (state.mode !== 'play') return;
  audio.unlock();
  const v = state.vehicle;
  if (state.mounted) {
    state.mounted = false;
    state.player.x = v.x + 44 * (v.facing || 1);
    state.player.y = v.y + 26;
    audio.mount();
  } else if (Math.hypot(v.x - state.player.x, v.y - state.player.y) < 105) {
    state.mounted = true;
    audio.mount();
  }
}

// Water, riverbanks, buildings and trees block movement; bridges and the
// pier are walkable, and the cart is too wide for the deep forest floor.
function blocked(x, y, radius) {
  if (x < 70 || y < 60 || x > WORLD.w - 60 || y > WORLD.h - 50) return true;
  if (x < coastX(y) - 6 && !onPier(x, y)) return true;
  if (distToPolyline(x, y, RIVER).d < 52 && !onBridge(x, y)) return true;
  for (const h of HOUSES) if (Math.hypot(x - h.x, y - (h.y + 6)) < 52 * h.s + radius) return true;
  for (const st of STALLS) if (Math.hypot(x - st.x, y - st.y) < 44 + radius) return true;
  for (const l of LANDMARKS) {
    const r = l.id === 'market' || l.id === 'pier' ? 0 : 58;
    if (r && Math.hypot(x - l.x, y - (l.y + 16)) < r + radius) return true;
  }
  for (const t of TREES) if (Math.hypot(x - t.x, y - t.y) < 15 + radius) return true;
  for (const t of PINES) if (Math.hypot(x - t.x, y - t.y) < 14 + radius) return true;
  return false;
}

function tryMove(entity, dx, dy, radius) {
  if (!blocked(entity.x + dx, entity.y, radius)) entity.x += dx;
  if (!blocked(entity.x, entity.y + dy, radius)) entity.y += dy;
}

function onRoad(x, y) {
  if (distToPolyline(x, y, ROAD_LOOP).d < 40) return true;
  return ROAD_SPURS.some((spur) => distToPolyline(x, y, spur).d < 36);
}

function spawnParticles(dt) {
  const rng = Math.random;
  // drifting leaves in the day, fireflies as dusk falls
  if (rng() < dt * 7) {
    state.particles.push({
      kind: state.dusk > 0.45 ? 'firefly' : 'leaf',
      x: state.view.x + rng() * state.view.w,
      y: state.view.y + rng() * state.view.h,
      vx: 14 + rng() * 26, vy: 6 - rng() * 14,
      rot: rng() * 7, vr: (rng() - 0.5) * 3,
      life: 5 + rng() * 4, alpha: 1,
      color: ['#7ab648', '#c9a13b', '#e8873a'][Math.floor(rng() * 3)],
    });
  }
  if (state.mounted && Math.abs(state.vehicle.speed) > 130 && rng() < dt * 42) {
    state.particles.push({
      kind: 'dust',
      x: state.vehicle.x - state.vehicle.facing * 48,
      y: state.vehicle.y + 4,
      vx: -state.vehicle.facing * (30 + rng() * 40), vy: -12 - rng() * 22,
      size: 5 + rng() * 9, life: 0.8 + rng() * 0.6, alpha: 1,
    });
  }
  for (const p of state.particles) {
    p.life -= dt;
    p.x += (p.vx || 0) * dt + (p.kind === 'firefly' ? Math.sin(state.time * 2.4 + p.y) * 16 * dt : 0);
    p.y += (p.vy || 0) * dt + (p.kind === 'leaf' ? Math.sin(state.time * 2 + p.x * 0.05) * 22 * dt : 0);
    if (p.rot !== undefined) p.rot += p.vr * dt;
    p.alpha = Math.max(0, Math.min(1, p.life / 1.4));
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

function burstSparks(x, y, count = 16) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    state.particles.push({
      kind: 'spark', x, y: y - 20,
      vx: Math.cos(a) * (46 + Math.random() * 70),
      vy: Math.sin(a) * 60 - 46,
      life: 0.7 + Math.random() * 0.5, alpha: 1,
    });
  }
}

function updateNpcs(dt) {
  state.nearNpc = null;
  let nearest = 150;
  for (const n of state.npcs) {
    n.wait -= dt;
    if (n.wait <= 0) {
      n.targetX = n.homeX + (Math.sin(state.time * 0.23 + n.phase * 3.1)) * 130;
      n.targetY = n.homeY + (Math.cos(state.time * 0.19 + n.phase * 2.3)) * 74;
      n.wait = 2.6;
    }
    const dx = (n.targetX ?? n.homeX) - n.x;
    const dy = (n.targetY ?? n.homeY) - n.y;
    const d = Math.hypot(dx, dy);
    n.moving = d > 12;
    if (n.moving) {
      const sp = 52;
      n.x += (dx / d) * sp * dt;
      n.y += (dy / d) * sp * dt;
      n.facing = dx >= 0 ? 1 : -1;
      n.walk += dt * 8.5;
    }
    const pd = Math.hypot(n.x - state.player.x, n.y - state.player.y);
    if (pd < nearest) { nearest = pd; state.nearNpc = n; }
  }
}

function update(dt) {
  state.time += dt;
  if (state.mode !== 'play') return;
  state.elapsed += dt;
  // slow day cycle: bright morning -> golden dusk -> morning again
  state.dayT = (state.dayT + dt / 300) % 1;
  state.dusk = Math.max(0, Math.sin((state.dayT - 0.52) * Math.PI * 2)) ** 1.6;

  const axis = input.axis();
  const sprint = input.sprinting() && state.stamina > 0.02 && !state.mounted;
  let speed = 0;
  if (axis.active) {
    state.player.heading = Math.atan2(axis.y, axis.x);
    const roadBonus = onRoad(state.player.x, state.player.y) ? 1.16 : 1;
    if (state.mounted) {
      speed = 430 * roadBonus;
    } else {
      speed = (sprint ? 330 : 215) * roadBonus;
      if (sprint) state.stamina = Math.max(0, state.stamina - dt * 0.30);
    }
    const mover = state.mounted ? state.vehicle : state.player;
    tryMove(mover, axis.x * speed * dt, axis.y * speed * dt, state.mounted ? 20 : 8);
    if (state.mounted) {
      state.player.x = state.vehicle.x;
      state.player.y = state.vehicle.y;
      state.vehicle.facing = axis.x < -0.2 ? -1 : axis.x > 0.2 ? 1 : state.vehicle.facing;
      state.vehicle.wheel += (speed * dt) / 14 * state.vehicle.facing;
      audio.engine(1);
    }
    state.playerSprite.facing = axis.x < -0.2 ? -1 : axis.x > 0.2 ? 1 : state.playerSprite.facing;
    state.playerSprite.moving = true;
    state.playerSprite.walkPhase += dt * (sprint || state.mounted ? 13 : 10);
    state.stepAcc += speed * dt;
    if (!state.mounted && state.stepAcc > 74) {
      state.stepAcc = 0;
      audio.step(onRoad(state.player.x, state.player.y));
    }
  } else {
    state.playerSprite.moving = false;
  }
  state.player.speed = axis.active ? speed : 0;
  state.vehicle.speed = state.mounted && axis.active ? speed : 0;
  if (!sprint) state.stamina = Math.min(1, state.stamina + dt * 0.22);

  state.playerSprite.x = state.player.x;
  state.playerSprite.y = state.player.y;
  state.playerSprite.idlePhase = state.time * 2.2;
  state.playerSprite.dusk = state.dusk;

  // shards
  for (const sh of SHARDS) {
    if (!sh.taken && Math.hypot(sh.x - state.player.x, sh.y - state.player.y) < 46) {
      sh.taken = true;
      state.shards += 1;
      burstSparks(sh.x, sh.y);
      audio.shard();
    }
  }

  const questEvent = updateQuest(state.quest, state.player, dt);
  if (questEvent) {
    const target = questTarget(state.quest);
    burstSparks(state.player.x, state.player.y, 26);
    audio.questDone();
    if (target && target.id === 'temple') audio.bell();
    if (questEvent === 'finished') state.mode = 'victory';
  }

  updateNpcs(dt);
  spawnParticles(dt);

  // interact prompt
  const v = state.vehicle;
  if (state.mounted) state.prompt = 'E — hop off the cart';
  else if (Math.hypot(v.x - state.player.x, v.y - state.player.y) < 105) {
    state.prompt = 'E — ride the motor cart';
  } else state.prompt = '';

  // camera follows with smoothing + mouse look offset that eases home
  if (!input.dragging) {
    input.lookX *= Math.pow(0.25, dt);
    input.lookY *= Math.pow(0.25, dt);
  }
  const lead = state.mounted ? 90 : 42;
  const tx = state.player.x + Math.cos(state.player.heading) * lead + input.lookX;
  const ty = state.player.y + Math.sin(state.player.heading) * lead * 0.7 + input.lookY;
  const ease = 1 - Math.pow(0.0018, dt);
  state.camX += (tx - state.camX) * ease;
  state.camY += (ty - state.camY) * ease;
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  state.screen = { w: canvas.width / dpr, h: canvas.height / dpr };
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function render() {
  const vw = state.screen.w / state.zoom;
  const vh = state.screen.h / state.zoom;
  state.view = {
    x: Math.max(-140, Math.min(WORLD.w - vw + 140, state.camX - vw / 2)),
    y: Math.max(-320, Math.min(WORLD.h - vh + 120, state.camY - vh / 2)),
    w: vw, h: vh,
  };
  if (state.mode === 'title') {
    drawTitleScreen(ctx, state);
    return;
  }
  drawWorld(ctx, state, terrainCanvas);
  drawHud(ctx, state, terrainCanvas);
  if (state.mode === 'pause') drawPauseScreen(ctx, state);
  if (state.mode === 'victory') drawVictoryScreen(ctx, state);
}

// Deterministic poses for the maker's screenshots (?shot=cover|map|vehicle|quest):
// the real game, framed at its best moments, no title panel in the way.
function applyShotPose(name) {
  state.mode = 'play';
  const rng = makeRng(4242);
  const seedParticles = (kind, count, cx, cy, spread) => {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        kind,
        x: cx + (rng() - 0.5) * spread,
        y: cy + (rng() - 0.5) * spread * 0.55,
        vx: 0, vy: 0, rot: rng() * 7, vr: 0,
        life: 99, alpha: 0.55 + rng() * 0.45,
        color: ['#7ab648', '#c9a13b', '#e8873a'][i % 3],
        size: 6 + rng() * 8,
      });
    }
  };
  const place = (px, py, heading, facing) => {
    state.player.x = px; state.player.y = py;
    state.player.heading = heading;
    state.playerSprite.x = px; state.playerSprite.y = py;
    state.playerSprite.facing = facing;
    state.playerSprite.moving = true;
    state.playerSprite.walkPhase = 1.1;
    state.camX = px; state.camY = py;
  };
  if (name === 'cover') {
    // On the coast road below the lighthouse, cart beside the keeper,
    // dashed route running north to the labelled tower.
    state.time = 14.2; state.dayT = 0.34; state.dusk = 0.06;
    state.quest.index = 1; state.shards = 7; state.stamina = 0.86;
    state.zoom = 0.72;
    place(575, 805, -Math.PI / 2.4, 1);
    // Frame north so the lighthouse, its name plate and the horizon all
    // sit clear of the quest banner and compass.
    state.camX = 505; state.camY = 500;
    state.vehicle.x = 704; state.vehicle.y = 792; state.vehicle.facing = 1;
    state.prompt = 'E — ride the motor cart';
    state.npcs[7].x = 472; state.npcs[7].y = 732; state.npcs[7].facing = 1;
    state.nearNpc = null;
    seedParticles('leaf', 16, 620, 800, 900);
  } else if (name === 'map') {
    state.time = 22.6; state.dayT = 0.40; state.dusk = 0.10;
    state.quest.index = 2; state.shards = 11; state.stamina = 1;
    state.zoom = 0.80;
    state.mapOpen = true;
    place(1010, 1930, -Math.PI / 2, 1);
    state.vehicle.x = 1108; state.vehicle.y = 1968; state.vehicle.facing = 1;
  } else if (name === 'vehicle') {
    // Riding the cart across the north bridge toward the observatory.
    state.time = 31.8; state.dayT = 0.46; state.dusk = 0.22;
    state.quest.index = 3; state.shards = 14; state.stamina = 1;
    state.zoom = 0.95;
    state.mounted = true;
    place(1472, 1280, 0, 1);
    state.vehicle.x = 1472; state.vehicle.y = 1280;
    state.vehicle.facing = 1; state.vehicle.wheel = 2.4; state.vehicle.speed = 430;
    state.prompt = 'E — hop off the cart';
    state.npcs[6].x = 1330; state.npcs[6].y = 1218; state.npcs[6].facing = 1;
    seedParticles('dust', 12, 1390, 1296, 190);
    seedParticles('leaf', 10, 1500, 1200, 800);
  } else if (name === 'quest') {
    // Golden-hour delivery at the windmill, fireflies rising over the fields.
    state.time = 47.5; state.dayT = 0.66; state.dusk = 0.78;
    state.quest.index = 4; state.shards = 19; state.stamina = 0.64;
    state.zoom = 0.80;
    place(1958, 1846, -Math.PI / 2.6, 1);
    state.camX = 1930;
    state.camY = 1726; // lift the windmill name plate clear of the compass
    state.vehicle.x = 1866; state.vehicle.y = 1896; state.vehicle.facing = 1;
    state.npcs[5].x = 2072; state.npcs[5].y = 1836; state.npcs[5].facing = -1;
    state.nearNpc = state.npcs[5];
    seedParticles('firefly', 34, 2030, 1800, 1050);
  }
  state.playerSprite.dusk = state.dusk;
  state.playerSprite.idlePhase = state.time * 2.2;
}

if (shot) applyShotPose(shot);
else snapCamera();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt); // shot poses stay frozen and deterministic
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
