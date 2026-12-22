// Race simulation: player physics (steer / drift / boost / off-road), seven AI
// rivals with rubber-banding and item use, item boxes, slicks, laps and places.
import { ACCEL, BOOST_SPEED, BRAKE, CENTRIFUGAL, DECEL, ITEM_KEYS, MAX_SPEED, OFFROAD_LIMIT, RACERS, SEG_LEN, TOTAL_LAPS } from './config.js';
import { Track } from './track.js';
import { clamp, makeRandom, overlap } from './random.js';

export class Race {
  constructor(seed = 1) {
    this.seed = seed;
    this.track = new Track(seed);
    this.reset();
  }

  reset() {
    this.random = makeRandom(this.seed * 104729 + 7);
    this.state = 'title';           // title | countdown | race | pause | finish
    this.countdown = 3.999; this.countShown = 4;
    this.time = 0; this.raceTime = 0; this.message = ''; this.messageT = 0;
    this.particles = []; this.shake = 0;
    // Grid sits just before the chequered line (near the track wrap) so the
    // arch, line and rivals ahead are all in view at the countdown.
    this.startOffset = this.track.length - SEG_LEN * 14;
    const gridOrder = [1, 2, 3, 0, 4, 5, 6, 7];
    this.karts = RACERS.map((racer, i) => {
      const slot = gridOrder.indexOf(i);
      return {
        racer, isPlayer: i === 0,
        progress: this.startOffset - slot * SEG_LEN * 4.4 - SEG_LEN * 2,
        offset: slot % 2 ? 0.42 : -0.42,
        speed: 0, steerVis: 0, item: null, boostT: 0, shieldT: 0, spinT: 0,
        driftCharge: 0, drifting: false, finishedAt: null, lap: 1,
        wanderPhase: this.random() * Math.PI * 2, itemTimer: 4 + this.random() * 9,
      };
    });
    this.player = this.karts[0];
    this.position = 4; this.bestLap = null; this.lapStart = 0; this.lastLap = null;
    for (const seg of this.track.segments) { seg.slicks = []; for (const b of seg.boxes) b.taken = 0; }
  }

  startCountdown() { this.state = 'countdown'; this.countdown = 3.999; this.countShown = 4; }
  lapOf(kart) { return clamp(Math.floor((kart.progress - this.startOffset) / this.track.length) + 1, 1, TOTAL_LAPS); }
  get playerLap() { return this.lapOf(this.player); }

  standings() {
    return [...this.karts].sort((a, b) => {
      if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
      if (a.finishedAt !== null) return -1;
      if (b.finishedAt !== null) return 1;
      return b.progress - a.progress;
    });
  }

  say(text, seconds = 2.2) { this.message = text; this.messageT = seconds; }

  giveItem(kart) {
    // Comeback weighting: racers further back draw stronger items.
    const place = this.standings().indexOf(kart) + 1;
    const pool = place <= 2 ? ['slick', 'shield', 'boost']
      : place <= 5 ? ['boost', 'shield', 'slick', 'boost']
      : ['surge', 'boost', 'boost', 'shield'];
    kart.item = pool[Math.floor(this.random() * pool.length)];
    return kart.item;
  }

  useItem(kart, sound) {
    if (!kart.item || kart.spinT > 0) return;
    const item = kart.item; kart.item = null;
    if (item === 'boost') { kart.boostT = Math.max(kart.boostT, 2.4); if (kart.isPlayer) sound?.boost(); }
    if (item === 'surge') { kart.boostT = Math.max(kart.boostT, 4.2); kart.shieldT = Math.max(kart.shieldT, 4.2); if (kart.isPlayer) sound?.boost(); }
    if (item === 'shield') { kart.shieldT = Math.max(kart.shieldT, 7); if (kart.isPlayer) sound?.shield(); }
    if (item === 'slick') {
      const seg = this.track.segmentAt(kart.progress - SEG_LEN * 3);
      seg.slicks.push({ offset: kart.offset, owner: kart, age: 0 });
      if (kart.isPlayer) sound?.slick();
    }
    if (kart.isPlayer) this.say(item.toUpperCase() + '!', 1.1);
  }

  hitSlick(kart, sound) {
    if (kart.shieldT > 0) { kart.shieldT = 0; if (kart.isPlayer) this.say('SHIELD SAVED YOU!', 1.6); return; }
    kart.spinT = 1.25; kart.speed *= 0.32; kart.boostT = 0;
    if (kart.isPlayer) { sound?.spin(); this.shake = 0.5; this.say('CHILI-OIL SPIN!', 1.6); }
  }

  update(dt, input, sound) {
    this.time += dt;
    if (this.messageT > 0) this.messageT -= dt;
    this.shake = Math.max(0, this.shake - dt * 1.6);
    this.updateParticles(dt);
    for (const seg of this.track.segments) {
      for (const b of seg.boxes) if (b.taken > 0) b.taken -= dt;
      for (const s of seg.slicks) s.age += dt;
      seg.slicks = seg.slicks.filter(s => s.age < 26);
    }
    if (this.state === 'countdown') {
      this.countdown -= dt;
      const shown = Math.ceil(this.countdown);
      if (shown !== this.countShown && shown >= 0) { this.countShown = shown; sound?.beep(shown === 0); }
      if (this.countdown <= 0) { this.state = 'race'; this.raceTime = 0; this.lapStart = 0; this.say('GO!', 1.2); }
      return;
    }
    if (this.state !== 'race' && this.state !== 'finish') return;
    if (this.state === 'race') this.raceTime += dt;

    const p = this.player;
    const prevLap = this.playerLap;
    this.updatePlayer(dt, input, sound);
    for (const kart of this.karts) if (!kart.isPlayer) this.updateAI(kart, dt, sound);
    this.collideKarts(sound);

    const order = this.standings();
    this.position = order.indexOf(p) + 1;
    if (this.state === 'race' && this.playerLap > prevLap) {
      this.lastLap = this.raceTime - this.lapStart; this.lapStart = this.raceTime;
      if (!this.bestLap || this.lastLap < this.bestLap) this.bestLap = this.lastLap;
      sound?.lap();
      this.say(this.playerLap >= TOTAL_LAPS ? 'FINAL LAP!' : `LAP ${this.playerLap} / ${TOTAL_LAPS}`, 2.0);
    }
    for (const kart of this.karts) {
      kart.lap = this.lapOf(kart);
      if (kart.finishedAt === null && kart.progress >= this.startOffset + this.track.length * TOTAL_LAPS) {
        kart.finishedAt = this.raceTime;
        if (kart.isPlayer && this.state === 'race') {
          this.state = 'finish'; sound?.fanfare();
          this.burstConfetti();
        }
      }
    }
    if (this.state === 'finish') {
      // Rivals keep rolling in so the results table completes itself.
      for (const kart of this.karts) if (kart.finishedAt === null) kart.progress += kart.speed * dt * 0.4;
    }
  }

  updatePlayer(dt, input, sound) {
    const p = this.player;
    const seg = this.track.segmentAt(p.progress);
    const speedPct = p.speed / MAX_SPEED;
    const dx = dt * 2.15 * speedPct;
    const steer = p.spinT > 0 ? 0 : input.steer;
    p.steerVis += (steer - p.steerVis) * Math.min(1, dt * 10);

    // Drift: hold Shift while steering at speed; release for a mini-turbo.
    const wantDrift = input.drifting && Math.abs(steer) > 0.25 && p.speed > MAX_SPEED * 0.42 && p.spinT <= 0;
    if (wantDrift) {
      if (!p.drifting) { p.drifting = true; p.driftCharge = 0; }
      p.driftCharge = Math.min(1.6, p.driftCharge + dt);
      if (p.driftCharge >= 0.85 && !p.driftReadyPinged) { p.driftReadyPinged = true; sound?.driftReady(); }
      this.spawnSparks(p, p.driftCharge >= 0.85 ? '#00e5ff' : '#ffd166');
    } else if (p.drifting) {
      p.drifting = false; p.driftReadyPinged = false;
      if (p.driftCharge >= 0.85) { p.boostT = Math.max(p.boostT, 1.15); sound?.boost(); this.say('MINI-TURBO!', 0.9); }
      p.driftCharge = 0;
    }

    p.offset += dx * steer * (p.drifting ? 1.55 : 1);
    p.offset -= dx * speedPct * seg.curve * CENTRIFUGAL * (p.drifting ? 0.45 : 1);
    p.offset = clamp(p.offset, -2.35, 2.35);

    const boosting = p.boostT > 0;
    const topSpeed = boosting ? BOOST_SPEED : MAX_SPEED;
    if (p.spinT > 0) { p.spinT -= dt; p.speed += DECEL * 2.2 * dt; }
    else if (input.throttle) p.speed += ACCEL * (boosting ? 1.5 : 1) * dt;
    else if (input.braking) p.speed += BRAKE * dt;
    else p.speed += DECEL * dt;
    if (Math.abs(p.offset) > 1 && p.speed > OFFROAD_LIMIT && !boosting) p.speed += DECEL * 2.6 * dt;
    p.speed = clamp(p.speed, 0, topSpeed);
    if (!boosting && p.speed > MAX_SPEED) p.speed = Math.max(MAX_SPEED, p.speed - ACCEL * 0.7 * dt);
    p.boostT = Math.max(0, p.boostT - dt);
    p.shieldT = Math.max(0, p.shieldT - dt);
    p.progress += p.speed * dt;
    if (boosting) this.spawnFlames(p);

    // Boost pads on the hairpin shortcut.
    if (seg.boostPad !== undefined && Math.abs(p.offset - seg.boostPad) < 0.34 && p.speed > MAX_SPEED * 0.3) {
      if (p.boostT < 0.7) { p.boostT = 0.9; sound?.boost(); }
    }
    this.checkPickups(p, sound);
    this.checkSlicks(p, sound);
    if (input.consume(' ', 'e')) this.useItem(p, sound);
  }

  updateAI(kart, dt, sound) {
    const seg = this.track.segmentAt(kart.progress);
    const gap = kart.progress - this.player.progress;
    // Gentle rubber-banding keeps the pack honest but beatable.
    let target = MAX_SPEED * kart.racer.skill;
    if (gap > SEG_LEN * 90) target *= 0.965;
    if (gap < -SEG_LEN * 90) target *= 1.035;
    target *= 1 - Math.min(0.30, Math.abs(seg.curve) * 0.045) * (kart.boostT > 0 ? 0.4 : 1);
    if (kart.boostT > 0) target = BOOST_SPEED * 0.96;
    if (kart.spinT > 0) { kart.spinT -= dt; target = MAX_SPEED * 0.12; }
    kart.speed += clamp(target - kart.speed, -MAX_SPEED * dt * 0.9, ACCEL * 0.82 * dt);
    kart.boostT = Math.max(0, kart.boostT - dt);
    kart.shieldT = Math.max(0, kart.shieldT - dt);
    // Racing line: lean into curves, wander a little, dodge slicks sometimes.
    kart.wanderPhase += dt * 0.55;
    let wantOffset = clamp(-seg.curve * 0.085, -0.62, 0.62) + Math.sin(kart.wanderPhase) * 0.34;
    for (const slick of seg.slicks) if (Math.abs(slick.offset - kart.offset) < 0.4) wantOffset = slick.offset + (kart.offset >= slick.offset ? 0.75 : -0.75);
    kart.steerVis = clamp((wantOffset - kart.offset) * 1.6, -1, 1);
    kart.offset += clamp(wantOffset - kart.offset, -dt * 0.85, dt * 0.85);
    kart.offset = clamp(kart.offset, -0.92, 0.92);
    kart.progress += kart.speed * dt;
    kart.itemTimer -= dt;
    if (kart.item && kart.itemTimer <= 0) { this.useItem(kart, sound); kart.itemTimer = 5 + this.random() * 9; }
    this.checkPickups(kart, sound);
    this.checkSlicks(kart, sound);
  }

  checkPickups(kart, sound) {
    if (kart.item) return;
    const seg = this.track.segmentAt(kart.progress);
    for (const box of seg.boxes) {
      if (box.taken <= 0 && Math.abs(box.offset - kart.offset) < 0.30) {
        box.taken = 6;
        const item = this.giveItem(kart);
        if (kart.isPlayer) { sound?.pickup(); this.say(`GOT ${item.toUpperCase()} — SPACE!`, 1.5); }
        return;
      }
    }
  }

  checkSlicks(kart, sound) {
    const seg = this.track.segmentAt(kart.progress);
    for (let i = seg.slicks.length - 1; i >= 0; i--) {
      const slick = seg.slicks[i];
      if (slick.owner === kart && slick.age < 1.2) continue;
      if (Math.abs(slick.offset - kart.offset) < 0.30 && kart.speed > MAX_SPEED * 0.18) {
        seg.slicks.splice(i, 1);
        this.hitSlick(kart, sound);
        return;
      }
    }
  }

  collideKarts(sound) {
    const p = this.player;
    for (const kart of this.karts) {
      if (kart.isPlayer) continue;
      const dz = kart.progress - p.progress;
      if (Math.abs(dz) < SEG_LEN * 1.15 && overlap(p.offset, 0.52, kart.offset, 0.52, 0.85)) {
        if (p.shieldT > 0 && kart.spinT <= 0) { kart.spinT = 1.1; kart.speed *= 0.4; this.say('SHIELD BUMP!', 1.2); sound?.bump(); continue; }
        if (dz > 0 && p.speed > kart.speed) { p.speed = kart.speed * 0.94; sound?.bump(); this.shake = Math.max(this.shake, 0.22); }
        p.offset += (p.offset >= kart.offset ? 1 : -1) * 0.012;
        kart.offset += (kart.offset >= p.offset ? 1 : -1) * 0.010;
      }
    }
  }

  spawnSparks(kart, color) {
    for (let i = 0; i < 2; i++) this.particles.push({
      kind: 'spark', x: kart.offset + (Math.random() - 0.5) * 0.5, z: kart.progress,
      vx: (Math.random() - 0.5) * 1.4, vy: Math.random() * 1.6, life: 0.4, color,
    });
  }
  spawnFlames(kart) {
    this.particles.push({ kind: 'flame', x: kart.offset + (Math.random() - 0.5) * 0.3, z: kart.progress - SEG_LEN, vx: 0, vy: 0.6, life: 0.3, color: '#00e5ff' });
  }
  burstConfetti() {
    const colors = ['#ff4d6d', '#ffe45e', '#00e5ff', '#00e5a0', '#ff7a1a'];
    for (let i = 0; i < 130; i++) this.particles.push({
      kind: 'confetti', x: this.player.offset + (Math.random() - 0.5) * 2.4, z: this.player.progress + Math.random() * SEG_LEN * 4,
      vx: (Math.random() - 0.5) * 1.8, vy: 2 + Math.random() * 3, life: 2.6 + Math.random(), color: colors[i % colors.length],
    });
  }
  updateParticles(dt) {
    for (const pt of this.particles) { pt.life -= dt; pt.x += pt.vx * dt; pt.vy -= (pt.kind === 'confetti' ? 2.2 : 3.5) * dt; pt.y = (pt.y || 0) + pt.vy * dt; }
    this.particles = this.particles.filter(pt => pt.life > 0).slice(-260);
  }
}
export { ITEM_KEYS };
