// Lentera Monsoon GP — boot, game loop, screens and deterministic shot states.
// Shot states (?shot=start|play|drift|end&seed=1) freeze the simulation at a
// composed moment so screenshots are real renders of this exact code.
import { MAX_SPEED, SEG_LEN, VIEW_H, VIEW_W } from './config.js';
import { Input } from './input.js';
import { Race } from './race.js';
import { Renderer } from './render.js';
import { SoundEngine } from './audio.js';
import { drawCountdown, drawFinish, drawHud, drawPause, drawTitle } from './hud.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shot = params.get('shot');

const race = new Race(seed);
const renderer = new Renderer(ctx);
const input = new Input(canvas, VIEW_W, VIEW_H);
const sound = new SoundEngine();
const status = document.getElementById('status');
window.addEventListener('error', (e) => { status.textContent = 'Error: ' + e.message; });

const buttons = {
  start: { x: VIEW_W / 2 - 170, y: 502, w: 340, h: 68 },
  resume: { x: VIEW_W / 2 - 170, y: 330, w: 340, h: 64 },
  restart: { x: VIEW_W / 2 - 170, y: 416, w: 340, h: 64 },
  again: { x: VIEW_W / 2 - 170, y: 606, w: 340, h: 64 },
};
const hit = (b, p) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

function beginRace() {
  sound.ensure();
  race.reset();
  race.startCountdown();
  status.textContent = 'Race starting. Three laps of the Pasar Malam Circuit.';
}

function setupShot(name) {
  const track = race.track, p = race.player;
  race.time = 12.35;
  if (name === 'start') {
    // Full grid in view: seven rivals staggered ahead under the lantern arch.
    race.state = 'countdown'; race.countdown = 2.45; race.countShown = 3;
    race.karts.forEach((kart, i) => {
      const slot = kart.isPlayer ? 7 : i - 1;
      kart.progress = race.startOffset - slot * SEG_LEN * 4.6 - SEG_LEN * 2;
      kart.offset = slot % 2 ? 0.44 : -0.44;
      kart.speed = 0;
    });
    p.offset = 0; race.position = 8;
  } else if (name === 'play') {
    race.state = 'race'; race.raceTime = 74.2; race.bestLap = 61.4;
    p.progress = race.startOffset + track.length + SEG_LEN * 71;
    p.offset = -0.18; p.speed = MAX_SPEED * 0.94; p.boostT = 1.6; p.item = 'shield'; p.steerVis = 0.35;
    const ahead = [[1, 7, 0.38], [2, 13, -0.42], [3, 24, 0.12], [4, 33, -0.55]];
    for (const [i, segs, off] of ahead) {
      race.karts[i].progress = p.progress + segs * SEG_LEN;
      race.karts[i].offset = off; race.karts[i].speed = MAX_SPEED * 0.9;
    }
    race.karts[1].shieldT = 3; race.karts[2].boostT = 1.2;
    for (let i = 5; i < 8; i++) { race.karts[i].progress = p.progress - (i - 3) * SEG_LEN * 11; race.karts[i].offset = i % 2 ? 0.4 : -0.4; }
    race.position = 5; race.say('LAP 2/3 — ITEM BOXES AHEAD!', 3);
  } else if (name === 'drift') {
    race.state = 'race'; race.raceTime = 128.6; race.bestLap = 60.8;
    const hairpin = Math.floor(track.segments.length * 0.52);
    p.progress = race.startOffset + track.length * 2 + hairpin * SEG_LEN;
    p.offset = 0.30; p.speed = MAX_SPEED * 0.88; p.steerVis = -0.9;
    p.drifting = true; p.driftCharge = 1.05; p.item = 'boost';
    const ahead = [[1, 11, -0.35], [2, 21, 0.30], [3, 34, -0.1]];
    for (const [i, segs, off] of ahead) {
      race.karts[i].progress = p.progress + segs * SEG_LEN;
      race.karts[i].offset = off; race.karts[i].speed = MAX_SPEED * 0.86;
    }
    for (let i = 4; i < 8; i++) { race.karts[i].progress = p.progress - (i - 2) * SEG_LEN * 10; race.karts[i].offset = i % 2 ? 0.42 : -0.42; }
    race.position = 4; race.say('FINAL LAP!', 3);
    for (let i = 0; i < 26; i++) race.particles.push({
      kind: 'spark', x: p.offset + ((i * 37) % 10 - 5) / 12, z: p.progress - (i % 6) * SEG_LEN * 0.5,
      vx: 0, vy: 0, y: (i % 5) * 0.14, life: 0.9, color: i % 2 ? '#00e5ff' : '#ffd166',
    });
  } else if (name === 'end') {
    race.state = 'finish'; race.raceTime = 182.4; race.bestLap = 59.7;
    p.progress = race.startOffset + track.length * 3 + SEG_LEN * 7;
    p.offset = 0; p.speed = MAX_SPEED * 0.55; p.finishedAt = 182.4; p.boostT = 0.8;
    const times = [null, 184.1, 186.8, 189.3, 192.0, 195.6, 199.2, 203.5];
    race.karts.forEach((kart, i) => {
      if (kart.isPlayer) return;
      kart.finishedAt = times[i];
      kart.progress = p.progress - (4 + i * 3.2) * SEG_LEN;
      kart.offset = i % 2 ? 0.48 : -0.48; kart.speed = MAX_SPEED * 0.5;
    });
    race.position = 1;
    const colors = ['#ff4d6d', '#ffe45e', '#00e5ff', '#00e5a0', '#ff7a1a'];
    for (let i = 0; i < 90; i++) race.particles.push({
      kind: 'confetti', x: ((i * 53) % 24 - 12) / 8, z: p.progress + (i % 9) * SEG_LEN * 0.8,
      vx: 0, vy: 0, y: ((i * 29) % 20) / 7, life: 2.5, color: colors[i % colors.length],
    });
  }
}
if (shot) setupShot(shot);

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (!shot) {
    for (const click of input.takeClicks()) {
      sound.ensure();
      if (race.state === 'title' && hit(buttons.start, click)) beginRace();
      else if (race.state === 'pause' && hit(buttons.resume, click)) race.state = 'race';
      else if (race.state === 'pause' && hit(buttons.restart, click)) beginRace();
      else if (race.state === 'finish' && hit(buttons.again, click)) beginRace();
    }
    if (input.consume('m')) { sound.ensure(); status.textContent = sound.toggleMute() ? 'Muted.' : 'Sound on.'; }
    if (race.state === 'title' && input.consume('enter', ' ')) beginRace();
    else if (race.state === 'finish' && input.consume('enter', 'r')) beginRace();
    else if ((race.state === 'race' || race.state === 'countdown') && input.consume('p', 'escape')) race.state = 'pause';
    else if (race.state === 'pause' && input.consume('p', 'escape', 'enter')) race.state = 'race';

    if (race.state !== 'pause') race.update(dt, input, sound);
    sound.setEngine(race.player.speed / MAX_SPEED, race.state === 'race');
    sound.updateMusic(dt, race.state === 'race' || race.state === 'countdown');
    if (race.state === 'race' && Math.floor(now / 1000) !== Math.floor((now - dt * 1000) / 1000)) {
      status.textContent = `Lap ${race.playerLap} of 3, position ${race.position} of 8.`;
    }
    input.endFrame();
  }

  renderer.render(race);
  if (race.state === 'title') { drawTitle(ctx, race, buttons); }
  else if (race.state === 'countdown') { drawHud(ctx, race); drawCountdown(ctx, race); }
  else if (race.state === 'pause') { drawHud(ctx, race); drawPause(ctx, buttons); }
  else if (race.state === 'finish') { drawFinish(ctx, race, buttons); }
  else drawHud(ctx, race);
}
requestAnimationFrame(frame);
