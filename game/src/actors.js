// Actors and structures: every sprite in Ember Coast is drawn with canvas
// shapes here — the lantern keeper, the motor cart, wanderers, trees,
// houses and the six landmark buildings, all with contact shadows.

function shadow(ctx, x, y, rx, ry, alpha = 0.28) {
  ctx.fillStyle = `rgba(24,44,34,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x + rx * 0.24, y, rx, ry, 0, 0, 7);
  ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawTree(ctx, t, time) {
  const s = t.s;
  shadow(ctx, t.x, t.y + 4, 34 * s, 11 * s);
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(t.x - 5 * s, t.y - 34 * s, 10 * s, 38 * s);
  const sway = Math.sin(time * 1.1 + t.x * 0.05) * 2.2;
  const greens = ['#2f7a3e', '#3c9150', '#55ab5e'];
  const blobs = [[0, -66, 33], [-25, -48, 25], [25, -50, 26], [-10, -82, 25], [14, -80, 23]];
  blobs.forEach(([dx, dy, r], i) => {
    ctx.fillStyle = greens[i % 3];
    ctx.beginPath();
    ctx.arc(t.x + (dx + sway) * s, t.y + dy * s, r * s, 0, 7);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(190,235,150,0.5)';
  ctx.beginPath(); ctx.arc(t.x - 14 * s + sway * s, t.y - 88 * s, 15 * s, 0, 7); ctx.fill();
  if (t.v > 0.72) { // fruit tree
    ctx.fillStyle = '#e8873a';
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4 + t.v * 9;
      ctx.beginPath();
      ctx.arc(t.x + Math.cos(a) * 30 * s, t.y - 70 * s + Math.sin(a) * 24 * s, 4.6 * s, 0, 7);
      ctx.fill();
    }
  }
}

export function drawPine(ctx, t) {
  const s = t.s;
  shadow(ctx, t.x, t.y + 4, 26 * s, 9 * s);
  ctx.fillStyle = '#5d3f26';
  ctx.fillRect(t.x - 4 * s, t.y - 22 * s, 8 * s, 26 * s);
  const tiers = [[46, -18], [36, -52], [25, -84]];
  tiers.forEach(([w, dy], i) => {
    ctx.fillStyle = ['#256b4a', '#2c7d55', '#359165'][i];
    ctx.beginPath();
    ctx.moveTo(t.x - w * s, t.y + dy * s);
    ctx.lineTo(t.x + w * s, t.y + dy * s);
    ctx.lineTo(t.x, t.y + (dy - 46) * s);
    ctx.closePath(); ctx.fill();
  });
}

export function drawRock(ctx, r) {
  shadow(ctx, r.x, r.y + 3, 22 * r.s, 8 * r.s, 0.22);
  ctx.fillStyle = '#8d97a3';
  ctx.beginPath();
  ctx.moveTo(r.x - 22 * r.s, r.y + 2);
  ctx.lineTo(r.x - 12 * r.s, r.y - 18 * r.s);
  ctx.lineTo(r.x + 6 * r.s, r.y - 24 * r.s);
  ctx.lineTo(r.x + 22 * r.s, r.y - 6 * r.s);
  ctx.lineTo(r.x + 18 * r.s, r.y + 3);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aeb9c4';
  ctx.beginPath();
  ctx.moveTo(r.x - 12 * r.s, r.y - 18 * r.s);
  ctx.lineTo(r.x + 6 * r.s, r.y - 24 * r.s);
  ctx.lineTo(r.x + 4 * r.s, r.y - 8 * r.s);
  ctx.lineTo(r.x - 8 * r.s, r.y - 6 * r.s);
  ctx.closePath(); ctx.fill();
}

export function drawBush(ctx, b) {
  shadow(ctx, b.x, b.y + 3, 24 * b.s, 8 * b.s, 0.2);
  ctx.fillStyle = '#3c9150';
  for (const [dx, dy, r] of [[-14, -8, 16], [12, -10, 18], [0, -18, 17]]) {
    ctx.beginPath(); ctx.arc(b.x + dx * b.s, b.y + dy * b.s, r * b.s, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#e86a8a';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(i * 2.7 + b.v * 8) * 16 * b.s, b.y - 14 * b.s + Math.sin(i * 2.7) * 7 * b.s, 3.2, 0, 7);
    ctx.fill();
  }
}

export function drawFlowers(ctx, f) {
  const colors = ['#f2d24b', '#e86a8a', '#ffffff', '#b48ce8'];
  for (let i = 0; i < 6; i++) {
    const x = f.x + Math.cos(i * 2.1 + f.v * 7) * 17;
    const y = f.y + Math.sin(i * 2.1 + f.v * 7) * 9;
    ctx.strokeStyle = '#3c7a44';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 7); ctx.stroke();
    ctx.fillStyle = colors[(i + Math.floor(f.v * 4)) % 4];
    ctx.beginPath(); ctx.arc(x, y - 9, 3.6, 0, 7); ctx.fill();
  }
}

export function drawHouse(ctx, h, dusk) {
  const s = h.s;
  shadow(ctx, h.x, h.y + 34 * s, 62 * s, 16 * s);
  ctx.fillStyle = '#f3e3c2';
  roundRect(ctx, h.x - 46 * s, h.y - 34 * s, 92 * s, 68 * s, 6 * s); ctx.fill();
  ctx.fillStyle = 'rgba(160,120,80,0.35)';
  ctx.fillRect(h.x - 46 * s, h.y + 18 * s, 92 * s, 16 * s);
  // roof, lifted north for the 2.5D read
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - 56 * s, h.y - 30 * s);
  ctx.lineTo(h.x, h.y - 84 * s);
  ctx.lineTo(h.x + 56 * s, h.y - 30 * s);
  ctx.lineTo(h.x + 44 * s, h.y - 22 * s);
  ctx.lineTo(h.x - 44 * s, h.y - 22 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(h.x - 56 * s, h.y - 30 * s);
  ctx.lineTo(h.x, h.y - 84 * s);
  ctx.lineTo(h.x + 6 * s, h.y - 24 * s);
  ctx.lineTo(h.x - 44 * s, h.y - 22 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a8f96';
  ctx.fillRect(h.x + (h.flip ? -34 : 24) * s, h.y - 78 * s, 13 * s, 24 * s);
  // door + glowing windows
  ctx.fillStyle = '#6e4a2c';
  roundRect(ctx, h.x - 11 * s, h.y - 2 * s, 22 * s, 36 * s, 8 * s); ctx.fill();
  ctx.fillStyle = dusk > 0.25 ? '#ffd97a' : '#9fd4e8';
  ctx.fillRect(h.x - 36 * s, h.y - 14 * s, 17 * s, 17 * s);
  ctx.fillRect(h.x + 19 * s, h.y - 14 * s, 17 * s, 17 * s);
  ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 2.4 * s;
  ctx.strokeRect(h.x - 36 * s, h.y - 14 * s, 17 * s, 17 * s);
  ctx.strokeRect(h.x + 19 * s, h.y - 14 * s, 17 * s, 17 * s);
}

export function drawStall(ctx, st) {
  shadow(ctx, st.x, st.y + 26, 52, 13);
  ctx.fillStyle = '#8a5f38';
  ctx.fillRect(st.x - 42, st.y - 6, 84, 32);
  ctx.fillStyle = '#a97e4f';
  ctx.fillRect(st.x - 42, st.y - 6, 84, 9);
  for (const dx of [-40, 34]) { ctx.fillStyle = '#6e4a2c'; ctx.fillRect(st.x + dx, st.y - 52, 7, 52); }
  // striped awning
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#f6ecd8' : st.cloth;
    ctx.beginPath();
    ctx.moveTo(st.x - 52 + i * 17.5, st.y - 46);
    ctx.lineTo(st.x - 38 + i * 17.5, st.y - 66);
    ctx.lineTo(st.x - 20 + i * 17.5, st.y - 66);
    ctx.lineTo(st.x - 34 + i * 17.5, st.y - 46);
    ctx.closePath(); ctx.fill();
  }
  const goods = ['#e84f3d', '#f2d24b', '#57a773', '#e8873a', '#b48ce8'];
  goods.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.arc(st.x - 30 + i * 15, st.y - 13, 6.5, 0, 7); ctx.fill();
  });
}

export function drawLamppost(ctx, p, dusk) {
  shadow(ctx, p.x, p.y + 2, 10, 4, 0.2);
  ctx.strokeStyle = '#3c4750';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x, p.y - 52); ctx.stroke();
  ctx.fillStyle = dusk > 0.2 ? '#ffd97a' : '#d8e6ea';
  roundRect(ctx, p.x - 8, p.y - 68, 16, 19, 4); ctx.fill();
  ctx.strokeStyle = '#3c4750'; ctx.lineWidth = 2.5;
  roundRect(ctx, p.x - 8, p.y - 68, 16, 19, 4); ctx.stroke();
  if (dusk > 0.2) {
    const g = ctx.createRadialGradient(p.x, p.y - 58, 2, p.x, p.y - 58, 62);
    g.addColorStop(0, `rgba(255,200,90,${0.4 * dusk})`);
    g.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y - 58, 62, 0, 7); ctx.fill();
  }
}

export function drawShard(ctx, sh, time) {
  const bob = Math.sin(time * 2.6 + sh.id * 1.3) * 5;
  const g = ctx.createRadialGradient(sh.x, sh.y - 18 + bob, 2, sh.x, sh.y - 18 + bob, 40);
  g.addColorStop(0, 'rgba(255,190,80,0.75)');
  g.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sh.x, sh.y - 18 + bob, 40, 0, 7); ctx.fill();
  shadow(ctx, sh.x, sh.y + 6, 13, 4.5, 0.22);
  ctx.fillStyle = '#ffb040';
  ctx.beginPath();
  ctx.moveTo(sh.x, sh.y - 40 + bob);
  ctx.lineTo(sh.x + 12, sh.y - 18 + bob);
  ctx.lineTo(sh.x, sh.y - 2 + bob);
  ctx.lineTo(sh.x - 12, sh.y - 18 + bob);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffe2a8';
  ctx.beginPath();
  ctx.moveTo(sh.x, sh.y - 40 + bob);
  ctx.lineTo(sh.x + 12, sh.y - 18 + bob);
  ctx.lineTo(sh.x, sh.y - 14 + bob);
  ctx.closePath(); ctx.fill();
}

export function drawBoat(ctx, x, y, hull, time, phase) {
  const bob = Math.sin(time * 1.4 + phase) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(20,60,80,0.35)';
  ctx.beginPath(); ctx.ellipse(4, 16, 52, 12, 0, 0, 7); ctx.fill();
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-52, -6); ctx.lineTo(52, -6); ctx.lineTo(36, 14); ctx.lineTo(-36, 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f3e3c2';
  ctx.fillRect(-40, -13, 80, 8);
  ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -74); ctx.stroke();
  ctx.fillStyle = '#f8f1de';
  ctx.beginPath();
  ctx.moveTo(3, -72); ctx.lineTo(3, -16); ctx.lineTo(40, -16);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8873a';
  ctx.beginPath();
  ctx.moveTo(0, -74); ctx.lineTo(20, -68); ctx.lineTo(0, -62);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawLighthouse(ctx, l, time, dusk) {
  shadow(ctx, l.x, l.y + 26, 58, 15);
  // rotating beam under the tower, stronger at dusk
  const a = time * 0.45;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const beam = ctx.createLinearGradient(l.x, l.y - 190, l.x + Math.cos(a) * 430, l.y - 190 + Math.sin(a) * 150);
  beam.addColorStop(0, `rgba(255,230,150,${0.28 + dusk * 0.4})`);
  beam.addColorStop(1, 'rgba(255,230,150,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(l.x, l.y - 190);
  ctx.lineTo(l.x + Math.cos(a - 0.13) * 430, l.y - 190 + Math.sin(a - 0.13) * 150);
  ctx.lineTo(l.x + Math.cos(a + 0.13) * 430, l.y - 190 + Math.sin(a + 0.13) * 150);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 5; i++) {
    const wBottom = 64 - i * 7, wTop = 64 - (i + 1) * 7;
    const yB = l.y + 22 - i * 38, yT = yB - 38;
    ctx.fillStyle = i % 2 ? '#f6ecd8' : '#d84f3d';
    ctx.beginPath();
    ctx.moveTo(l.x - wBottom / 2, yB); ctx.lineTo(l.x + wBottom / 2, yB);
    ctx.lineTo(l.x + wTop / 2, yT); ctx.lineTo(l.x - wTop / 2, yT);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#37506b';
  ctx.fillRect(l.x - 26, l.y - 178, 52, 12);
  ctx.fillStyle = '#ffd97a';
  roundRect(ctx, l.x - 17, l.y - 206, 34, 30, 5); ctx.fill();
  ctx.strokeStyle = '#37506b'; ctx.lineWidth = 3;
  roundRect(ctx, l.x - 17, l.y - 206, 34, 30, 5); ctx.stroke();
  ctx.fillStyle = '#d84f3d';
  ctx.beginPath();
  ctx.moveTo(l.x - 24, l.y - 204); ctx.lineTo(l.x, l.y - 238); ctx.lineTo(l.x + 24, l.y - 204);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d3f26';
  roundRect(ctx, l.x - 10, l.y - 8, 20, 32, 8); ctx.fill();
}

function drawWindmill(ctx, l, time) {
  shadow(ctx, l.x, l.y + 34, 70, 17);
  ctx.fillStyle = '#f3e3c2';
  ctx.beginPath();
  ctx.moveTo(l.x - 46, l.y + 34); ctx.lineTo(l.x - 30, l.y - 96);
  ctx.lineTo(l.x + 30, l.y - 96); ctx.lineTo(l.x + 46, l.y + 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(160,120,80,0.3)';
  ctx.beginPath();
  ctx.moveTo(l.x + 8, l.y - 96); ctx.lineTo(l.x + 30, l.y - 96);
  ctx.lineTo(l.x + 46, l.y + 34); ctx.lineTo(l.x + 16, l.y + 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c96f4a';
  ctx.beginPath();
  ctx.moveTo(l.x - 38, l.y - 94); ctx.lineTo(l.x, l.y - 140); ctx.lineTo(l.x + 38, l.y - 94);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e4a2c';
  roundRect(ctx, l.x - 12, l.y - 4, 24, 38, 9); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(l.x - 9, l.y - 66, 18, 18);
  // four lattice sails, turning slowly
  ctx.save();
  ctx.translate(l.x, l.y - 112);
  ctx.rotate(time * 0.5);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -104); ctx.stroke();
    ctx.fillStyle = 'rgba(248,241,222,0.92)';
    ctx.fillRect(4, -102, 30, 78);
    ctx.strokeStyle = 'rgba(110,74,44,0.6)'; ctx.lineWidth = 2;
    ctx.strokeRect(4, -102, 30, 78);
    for (let k = 1; k < 4; k++) {
      ctx.beginPath(); ctx.moveTo(4, -102 + k * 19.5); ctx.lineTo(34, -102 + k * 19.5); ctx.stroke();
    }
  }
  ctx.fillStyle = '#37506b';
  ctx.beginPath(); ctx.arc(0, 0, 11, 0, 7); ctx.fill();
  ctx.restore();
}

function drawObservatory(ctx, l, dusk) {
  shadow(ctx, l.x, l.y + 38, 86, 19);
  ctx.fillStyle = '#e8e2d2';
  roundRect(ctx, l.x - 62, l.y - 62, 124, 100, 10); ctx.fill();
  ctx.fillStyle = 'rgba(120,110,90,0.35)';
  ctx.fillRect(l.x - 62, l.y + 16, 124, 22);
  ctx.fillStyle = '#3f7fbf';
  ctx.beginPath(); ctx.arc(l.x, l.y - 62, 58, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.beginPath(); ctx.arc(l.x - 16, l.y - 78, 34, Math.PI, 0); ctx.closePath(); ctx.fill();
  // open slit + telescope
  ctx.fillStyle = '#22384c';
  ctx.fillRect(l.x + 6, l.y - 122, 20, 62);
  ctx.save();
  ctx.translate(l.x + 16, l.y - 104);
  ctx.rotate(-0.62);
  ctx.fillStyle = '#c9a13b';
  roundRect(ctx, -9, -62, 18, 66, 7); ctx.fill();
  ctx.fillStyle = '#37506b';
  ctx.fillRect(-11, -70, 22, 12);
  ctx.restore();
  ctx.fillStyle = '#5d3f26';
  roundRect(ctx, l.x - 13, l.y - 6, 26, 44, 10); ctx.fill();
  ctx.fillStyle = dusk > 0.25 ? '#ffd97a' : '#9fd4e8';
  ctx.fillRect(l.x - 48, l.y - 34, 20, 20);
  ctx.fillRect(l.x + 30, l.y - 34, 20, 20);
}

function drawTemple(ctx, l, time) {
  shadow(ctx, l.x, l.y + 40, 92, 20);
  ctx.fillStyle = '#d9cdb4';
  ctx.fillRect(l.x - 84, l.y + 18, 168, 22);
  ctx.fillRect(l.x - 68, l.y + 2, 136, 18);
  ctx.fillStyle = '#f3e9d4';
  for (const dx of [-58, -20, 20, 58]) ctx.fillRect(l.x + dx - 8, l.y - 78, 16, 82);
  ctx.fillStyle = '#e8dcc2';
  ctx.fillRect(l.x - 44, l.y - 70, 88, 74);
  ctx.fillStyle = '#5d4a7a';
  roundRect(ctx, l.x - 16, l.y - 34, 32, 38, 12); ctx.fill();
  ctx.fillStyle = '#8a6fd6';
  ctx.beginPath();
  ctx.moveTo(l.x - 92, l.y - 76); ctx.lineTo(l.x, l.y - 132); ctx.lineTo(l.x + 92, l.y - 76);
  ctx.lineTo(l.x + 76, l.y - 66); ctx.lineTo(l.x - 76, l.y - 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.moveTo(l.x - 92, l.y - 76); ctx.lineTo(l.x, l.y - 132); ctx.lineTo(l.x + 8, l.y - 66);
  ctx.lineTo(l.x - 76, l.y - 66);
  ctx.closePath(); ctx.fill();
  // hanging bell, swaying
  const sway = Math.sin(time * 1.5) * 4;
  ctx.strokeStyle = '#5d4a7a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(l.x, l.y - 66); ctx.lineTo(l.x + sway, l.y - 48); ctx.stroke();
  ctx.fillStyle = '#c9a13b';
  ctx.beginPath();
  ctx.moveTo(l.x + sway - 11, l.y - 30);
  ctx.quadraticCurveTo(l.x + sway, l.y - 52, l.x + sway + 11, l.y - 30);
  ctx.closePath(); ctx.fill();
}

function drawMarketArch(ctx, l) {
  shadow(ctx, l.x, l.y + 44, 96, 18);
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(l.x - 86, l.y - 92, 14, 132);
  ctx.fillRect(l.x + 72, l.y - 92, 14, 132);
  ctx.fillStyle = '#8a5f38';
  roundRect(ctx, l.x - 104, l.y - 126, 208, 40, 10); ctx.fill();
  ctx.fillStyle = '#f6ecd8';
  ctx.font = 'bold 25px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOUR MARKET', l.x, l.y - 98);
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = ['#e8873a', '#c94a6b', '#4aa3c7', '#57a773'][i % 4];
    const x = l.x - 78 + i * 26;
    ctx.beginPath();
    ctx.moveTo(x, l.y - 84); ctx.lineTo(x + 20, l.y - 84); ctx.lineTo(x + 10, l.y - 62);
    ctx.closePath(); ctx.fill();
  }
}

function drawPierPost(ctx, l, time) {
  shadow(ctx, l.x + 40, l.y + 30, 60, 13, 0.2);
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(l.x + 52, l.y - 74, 12, 104);
  ctx.fillStyle = '#8a5f38';
  roundRect(ctx, l.x + 8, l.y - 104, 104, 34, 8); ctx.fill();
  ctx.fillStyle = '#f6ecd8';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBER PIER', l.x + 60, l.y - 81);
  drawBoat(ctx, l.x - 90, l.y - 78, '#c94a6b', time, 0.4);
  drawBoat(ctx, l.x - 60, l.y + 96, '#4a7fc9', time, 2.2);
  // crates and barrels
  ctx.fillStyle = '#a97e4f';
  ctx.fillRect(l.x + 96, l.y + 8, 30, 30);
  ctx.fillRect(l.x + 104, l.y - 20, 26, 26);
  ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 3;
  ctx.strokeRect(l.x + 96, l.y + 8, 30, 30);
  ctx.fillStyle = '#7a5230';
  ctx.beginPath(); ctx.ellipse(l.x + 150, l.y + 22, 15, 19, 0, 0, 7); ctx.fill();
}

export function drawLandmark(ctx, l, time, dusk) {
  if (l.id === 'lighthouse') drawLighthouse(ctx, l, time, dusk);
  else if (l.id === 'windmill') drawWindmill(ctx, l, time);
  else if (l.id === 'observatory') drawObservatory(ctx, l, dusk);
  else if (l.id === 'temple') drawTemple(ctx, l, time);
  else if (l.id === 'market') drawMarketArch(ctx, l);
  else if (l.id === 'pier') drawPierPost(ctx, l, time);
}

// A person: keeper or wanderer. walkPhase drives the leg/arm swing.
export function drawPerson(ctx, p) {
  const s = p.scale || 1;
  const swing = p.moving ? Math.sin(p.walkPhase) : 0;
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 3.4 : Math.sin(p.idlePhase || 0) * 1.2;
  shadow(ctx, p.x, p.y + 3, 17 * s, 6.5 * s, 0.3);
  ctx.save();
  ctx.translate(p.x, p.y - bob);
  ctx.scale((p.facing || 1) * s, s);
  // legs
  ctx.strokeStyle = p.trousers || '#4a4238';
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -22); ctx.lineTo(-4 + swing * 10, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -22); ctx.lineTo(5 - swing * 10, -2); ctx.stroke();
  // boots
  ctx.fillStyle = '#3c2f22';
  ctx.beginPath(); ctx.ellipse(-3 + swing * 10, -1.5, 6, 3.4, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6 - swing * 10, -1.5, 6, 3.4, 0, 0, 7); ctx.fill();
  // coat body
  ctx.fillStyle = p.color;
  roundRect(ctx, -13, -52, 27, 34, 10); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  roundRect(ctx, 3, -52, 11, 34, 8); ctx.fill();
  ctx.fillStyle = '#f2d24b';
  ctx.fillRect(-13, -27, 27, 4.5);
  // backpack
  if (p.pack) {
    ctx.fillStyle = '#8a5f38';
    roundRect(ctx, -21, -50, 11, 24, 5); ctx.fill();
    ctx.fillStyle = '#c96f4a';
    ctx.fillRect(-21, -50, 11, 7);
  }
  // arms
  ctx.strokeStyle = p.color;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-10, -46); ctx.lineTo(-15 - swing * 8, -26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, -46); ctx.lineTo(17 + swing * 8, -26); ctx.stroke();
  ctx.fillStyle = p.skin || '#e8b48c';
  ctx.beginPath(); ctx.arc(-15 - swing * 8, -25, 4.2, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(17 + swing * 8, -25, 4.2, 0, 7); ctx.fill();
  // head + hair + scarf
  ctx.fillStyle = p.skin || '#e8b48c';
  ctx.beginPath(); ctx.arc(1, -64, 12.5, 0, 7); ctx.fill();
  ctx.fillStyle = p.hair || '#4a3220';
  ctx.beginPath(); ctx.arc(-1, -69, 12, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-13, -70, 7, 18);
  ctx.fillStyle = '#2c2620';
  ctx.beginPath(); ctx.arc(7.5, -63, 1.9, 0, 7); ctx.fill();
  ctx.strokeStyle = '#b5714e'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(6, -57.5, 3.6, 0.3, 2.2); ctx.stroke();
  if (p.scarf) {
    ctx.fillStyle = '#e8873a';
    roundRect(ctx, -11, -55, 24, 7, 3.5); ctx.fill();
    const flutter = Math.sin((p.idlePhase || 0) * 3 + p.walkPhase * 0.7) * 3;
    ctx.beginPath();
    ctx.moveTo(-10, -52);
    ctx.quadraticCurveTo(-26, -48 + flutter, -32, -36 + flutter);
    ctx.lineTo(-20, -34);
    ctx.quadraticCurveTo(-16, -44, -8, -46);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // carried lantern, glowing in the front hand
  if (p.lantern) {
    const lx = p.x + (p.facing || 1) * 21 * s;
    const ly = p.y - 24 * s - bob;
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 66 * s);
    g.addColorStop(0, `rgba(255,205,100,${0.55 + (p.dusk || 0) * 0.35})`);
    g.addColorStop(1, 'rgba(255,205,100,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(lx, ly, 66 * s, 0, 7); ctx.fill();
    ctx.fillStyle = '#37506b';
    roundRect(ctx, lx - 7 * s, ly - 10 * s, 14 * s, 19 * s, 3.5 * s); ctx.fill();
    ctx.fillStyle = '#ffd97a';
    roundRect(ctx, lx - 4.6 * s, ly - 7.5 * s, 9.2 * s, 13 * s, 2.5 * s); ctx.fill();
  }
}

// The three-wheel motor cart the keeper can ride around the coast road.
export function drawVehicle(ctx, v, rider, time, dusk) {
  const s = 1.24;
  shadow(ctx, v.x, v.y + 8, 56 * s, 15 * s, 0.32);
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.scale((v.facing || 1) * s, s);
  const wheelSpin = v.wheel || 0;
  const drawWheel = (x, y, r) => {
    ctx.fillStyle = '#2c2620';
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c9c2b2'; ctx.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      const a = wheelSpin + i * (Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * (r - 2.5), y + Math.sin(a) * (r - 2.5));
      ctx.stroke();
    }
    ctx.fillStyle = '#c9a13b';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill();
  };
  drawWheel(-34, -4, 15);
  drawWheel(36, -3, 13);
  // cargo bed with lanterns and sacks
  ctx.fillStyle = '#8a5f38';
  roundRect(ctx, -56, -34, 44, 26, 5); ctx.fill();
  ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 2.5;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(-56 + i * 11, -34); ctx.lineTo(-56 + i * 11, -8); ctx.stroke();
  }
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath(); ctx.ellipse(-42, -38, 13, 9, 0.2, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  roundRect(ctx, -28, -50, 12, 16, 3); ctx.fill();
  ctx.strokeStyle = '#37506b'; ctx.lineWidth = 2.4;
  roundRect(ctx, -28, -50, 12, 16, 3); ctx.stroke();
  // body + seat
  ctx.fillStyle = '#c94a3d';
  roundRect(ctx, -16, -40, 58, 30, 12); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  roundRect(ctx, -12, -40, 50, 10, 6); ctx.fill();
  ctx.fillStyle = '#37506b';
  roundRect(ctx, -8, -50, 34, 13, 6); ctx.fill();
  // handlebar + headlamp
  ctx.strokeStyle = '#2c2620'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(34, -34); ctx.lineTo(44, -56); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(36, -58); ctx.lineTo(52, -58); ctx.stroke();
  if (dusk > 0.15) {
    const g = ctx.createLinearGradient(50, -44, 190, -30);
    g.addColorStop(0, `rgba(255,225,150,${0.5 * dusk})`);
    g.addColorStop(1, 'rgba(255,225,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(50, -44); ctx.lineTo(195, -66); ctx.lineTo(195, -6);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(48, -44, 8, 0, 7); ctx.fill();
  ctx.strokeStyle = '#37506b'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(48, -44, 8, 0, 7); ctx.stroke();
  // canopy on two posts
  ctx.strokeStyle = '#6e4a2c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-14, -44); ctx.lineTo(-16, -88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, -44); ctx.lineTo(32, -88); ctx.stroke();
  ctx.fillStyle = '#e8873a';
  ctx.beginPath();
  ctx.moveTo(-26, -86);
  ctx.quadraticCurveTo(8, -106, 44, -86);
  ctx.lineTo(38, -78);
  ctx.quadraticCurveTo(8, -94, -20, -78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(-26, -86);
  ctx.quadraticCurveTo(8, -106, 44, -86);
  ctx.lineTo(40, -82);
  ctx.quadraticCurveTo(8, -99, -22, -82);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  if (rider) {
    drawPerson(ctx, {
      ...rider, x: v.x - (v.facing || 1) * 2, y: v.y - 36,
      moving: false, walkPhase: 0, scale: 1.08,
    });
  }
}
