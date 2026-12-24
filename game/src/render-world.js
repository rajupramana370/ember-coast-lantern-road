// World rendering: baked terrain, animated water, the dashed route guide,
// y-sorted entities (trees, houses, landmarks, people, the cart), landmark
// name plates, particles, the northern horizon and the day-cycle tint.

import {
  WORLD, LANDMARKS, TREES, PINES, ROCKS, BUSHES, FLOWERS, HOUSES, STALLS,
  LAMPPOSTS, SHARDS,
} from './world-data.js';
import { drawAnimatedWater, drawCloudShadows, drawRouteGuide } from './terrain.js';
import {
  drawTree, drawPine, drawRock, drawBush, drawFlowers, drawHouse, drawStall,
  drawLamppost, drawShard, drawLandmark, drawPerson, drawVehicle,
} from './actors.js';
import { questTarget } from './quests.js';

function inView(view, x, y, pad = 170) {
  return x > view.x - pad && x < view.x + view.w + pad &&
         y > view.y - pad && y < view.y + view.h + pad;
}

// Distant blue ridge + sky band beyond the northern edge of the world.
function drawHorizon(ctx, view, dusk) {
  if (view.y > 240) return;
  const horizonY = 30;
  const sky = ctx.createLinearGradient(0, view.y - 340, 0, horizonY + 90);
  sky.addColorStop(0, dusk > 0.5 ? '#5a4a86' : '#8fd0e8');
  sky.addColorStop(1, dusk > 0.5 ? '#e8875a' : '#dff3e4');
  ctx.fillStyle = sky;
  ctx.fillRect(view.x - 60, view.y - 360, view.w + 120, horizonY + 110 - view.y + 360);
  const ridge = (baseY, amp, color, seed) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(view.x - 60, baseY + 120);
    for (let x = view.x - 60; x <= view.x + view.w + 60; x += 90) {
      const peak = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp -
        Math.abs(Math.sin(x * 0.011 + seed * 2)) * amp * 0.4;
      ctx.lineTo(x, peak);
    }
    ctx.lineTo(view.x + view.w + 60, baseY + 120);
    ctx.closePath(); ctx.fill();
  };
  ridge(horizonY + 26, 150, dusk > 0.5 ? '#6a5a96' : '#7fa8c9', 1.3);
  ridge(horizonY + 66, 105, dusk > 0.5 ? '#4a4470' : '#5d8f7a', 4.1);
  // snow-ish caps catching the light
  ctx.fillStyle = 'rgba(255,244,220,0.8)';
  for (let x = Math.floor(view.x / 90) * 90; x < view.x + view.w + 90; x += 90) {
    const peak = horizonY + 26 - Math.abs(Math.sin(x * 0.004 + 1.3)) * 150 -
      Math.abs(Math.sin(x * 0.011 + 2.6)) * 60;
    if (peak < horizonY - 60) {
      ctx.beginPath();
      ctx.moveTo(x - 17, peak + 20); ctx.lineTo(x, peak); ctx.lineTo(x + 17, peak + 20);
      ctx.lineTo(x + 6, peak + 14); ctx.lineTo(x, peak + 21); ctx.lineTo(x - 7, peak + 14);
      ctx.closePath(); ctx.fill();
    }
  }
}

export function drawLandmarkLabel(ctx, landmark, isTarget, time) {
  const lift = landmark.id === 'lighthouse' ? 262 : landmark.id === 'windmill' ? 238 :
    landmark.id === 'observatory' ? 168 : landmark.id === 'temple' ? 158 : 150;
  const x = landmark.x, y = landmark.y - lift;
  ctx.save();
  ctx.font = 'bold 25px Georgia, serif';
  const w = ctx.measureText(landmark.name).width + 34;
  ctx.fillStyle = isTarget ? 'rgba(122,66,16,0.92)' : 'rgba(28,48,58,0.82)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 21, w, 40, 12);
  ctx.fill();
  ctx.strokeStyle = isTarget ? '#ffb040' : 'rgba(255,240,205,0.65)';
  ctx.lineWidth = isTarget ? 3.4 : 2;
  ctx.stroke();
  ctx.fillStyle = '#fff6e0';
  ctx.textAlign = 'center';
  ctx.fillText(landmark.name, x, y + 8);
  ctx.fillStyle = isTarget ? '#ffb040' : 'rgba(255,240,205,0.8)';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 19); ctx.lineTo(x + 8, y + 19); ctx.lineTo(x, y + 32);
  ctx.closePath(); ctx.fill();
  if (isTarget) {
    const bob = Math.sin(time * 3.4) * 5;
    ctx.fillStyle = '#ffb040';
    ctx.beginPath();
    ctx.moveTo(x, y - 34 + bob);
    ctx.lineTo(x + 13, y - 52 + bob);
    ctx.lineTo(x - 13, y - 52 + bob);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    if (p.kind === 'firefly') {
      const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, 13);
      g.addColorStop(0, `rgba(255,240,160,${0.85 * p.alpha})`);
      g.addColorStop(1, 'rgba(255,240,160,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, 7); ctx.fill();
    } else if (p.kind === 'leaf') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.2, 0, 0, 7); ctx.fill();
      ctx.restore();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(216,190,140,${0.4 * p.alpha})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = `rgba(255,205,100,${p.alpha})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fill();
    }
  }
}

export function drawWorld(ctx, state, terrainCanvas) {
  const { view, time, dusk } = state;
  ctx.save();
  ctx.scale(state.zoom, state.zoom);
  ctx.translate(-view.x, -view.y);

  // Beyond the baked terrain: open sea to the west, grassland elsewhere,
  // so the coast never ends in a void or a straight blue wall.
  ctx.fillStyle = '#5d9c4c';
  ctx.fillRect(view.x - 80, view.y - 80, view.w + 160, view.h + 160);
  if (view.x < 460) {
    const seaFill = ctx.createLinearGradient(view.x - 80, 0, 460, 0);
    seaFill.addColorStop(0, '#1d6f8e');
    seaFill.addColorStop(1, '#2e93ad');
    ctx.fillStyle = seaFill;
    ctx.fillRect(view.x - 80, view.y - 80, 540 - view.x, view.h + 160);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, view.y - 380, WORLD.w, 560);
  ctx.clip();
  drawHorizon(ctx, view, dusk);
  ctx.restore();
  ctx.drawImage(terrainCanvas, 0, 0);
  drawAnimatedWater(ctx, view, time);
  drawCloudShadows(ctx, view, time);

  const target = questTarget(state.quest);
  if (target && state.mode === 'play') {
    drawRouteGuide(ctx, state.player, target, time);
  }

  for (const f of FLOWERS) if (inView(view, f.x, f.y, 60)) drawFlowers(ctx, f);
  for (const sh of SHARDS) {
    if (!sh.taken && inView(view, sh.x, sh.y, 80)) drawShard(ctx, sh, time);
  }

  // Everything with height, sorted by base line so nearer things overlap.
  const entities = [];
  for (const t of TREES) if (inView(view, t.x, t.y)) entities.push({ y: t.y, draw: () => drawTree(ctx, t, time) });
  for (const t of PINES) if (inView(view, t.x, t.y)) entities.push({ y: t.y, draw: () => drawPine(ctx, t) });
  for (const r of ROCKS) if (inView(view, r.x, r.y)) entities.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const b of BUSHES) if (inView(view, b.x, b.y)) entities.push({ y: b.y, draw: () => drawBush(ctx, b) });
  for (const h of HOUSES) if (inView(view, h.x, h.y)) entities.push({ y: h.y + 34, draw: () => drawHouse(ctx, h, dusk) });
  for (const st of STALLS) if (inView(view, st.x, st.y)) entities.push({ y: st.y + 26, draw: () => drawStall(ctx, st) });
  for (const p of LAMPPOSTS) if (inView(view, p.x, p.y)) entities.push({ y: p.y, draw: () => drawLamppost(ctx, p, dusk) });
  for (const l of LANDMARKS) {
    if (inView(view, l.x, l.y, 420)) {
      entities.push({ y: l.y + 40, draw: () => drawLandmark(ctx, l, time, dusk) });
    }
  }
  for (const n of state.npcs) {
    if (!inView(view, n.x, n.y, 120)) continue;
    entities.push({
      y: n.y,
      draw: () => drawPerson(ctx, {
        x: n.x, y: n.y, color: n.color, hair: n.hair, skin: n.skin,
        facing: n.facing, moving: n.moving, walkPhase: n.walk,
        idlePhase: time * 2 + n.phase, scale: 1.02,
      }),
    });
  }
  const v = state.vehicle;
  entities.push({
    y: v.y + 6,
    draw: () => drawVehicle(ctx, v, state.mounted ? state.playerSprite : null, time, dusk),
  });
  if (!state.mounted) {
    entities.push({ y: state.player.y, draw: () => drawPerson(ctx, state.playerSprite) });
  }
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();

  drawParticles(ctx, state.particles);

  // Name plates last so they are never hidden behind a roof.
  for (const l of LANDMARKS) {
    if (inView(view, l.x, l.y, 430)) {
      drawLandmarkLabel(ctx, l, target !== null && target.id === l.id, time);
    }
  }
  // Speech bubble for the nearest wanderer.
  if (state.nearNpc) {
    const n = state.nearNpc;
    ctx.font = 'italic 21px Georgia, serif';
    const w = Math.min(430, ctx.measureText(n.line).width + 36);
    ctx.fillStyle = 'rgba(255,250,235,0.95)';
    ctx.beginPath();
    ctx.roundRect(n.x - w / 2, n.y - 132, w, 46, 13);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(n.x - 9, n.y - 87); ctx.lineTo(n.x + 9, n.y - 87); ctx.lineTo(n.x, n.y - 72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#37506b';
    ctx.textAlign = 'center';
    ctx.fillText(n.line, n.x, n.y - 102);
  }
  ctx.restore();

  // Day-cycle tint + vignette, in screen space.
  if (dusk > 0.02) {
    ctx.fillStyle = `rgba(64,44,110,${dusk * 0.30})`;
    ctx.fillRect(0, 0, state.screen.w, state.screen.h);
    ctx.fillStyle = `rgba(255,130,60,${dusk * 0.10})`;
    ctx.fillRect(0, 0, state.screen.w, state.screen.h);
  }
  const vg = ctx.createRadialGradient(
    state.screen.w / 2, state.screen.h / 2, state.screen.h * 0.42,
    state.screen.w / 2, state.screen.h / 2, state.screen.h * 0.95);
  vg.addColorStop(0, 'rgba(10,30,40,0)');
  vg.addColorStop(1, 'rgba(10,30,40,0.26)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, state.screen.w, state.screen.h);
}

export { WORLD };
