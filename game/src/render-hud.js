// HUD rendering: quest banner with distance, compass strip, the live
// minimap (real terrain, road loop, route, landmarks, player), the full
// map, controls panel, and the title / pause / victory screens.

import { WORLD, LANDMARKS, ROAD_LOOP } from './world-data.js';
import { routePoints } from './terrain.js';
import { currentQuest, questTarget, questDistanceMeters, QUEST_CHAIN } from './quests.js';

function panel(ctx, x, y, w, h, fill = 'rgba(24,44,56,0.86)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,205,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawMapContents(ctx, state, terrainCanvas, x, y, size, labels) {
  const k = size / WORLD.w;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 12);
  ctx.clip();
  ctx.drawImage(terrainCanvas, x, y, size, size);
  // the lantern road loop
  ctx.strokeStyle = 'rgba(255,244,205,0.85)';
  ctx.lineWidth = Math.max(2, size * 0.008);
  ctx.beginPath();
  ROAD_LOOP.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(x + px * k, y + py * k);
    else ctx.lineTo(x + px * k, y + py * k);
  });
  ctx.stroke();
  // dashed route to the quest target
  const target = questTarget(state.quest);
  if (target) {
    const pts = routePoints(state.player, target);
    ctx.strokeStyle = '#ffb040';
    ctx.lineWidth = Math.max(2.6, size * 0.011);
    ctx.setLineDash([2, Math.max(6, size * 0.028)]);
    ctx.lineDashOffset = -state.time * 22;
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(x + px * k, y + py * k);
      else ctx.lineTo(x + px * k, y + py * k);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // landmarks
  for (const l of LANDMARKS) {
    const lx = x + l.x * k, ly = y + l.y * k;
    const isTarget = target && target.id === l.id;
    ctx.fillStyle = isTarget ? '#ffb040' : '#fff6e0';
    ctx.strokeStyle = '#37506b';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(lx, ly, isTarget ? size * 0.026 : size * 0.018, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = l.color;
    ctx.beginPath(); ctx.arc(lx, ly, size * 0.009, 0, 7); ctx.fill();
    if (labels) {
      ctx.font = `bold ${Math.max(13, size * 0.032)}px Georgia, serif`;
      ctx.textAlign = 'center';
      const tw = ctx.measureText(l.name).width + 14;
      ctx.fillStyle = 'rgba(24,44,56,0.85)';
      ctx.beginPath();
      ctx.roundRect(lx - tw / 2, ly - size * 0.062, tw, size * 0.042, 7);
      ctx.fill();
      ctx.fillStyle = '#fff6e0';
      ctx.fillText(l.name, lx, ly - size * 0.032);
    }
  }
  // player arrow
  const px = x + state.player.x * k, py = y + state.player.y * k;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(state.player.heading || 0);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#c94a3d';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(size * 0.030, 0);
  ctx.lineTo(-size * 0.020, size * 0.018);
  ctx.lineTo(-size * 0.010, 0);
  ctx.lineTo(-size * 0.020, -size * 0.018);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,240,205,0.75)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 12);
  ctx.stroke();
}

export function drawMinimap(ctx, state, terrainCanvas) {
  const size = 228;
  const x = state.screen.w - size - 18;
  const y = 18;
  panel(ctx, x - 8, y - 8, size + 16, size + 44);
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER COAST', x + 2, y + size + 24);
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,233,189,0.75)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('M — full map', x + size - 2, y + size + 24);
  drawMapContents(ctx, state, terrainCanvas, x, y, size, false);
}

export function drawFullMap(ctx, state, terrainCanvas) {
  ctx.fillStyle = 'rgba(14,32,44,0.72)';
  ctx.fillRect(0, 0, state.screen.w, state.screen.h);
  const size = Math.min(state.screen.h - 96, 640);
  const x = (state.screen.w - size) / 2 - 130;
  const y = (state.screen.h - size) / 2;
  panel(ctx, x - 14, y - 14, size + 28, size + 28);
  drawMapContents(ctx, state, terrainCanvas, x, y, size, true);
  const px = x + size + 34;
  panel(ctx, px, y - 14, 300, size + 28);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('The Lantern Road', px + 22, y + 30);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,224,0.88)';
  const lines = [
    'One road loops the whole coast:',
    'harbour, pier, lighthouse, temple,',
    'observatory, windmill — and home.',
    '',
    'Orange dashes: your route.',
    'White arrow: you.',
    'Gold ring: next lantern.',
    '',
  ];
  lines.forEach((line, i) => ctx.fillText(line, px + 22, y + 66 + i * 24));
  const quest = currentQuest(state.quest);
  ctx.fillStyle = '#ffb040';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText(quest ? `Quest ${state.quest.index + 1} of ${QUEST_CHAIN.length}` : 'Quest complete', px + 22, y + 66 + lines.length * 24 + 14);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '16px Georgia, serif';
  if (quest) {
    ctx.fillText(quest.title, px + 22, y + 66 + lines.length * 24 + 42);
    ctx.fillText(`${questDistanceMeters(state.quest, state.player)} m to ${questTarget(state.quest).name}`, px + 22, y + 66 + lines.length * 24 + 68);
  }
  ctx.fillStyle = 'rgba(255,233,189,0.75)';
  ctx.fillText('Press M to close the map', px + 22, y + size - 12);
}

export function drawQuestBanner(ctx, state) {
  const quest = currentQuest(state.quest);
  const x = 18, y = 18, w = 520, h = 92;
  panel(ctx, x, y, w, h);
  // lantern icon
  ctx.fillStyle = '#37506b';
  ctx.beginPath(); ctx.roundRect(x + 18, y + 22, 30, 42, 7); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.roundRect(x + 24, y + 29, 18, 28, 5); ctx.fill();
  const glow = ctx.createRadialGradient(x + 33, y + 43, 2, x + 33, y + 43, 46);
  glow.addColorStop(0, 'rgba(255,205,100,0.55)');
  glow.addColorStop(1, 'rgba(255,205,100,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x + 33, y + 43, 46, 0, 7); ctx.fill();
  ctx.textAlign = 'left';
  if (quest) {
    ctx.fillStyle = '#ffb040';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(`QUEST ${state.quest.index + 1}/${QUEST_CHAIN.length} · ${quest.title.toUpperCase()}`, x + 64, y + 32);
    ctx.fillStyle = '#fff6e0';
    ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText(quest.text, x + 64, y + 59);
    ctx.fillStyle = 'rgba(255,233,189,0.9)';
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`${questDistanceMeters(state.quest, state.player)} m · follow the orange dashes`, x + 64, y + 81);
  } else {
    ctx.fillStyle = '#ffb040';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText('THE LANTERN ROAD IS LIT', x + 64, y + 42);
    ctx.fillStyle = '#fff6e0';
    ctx.font = '17px Georgia, serif';
    ctx.fillText('Free-roam the coast, or press R to ride it again', x + 64, y + 69);
  }
}

export function drawCompass(ctx, state) {
  const w = 340, x = state.screen.w - w - 328, y = 16;
  panel(ctx, x, y, w, 40);
  const heading = state.player.heading || 0;
  const points = [['N', -Math.PI / 2], ['NE', -Math.PI / 4], ['E', 0], ['SE', Math.PI / 4],
    ['S', Math.PI / 2], ['SW', 3 * Math.PI / 4], ['W', Math.PI], ['NW', -3 * Math.PI / 4]];
  ctx.textAlign = 'center';
  for (const [label, angle] of points) {
    let diff = angle - heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) > 1.25) continue;
    const px = x + w / 2 + diff * (w / 2.6);
    ctx.fillStyle = label === 'N' ? '#ffb040' : '#fff6e0';
    ctx.font = label.length === 1 ? 'bold 19px Georgia, serif' : '15px Georgia, serif';
    ctx.fillText(label, px, y + 27);
  }
  ctx.fillStyle = '#ffb040';
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 7, y + 4); ctx.lineTo(x + w / 2 + 7, y + 4); ctx.lineTo(x + w / 2, y + 14);
  ctx.closePath(); ctx.fill();
  // quest target tick on the compass
  const target = questTarget(state.quest);
  if (target) {
    const bearing = Math.atan2(target.y - state.player.y, target.x - state.player.x);
    let diff = bearing - heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const px = x + w / 2 + Math.max(-1.25, Math.min(1.25, diff)) * (w / 2.6);
    ctx.fillStyle = '#ffb040';
    ctx.beginPath(); ctx.arc(px, y + 33, 4.6, 0, 7); ctx.fill();
  }
}

export function drawStatusPanel(ctx, state) {
  const x = 18, y = state.screen.h - 118, w = 300, h = 100;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb040';
  ctx.beginPath();
  ctx.moveTo(x + 26, y + 14); ctx.lineTo(x + 38, y + 30); ctx.lineTo(x + 26, y + 46); ctx.lineTo(x + 14, y + 30);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`Ember shards  ${state.shards} / 24`, x + 50, y + 37);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = 'rgba(255,233,189,0.85)';
  ctx.fillText(state.mounted ? 'Riding the motor cart' : 'On foot — Shift to sprint', x + 18, y + 62);
  // stamina bar
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(x + 18, y + 72, w - 36, 13, 6); ctx.fill();
  ctx.fillStyle = state.stamina > 0.25 ? '#8fd45e' : '#e8873a';
  ctx.beginPath(); ctx.roundRect(x + 18, y + 72, (w - 36) * state.stamina, 13, 6); ctx.fill();
}

export function drawControlsPanel(ctx, state) {
  const w = 330, h = 100;
  const x = state.screen.w - w - 18, y = state.screen.h - h - 18;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('CONTROLS', x + 16, y + 24);
  ctx.font = '14.5px Georgia, serif';
  ctx.fillStyle = '#fff6e0';
  ctx.fillText('WASD / arrows — walk & drive', x + 16, y + 47);
  ctx.fillText('E — ride cart · Shift — sprint', x + 16, y + 68);
  ctx.fillText('M map · P pause · drag / wheel: look + zoom', x + 16, y + 89);
}

export function drawPromptAndToast(ctx, state) {
  if (state.prompt) {
    ctx.font = 'bold 20px Georgia, serif';
    const w = ctx.measureText(state.prompt).width + 44;
    const x = (state.screen.w - w) / 2, y = state.screen.h - 104;
    panel(ctx, x, y, w, 46, 'rgba(122,66,16,0.92)');
    ctx.fillStyle = '#fff6e0';
    ctx.textAlign = 'center';
    ctx.fillText(state.prompt, state.screen.w / 2, y + 30);
  }
  if (state.quest.toastTime > 0 && state.quest.toast) {
    const alpha = Math.min(1, state.quest.toastTime / 0.8);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = 'italic bold 23px Georgia, serif';
    const w = ctx.measureText(state.quest.toast).width + 52;
    const x = (state.screen.w - w) / 2, y = 128;
    panel(ctx, x, y, w, 52, 'rgba(52,84,44,0.92)');
    ctx.fillStyle = '#fff6e0';
    ctx.textAlign = 'center';
    ctx.fillText(state.quest.toast, state.screen.w / 2, y + 34);
    ctx.restore();
  }
}

export function drawTitleScreen(ctx, state) {
  const { w, h } = state.screen;
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2a5a86');
  sky.addColorStop(0.45, '#e8875a');
  sky.addColorStop(0.72, '#f2c078');
  sky.addColorStop(1, '#1d6f8e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // sun + sea
  const sun = ctx.createRadialGradient(w * 0.72, h * 0.62, 8, w * 0.72, h * 0.62, 190);
  sun.addColorStop(0, 'rgba(255,240,190,0.95)');
  sun.addColorStop(0.25, 'rgba(255,205,120,0.55)');
  sun.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.arc(w * 0.72, h * 0.62, 52, 0, 7); ctx.fill();
  ctx.fillStyle = '#1d6f8e';
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.strokeStyle = 'rgba(255,240,205,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const y = h * 0.74 + (i % 7) * 22;
    const x = ((i * 173 + state.time * 30) % (w + 160)) - 80;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 54, y); ctx.stroke();
  }
  // headland + lighthouse silhouette
  ctx.fillStyle = '#274b4a';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.66);
  ctx.quadraticCurveTo(w * 0.2, h * 0.55, w * 0.38, h * 0.74);
  ctx.lineTo(w * 0.46, h);
  ctx.closePath(); ctx.fill();
  const lx = w * 0.17, ly = h * 0.60;
  ctx.fillStyle = '#f6ecd8';
  ctx.beginPath();
  ctx.moveTo(lx - 26, ly); ctx.lineTo(lx - 17, ly - 190); ctx.lineTo(lx + 17, ly - 190); ctx.lineTo(lx + 26, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d84f3d';
  for (let i = 0; i < 3; i++) ctx.fillRect(lx - 23 + i * 2, ly - 52 - i * 52, 46 - i * 4, 26);
  ctx.fillStyle = '#37506b';
  ctx.fillRect(lx - 20, ly - 214, 40, 26);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(lx - 12, ly - 208, 24, 16);
  ctx.fillStyle = '#d84f3d';
  ctx.beginPath();
  ctx.moveTo(lx - 22, ly - 212); ctx.lineTo(lx, ly - 242); ctx.lineTo(lx + 22, ly - 212);
  ctx.closePath(); ctx.fill();
  // title text
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,40,54,0.35)';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('EMBER COAST', w / 2 + 3, 133);
  ctx.fillStyle = '#fff6e0';
  ctx.fillText('EMBER COAST', w / 2, 130);
  ctx.font = 'italic 34px Georgia, serif';
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText('— The Lantern Road —', w / 2, 182);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,224,0.95)';
  ctx.fillText('An open-world coast to cross on foot or by motor cart.', w / 2, 228);
  ctx.fillText('Carry a lit lantern to six landmarks, all the way around the road.', w / 2, 256);
  const pulse = 0.75 + Math.sin(state.time * 3) * 0.25;
  ctx.save();
  ctx.globalAlpha = pulse;
  panel(ctx, w / 2 - 230, h - 150, 460, 58, 'rgba(122,66,16,0.92)');
  ctx.fillStyle = '#fff6e0';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.fillText('Click or press Enter to begin', w / 2, h - 112);
  ctx.restore();
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,224,0.85)';
  ctx.fillText('WASD move · E ride cart · Shift sprint · M map · P pause · drag & wheel look / zoom', w / 2, h - 58);
}

export function drawPauseScreen(ctx, state) {
  ctx.fillStyle = 'rgba(14,32,44,0.66)';
  ctx.fillRect(0, 0, state.screen.w, state.screen.h);
  panel(ctx, state.screen.w / 2 - 240, state.screen.h / 2 - 130, 480, 260);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9bd';
  ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText('Paused', state.screen.w / 2, state.screen.h / 2 - 62);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '19px Georgia, serif';
  ctx.fillText('The lantern waits, patient as ever.', state.screen.w / 2, state.screen.h / 2 - 22);
  ctx.fillText('P — resume · M — map · R — restart the road', state.screen.w / 2, state.screen.h / 2 + 34);
  ctx.fillText(`Ember shards: ${state.shards} / 24`, state.screen.w / 2, state.screen.h / 2 + 74);
}

export function drawVictoryScreen(ctx, state) {
  ctx.fillStyle = 'rgba(14,32,44,0.55)';
  ctx.fillRect(0, 0, state.screen.w, state.screen.h);
  panel(ctx, state.screen.w / 2 - 330, state.screen.h / 2 - 190, 660, 380, 'rgba(52,60,36,0.94)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('Every Lantern Is Lit', state.screen.w / 2, state.screen.h / 2 - 118);
  ctx.fillStyle = '#fff6e0';
  ctx.font = '21px Georgia, serif';
  ctx.fillText('From harbour to pier, lighthouse to temple,', state.screen.w / 2, state.screen.h / 2 - 66);
  ctx.fillText('observatory to windmill — the whole coast glows.', state.screen.w / 2, state.screen.h / 2 - 36);
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillStyle = '#ffe9bd';
  ctx.fillText(`Road time ${mins}:${String(secs).padStart(2, '0')} · Ember shards ${state.shards} / 24`, state.screen.w / 2, state.screen.h / 2 + 22);
  ctx.font = '19px Georgia, serif';
  ctx.fillStyle = '#fff6e0';
  ctx.fillText('Press Enter to keep free-roaming the coast', state.screen.w / 2, state.screen.h / 2 + 84);
  ctx.fillText('Press R to ride the Lantern Road again', state.screen.w / 2, state.screen.h / 2 + 118);
}

export function drawHud(ctx, state, terrainCanvas) {
  drawQuestBanner(ctx, state);
  drawCompass(ctx, state);
  drawMinimap(ctx, state, terrainCanvas);
  drawStatusPanel(ctx, state);
  drawControlsPanel(ctx, state);
  drawPromptAndToast(ctx, state);
  if (state.mapOpen) drawFullMap(ctx, state, terrainCanvas);
}
