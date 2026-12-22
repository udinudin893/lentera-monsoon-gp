// HUD + screens: lap/position/speed/item/timer, minimap, live standings,
// title, countdown, pause and finish results — all drawn on the game canvas.
import { ITEMS, KEYS_HELP, MAX_SPEED, TOTAL_LAPS, VIEW_H, VIEW_W } from './config.js';
import { formatTime, ordinal } from './random.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.66) {
  ctx.fillStyle = `rgba(18,7,38,${alpha})`; rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,228,94,0.55)'; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 16); ctx.stroke();
}
function text(ctx, str, x, y, size, color = '#fff7e0', align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(10,2,24,0.65)'; ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

export function drawHud(ctx, race) {
  const p = race.player;
  // Lap + race clock (top-left).
  panel(ctx, 22, 20, 252, 96);
  text(ctx, `LAP ${race.playerLap}/${TOTAL_LAPS}`, 42, 66, 42, '#ffe45e');
  text(ctx, `TIME ${formatTime(race.raceTime)}`, 42, 98, 21, '#bfe9ff');
  if (race.bestLap) text(ctx, `BEST ${formatTime(race.bestLap)}`, 168, 98, 17, '#8affd1');
  // Position (top-right, big).
  panel(ctx, VIEW_W - 226, 20, 204, 96);
  text(ctx, ordinal(race.position), VIEW_W - 124, 78, 58, race.position === 1 ? '#ffe45e' : '#ffffff', 'center', 900);
  text(ctx, `of ${race.karts.length} racers`, VIEW_W - 124, 104, 17, '#bfe9ff', 'center', 700);
  drawStandings(ctx, race);
  drawMinimap(ctx, race);
  // Item slot (bottom-left).
  panel(ctx, 22, VIEW_H - 138, 196, 116);
  text(ctx, 'ITEM  [SPACE]', 40, VIEW_H - 106, 16, '#bfe9ff');
  if (p.item) {
    const item = ITEMS[p.item];
    ctx.fillStyle = item.color; ctx.shadowColor = item.color; ctx.shadowBlur = 18;
    rr(ctx, 40, VIEW_H - 94, 58, 58, 12); ctx.fill(); ctx.shadowBlur = 0;
    text(ctx, item.glyph, 69, VIEW_H - 52, 34, '#160a33', 'center', 900);
    text(ctx, item.short, 112, VIEW_H - 58, 24, item.color);
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
    rr(ctx, 40, VIEW_H - 94, 58, 58, 12); ctx.stroke();
    text(ctx, '—', 69, VIEW_H - 54, 30, 'rgba(255,255,255,0.5)', 'center');
    text(ctx, 'hit a ? box', 112, VIEW_H - 58, 18, '#cfd8ff');
  }
  if (p.shieldT > 0) text(ctx, `SHIELD ${p.shieldT.toFixed(0)}s`, 40, VIEW_H - 8 + 0, 15, '#ffe45e');
  // Speedometer (bottom-right).
  const kmh = Math.round((p.speed / MAX_SPEED) * 148);
  panel(ctx, VIEW_W - 238, VIEW_H - 138, 216, 116);
  text(ctx, String(kmh), VIEW_W - 132, VIEW_H - 62, 62, p.boostT > 0 ? '#00e5ff' : '#ffffff', 'center', 900);
  text(ctx, 'km/h', VIEW_W - 132, VIEW_H - 34, 19, '#bfe9ff', 'center', 700);
  const frac = Math.min(1, p.speed / (MAX_SPEED * 1.3));
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, VIEW_W - 218, VIEW_H - 128, 176, 10, 5); ctx.fill();
  ctx.fillStyle = p.boostT > 0 ? '#00e5ff' : '#ffcf3f'; rr(ctx, VIEW_W - 218, VIEW_H - 128, 176 * frac, 10, 5); ctx.fill();
  // Centre message + controls hint.
  if (race.messageT > 0 && race.message) {
    ctx.save(); ctx.globalAlpha = Math.min(1, race.messageT);
    text(ctx, race.message, VIEW_W / 2, 202, 42, '#ffe45e', 'center', 900);
    ctx.restore();
  }
  text(ctx, 'W drive · A/D steer · SHIFT drift · SPACE item · P pause', VIEW_W / 2, VIEW_H - 14, 16, 'rgba(230,238,255,0.85)', 'center', 600);
}

function drawStandings(ctx, race) {
  const order = race.standings();
  panel(ctx, VIEW_W - 226, 128, 204, 34 + order.length * 27, 0.55);
  text(ctx, 'STANDINGS', VIEW_W - 206, 154, 15, '#ffe45e');
  order.forEach((kart, i) => {
    const y = 182 + i * 27;
    ctx.fillStyle = kart.racer.body; rr(ctx, VIEW_W - 206, y - 15, 16, 16, 4); ctx.fill();
    text(ctx, `${i + 1}. ${kart.racer.name}`, VIEW_W - 182, y, 18, kart.isPlayer ? '#ffe45e' : '#eef2ff', 'left', kart.isPlayer ? 900 : 700);
    const gap = kart.isPlayer ? '' : `${Math.abs((kart.progress - race.player.progress) / 1000).toFixed(1)}`;
    if (gap) text(ctx, gap, VIEW_W - 36, y, 15, '#9fb7ff', 'right', 600);
  });
}

function drawMinimap(ctx, race) {
  const w = 196, h = 150, x = VIEW_W / 2 - w / 2, y = 18;
  panel(ctx, x, y, w, h, 0.55);
  text(ctx, 'PASAR MALAM CIRCUIT', VIEW_W / 2, y + 24, 13, '#ffe45e', 'center');
  const pts = race.track.minimap;
  const px = (pt) => x + 18 + pt.x * (w - 36), py = (pt) => y + 36 + pt.y * (h - 52);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((pt, i) => { if (i % 4) return; const X = px(pt), Y = py(pt); i === 0 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,77,109,0.9)'; ctx.lineWidth = 2; ctx.stroke();
  for (const kart of race.karts) {
    const pt = race.track.minimapPoint(kart.progress);
    ctx.fillStyle = kart.racer.body;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(0,0,0,0.6)';
    ctx.lineWidth = kart.isPlayer ? 2.5 : 1.2;
    ctx.beginPath(); ctx.arc(px(pt), py(pt), kart.isPlayer ? 6 : 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

export function drawTitle(ctx, race, buttons) {
  ctx.fillStyle = 'rgba(14,4,32,0.34)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'LENTERA', VIEW_W / 2, 128, 92, '#ffe45e', 'center', 900);
  text(ctx, 'MONSOON GP', VIEW_W / 2, 208, 92, '#ff4d6d', 'center', 900);
  text(ctx, 'Neon night-market kart racing · 3 laps · 8 racers · items, drifts & chili-oil', VIEW_W / 2, 248, 23, '#eaf6ff', 'center', 700);
  panel(ctx, VIEW_W / 2 - 330, 278, 660, 196, 0.72);
  KEYS_HELP.forEach(([key, what], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = VIEW_W / 2 - 300 + col * 330, y = 318 + row * 38;
    text(ctx, key, x, y, 19, '#00e5ff', 'left', 900);
    text(ctx, what, x + 118, y, 18, '#fff7e0', 'left', 600);
  });
  drawButton(ctx, buttons.start, '▶  START RACE', '#ff4d6d');
  text(ctx, 'or press ENTER — cross the chequered line first!', VIEW_W / 2, buttons.start.y + 92, 19, '#cfd8ff', 'center', 600);
}

export function drawButton(ctx, b, label, color) {
  ctx.save();
  ctx.shadowColor = color; ctx.shadowBlur = 22;
  ctx.fillStyle = color; rr(ctx, b.x, b.y, b.w, b.h, 18); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3; rr(ctx, b.x, b.y, b.w, b.h, 18); ctx.stroke();
  text(ctx, label, b.x + b.w / 2, b.y + b.h / 2 + 13, 32, '#ffffff', 'center', 900);
  ctx.restore();
}

export function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdown);
  const label = n > 0 ? String(n) : 'GO!';
  ctx.fillStyle = 'rgba(14,4,32,0.22)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'ON THE GRID — PASAR MALAM CIRCUIT', VIEW_W / 2, 120, 30, '#ffe45e', 'center', 900);
  text(ctx, '3 laps · grab ? boxes · drift the palm hairpin', VIEW_W / 2, 156, 21, '#eaf6ff', 'center', 700);
  const frac = race.countdown - Math.floor(race.countdown);
  ctx.save();
  ctx.translate(VIEW_W / 2, 300); ctx.scale(1 + frac * 0.25, 1 + frac * 0.25);
  text(ctx, label, 0, 62, 170, n > 0 ? '#ffffff' : '#00e5a0', 'center', 900);
  ctx.restore();
}

export function drawPause(ctx, buttons) {
  ctx.fillStyle = 'rgba(10,2,24,0.62)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'PAUSED', VIEW_W / 2, 250, 84, '#ffe45e', 'center', 900);
  drawButton(ctx, buttons.resume, 'RESUME  (P)', '#00a8cc');
  drawButton(ctx, buttons.restart, 'RESTART RACE', '#ff4d6d');
}

export function drawFinish(ctx, race, buttons) {
  const order = race.standings();
  const place = order.indexOf(race.player) + 1;
  ctx.fillStyle = 'rgba(14,4,32,0.38)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, place === 1 ? '🏆 YOU WIN THE MONSOON GP!' : `FINISH — ${ordinal(place).toUpperCase()} PLACE`,
    VIEW_W / 2, 104, 56, place === 1 ? '#ffe45e' : '#ffffff', 'center', 900);
  text(ctx, `Your time ${formatTime(race.player.finishedAt ?? race.raceTime)} · best lap ${formatTime(race.bestLap ?? 0)}`,
    VIEW_W / 2, 142, 23, '#bfe9ff', 'center', 700);
  panel(ctx, VIEW_W / 2 - 320, 166, 640, 56 + order.length * 42, 0.78);
  text(ctx, 'RESULTS — PASAR MALAM CIRCUIT', VIEW_W / 2, 202, 20, '#ffe45e', 'center', 900);
  order.forEach((kart, i) => {
    const y = 246 + i * 42;
    if (kart.isPlayer) { ctx.fillStyle = 'rgba(255,228,94,0.20)'; rr(ctx, VIEW_W / 2 - 300, y - 29, 600, 38, 10); ctx.fill(); }
    ctx.fillStyle = kart.racer.body; rr(ctx, VIEW_W / 2 - 282, y - 24, 26, 26, 6); ctx.fill();
    text(ctx, `${i + 1}.`, VIEW_W / 2 - 238, y, 25, '#ffffff', 'left', 900);
    text(ctx, `${kart.racer.name} — ${kart.racer.crew}`, VIEW_W / 2 - 196, y, 23, kart.isPlayer ? '#ffe45e' : '#eef2ff', 'left', kart.isPlayer ? 900 : 700);
    text(ctx, kart.finishedAt !== null ? formatTime(kart.finishedAt) : `lap ${kart.lap}`, VIEW_W / 2 + 282, y, 21, '#bfe9ff', 'right', 700);
  });
  drawButton(ctx, buttons.again, '↻  RACE AGAIN', '#ff4d6d');
}
