// Pseudo-3D renderer: projected road segments with wet neon reflections,
// parallax monsoon skyline, billboard scenery, rival karts and the player kart.
import { CAM_DEPTH, CAM_H, DRAW_DIST, FOG_DENSITY, ROAD_W, SEG_LEN, VIEW_H, VIEW_W } from './config.js';
import { drawItemBox, drawKart, drawScenery, drawSlick } from './kart-art.js';
import { clamp } from './random.js';

const PALETTE = {
  light: { road: '#3b3358', ground: '#173b3a', rumble: '#ff4d6d', lane: '#ffe9b8' },
  dark:  { road: '#332b4e', ground: '#12302f', rumble: '#00c2ff', lane: '#332b4e' },
  gridLight: { road: '#453a66', ground: '#173b3a', rumble: '#ffffff', lane: '#ffffff' },
  gridDark:  { road: '#2c2447', ground: '#12302f', rumble: '#14101f', lane: '#2c2447' },
};

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.closePath(); ctx.fill();
}
function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(VIEW_W / 2 + (p.screen.scale * p.camera.x * VIEW_W) / 2);
  p.screen.y = Math.round(VIEW_H / 2 - (p.screen.scale * p.camera.y * VIEW_H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * VIEW_W) / 2);
}

export class Renderer {
  constructor(ctx) { this.ctx = ctx; this.skyOffset = 0; this.hillOffset = 0; }

  render(race) {
    const ctx = this.ctx, track = race.track, player = race.player;
    const camProgress = player.progress - SEG_LEN * 9; // camera sits behind the player kart
    const position = ((camProgress % track.length) + track.length) % track.length;
    const baseSeg = track.segmentAt(position);
    const basePct = (position % SEG_LEN) / SEG_LEN;
    const playerSeg = track.segmentAt(player.progress + CAM_H * CAM_DEPTH);
    const playerPct = (((player.progress + CAM_H * CAM_DEPTH) % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN;
    const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
    const maxY = VIEW_H;
    const shakeX = race.shake ? (Math.random() - 0.5) * race.shake * 26 : 0;
    const shakeY = race.shake ? (Math.random() - 0.5) * race.shake * 16 : 0;

    ctx.save(); ctx.translate(shakeX, shakeY);
    this.drawSky(race, baseSeg.curve, player.speed);
    let x = 0, dx = -(baseSeg.curve * basePct);
    let clip = maxY;
    const drawn = [];
    for (let n = 0; n < DRAW_DIST; n++) {
      const seg = track.segments[(baseSeg.index + n) % track.segments.length];
      seg.looped = seg.index < baseSeg.index;
      seg.fog = Math.exp(-FOG_DENSITY * Math.pow(n / DRAW_DIST, 2) * 2.2);
      seg.clip = clip;
      const camZ = position - (seg.looped ? track.length : 0);
      project(seg.p1, player.offset * ROAD_W - x, playerY + CAM_H, camZ);
      project(seg.p2, player.offset * ROAD_W - x - dx, playerY + CAM_H, camZ);
      x += dx; dx += seg.curve;
      if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= clip) continue;
      this.drawSegment(seg, race);
      clip = seg.p1.screen.y;
      drawn.push(seg);
    }
    // Sprites/karts back-to-front.
    for (let n = drawn.length - 1; n >= 0; n--) this.drawSegmentSprites(drawn[n], race, position);
    this.drawRivals(race, position, playerY);
    this.drawParticles(race, position, playerY);
    this.drawPlayerKart(race);
    if (player.boostT > 0) this.drawSpeedLines(race);
    ctx.restore();
    this.drawVignette(race);
  }

  drawSky(race, curve, speed) {
    const ctx = this.ctx;
    const horizon = VIEW_H * 0.52;
    const sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#160a33'); sky.addColorStop(0.45, '#3b1163');
    sky.addColorStop(0.78, '#8e2a6e'); sky.addColorStop(1, '#ff7a4d');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW_W, horizon + 2);
    // Setting sun disc with monsoon bands.
    const sunX = VIEW_W * 0.70, sunY = horizon - 92;
    const sun = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 118);
    sun.addColorStop(0, 'rgba(255,240,190,0.98)'); sun.addColorStop(0.45, 'rgba(255,170,80,0.92)'); sun.addColorStop(1, 'rgba(255,77,109,0)');
    ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(sunX, sunY, 118, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sunX, sunY, 52, 0, Math.PI * 2); ctx.fill();
    // Stars up top, drifting rain streaks.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 70; i++) {
      const sx = ((i * 173.3) % VIEW_W), sy = ((i * 97.7) % (horizon * 0.55));
      ctx.globalAlpha = 0.25 + ((i * 37) % 10) / 14;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Parallax island hills + market rooftops silhouette.
    this.skyOffset = (this.skyOffset + curve * speed * 0.0000016) % VIEW_W;
    this.hillOffset = (this.hillOffset + curve * speed * 0.000004) % VIEW_W;
    this.ridge(this.skyOffset, horizon, 120, '#2a1450', 0.9);
    this.ridge(this.hillOffset, horizon, 66, '#1c0d38', 1.7);
    // Rooftop + lantern dots along the horizon.
    ctx.fillStyle = '#140826';
    for (let i = -1; i < 16; i++) {
      const bx = i * 92 - (this.hillOffset * 1.6 % 92), bh = 26 + ((i * 53) % 34);
      ctx.fillRect(bx, horizon - bh, 78, bh);
      ctx.beginPath(); ctx.moveTo(bx - 5, horizon - bh); ctx.lineTo(bx + 39, horizon - bh - 17); ctx.lineTo(bx + 83, horizon - bh); ctx.closePath(); ctx.fill();
    }
    const cols = ['#ff4d6d', '#ffe45e', '#00e5ff', '#00e5a0'];
    for (let i = 0; i < 46; i++) {
      ctx.fillStyle = cols[i % 4]; ctx.globalAlpha = 0.55 + 0.45 * Math.sin(race.time * 2 + i);
      ctx.beginPath(); ctx.arc((i * 61.7 - this.hillOffset * 2) % (VIEW_W + 40), horizon - 14 - ((i * 29) % 30), 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#12302f'; ctx.fillRect(0, horizon, VIEW_W, VIEW_H - horizon);
  }

  ridge(offset, horizon, amp, color, freq) {
    const ctx = this.ctx;
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, horizon);
    for (let px = 0; px <= VIEW_W; px += 32) {
      const t = (px + offset) / VIEW_W;
      const y = horizon - amp * (0.35 + 0.65 * Math.abs(Math.sin(t * Math.PI * freq + 1.2)) * Math.abs(Math.sin(t * Math.PI * 0.7)));
      ctx.lineTo(px, y);
    }
    ctx.lineTo(VIEW_W, horizon); ctx.closePath(); ctx.fill();
  }

  drawSegment(seg, race) {
    const ctx = this.ctx, p1 = seg.p1.screen, p2 = seg.p2.screen;
    const c = PALETTE[seg.color] || PALETTE.light;
    ctx.fillStyle = c.ground; ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
    // Wet ground sheen bands.
    if (seg.color === 'light') { ctx.fillStyle = 'rgba(0,229,255,0.05)'; ctx.fillRect(0, p2.y, VIEW_W, Math.max(1, (p1.y - p2.y) * 0.4)); }
    const r1 = p1.w / 7.5, r2 = p2.w / 7.5, l1 = p1.w / 34, l2 = p2.w / 34;
    polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, c.rumble);
    polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, c.rumble);
    polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, c.road);
    // Neon edge strips.
    polygon(ctx, p1.x - p1.w, p1.y, p1.x - p1.w + l1 * 1.6, p1.y, p2.x - p2.w + l2 * 1.6, p2.y, p2.x - p2.w, p2.y, 'rgba(0,229,255,0.75)');
    polygon(ctx, p1.x + p1.w - l1 * 1.6, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w - l2 * 1.6, p2.y, 'rgba(255,77,109,0.75)');
    if (seg.finish) {
      // Chequered start/finish line.
      const cells = 10;
      for (let i = 0; i < cells; i++) {
        const fx1 = p1.x - p1.w + (2 * p1.w * i) / cells, fx2 = p1.x - p1.w + (2 * p1.w * (i + 1)) / cells;
        const gx1 = p2.x - p2.w + (2 * p2.w * i) / cells, gx2 = p2.x - p2.w + (2 * p2.w * (i + 1)) / cells;
        polygon(ctx, fx1, p1.y, fx2, p1.y, gx2, p2.y, gx1, p2.y, i % 2 ? '#14101f' : '#ffffff');
      }
    } else if (seg.color === 'light') {
      for (const laneX of [-0.36, 0, 0.36]) {
        polygon(ctx, p1.x + p1.w * laneX - l1 / 2, p1.y, p1.x + p1.w * laneX + l1 / 2, p1.y,
          p2.x + p2.w * laneX + l2 / 2, p2.y, p2.x + p2.w * laneX - l2 / 2, p2.y, c.lane);
      }
    }
    if (seg.boostPad !== undefined) {
      const bx1 = p1.x + p1.w * seg.boostPad, bx2 = p2.x + p2.w * seg.boostPad;
      const pulse = 0.55 + 0.45 * Math.sin(race.time * 9 + seg.index);
      polygon(ctx, bx1 - p1.w * 0.20, p1.y, bx1 + p1.w * 0.20, p1.y, bx2 + p2.w * 0.20, p2.y, bx2 - p2.w * 0.20, p2.y,
        `rgba(0,229,255,${0.22 + pulse * 0.30})`);
    }
    if (seg.fog < 0.98) {
      ctx.fillStyle = `rgba(64,28,92,${(1 - seg.fog) * 0.72})`;
      ctx.fillRect(0, p2.y, VIEW_W, p1.y - p2.y);
    }
  }

  drawSegmentSprites(seg, race, position) {
    const ctx = this.ctx, scale = seg.p1.screen.scale;
    const destW = seg.p1.screen.w;
    ctx.save();
    if (seg.clip < VIEW_H) { ctx.beginPath(); ctx.rect(0, 0, VIEW_W, seg.clip); ctx.clip(); }
    for (const sprite of seg.sprites) {
      const sx = seg.p1.screen.x + scale * sprite.offset * ROAD_W * VIEW_W / 2;
      const sy = seg.p1.screen.y;
      const s = Math.min(destW * 0.62, 185);
      if (s < 3 || sx < -s * 3 || sx > VIEW_W + s * 3) continue;
      drawScenery(ctx, sprite.kind, sx, sy, s, sprite.hue, sprite.seed || 0.5, race.time);
    }
    for (const box of seg.boxes) {
      if (box.taken > 0) continue;
      const sx = seg.p1.screen.x + scale * box.offset * ROAD_W * VIEW_W / 2;
      const size = clamp(destW * 0.34, 4, 150);
      if (size > 7) drawItemBox(ctx, sx, seg.p1.screen.y - size * 0.85, size, race.time, box.spin);
    }
    for (const slick of seg.slicks) {
      const sx = seg.p1.screen.x + scale * slick.offset * ROAD_W * VIEW_W / 2;
      if (destW > 14) drawSlick(ctx, sx, seg.p1.screen.y, destW * 0.42);
    }
    ctx.restore();
  }

  // Project any kart (rival) relative to the camera; returns null when behind.
  kartScreen(race, kart, position, playerY) {
    const track = race.track;
    let dz = kart.progress - race.player.progress;
    if (dz < -track.length / 2) dz += track.length;
    if (dz > track.length / 2) dz -= track.length;
    if (dz < -SEG_LEN * 4 || dz > DRAW_DIST * SEG_LEN) return null;
    const dzCam = dz + SEG_LEN * 9;
    const seg = track.segmentAt(kart.progress);
    const pct = ((kart.progress % SEG_LEN) + SEG_LEN) % SEG_LEN / SEG_LEN;
    const worldY = seg.p1.world.y + (seg.p2.world.y - seg.p1.world.y) * pct;
    // Lateral curve displacement accumulated to that segment (approx via screen x of its segment).
    const baseX = seg.p1.screen.x;
    const scale = CAM_DEPTH / Math.max(SEG_LEN, dzCam);
    const roadX = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct;
    const roadW = seg.p1.screen.w + (seg.p2.screen.w - seg.p1.screen.w) * pct;
    const x = roadX + roadW * kart.offset;
    const y = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
    const w = clamp(scale * ROAD_W * VIEW_W * 0.165, 2, 420);
    return { x, y, w, dz, seg };
  }

  drawRivals(race, position, playerY) {
    const ctx = this.ctx;
    const visible = [];
    for (const kart of race.karts) {
      if (kart.isPlayer) continue;
      const s = this.kartScreen(race, kart, position, playerY);
      if (s) visible.push({ kart, ...s });
    }
    visible.sort((a, b) => b.dz - a.dz);
    for (const v of visible) {
      if (v.w < 7) continue;
      drawKart(ctx, v.x, v.y, v.w, v.kart.racer, {
        lean: v.kart.steerVis, flame: v.kart.boostT > 0, shield: v.kart.shieldT > 0,
        spin: v.kart.spinT > 0 ? race.time * 14 : 0, time: race.time,
        name: v.dz < SEG_LEN * 46 ? v.kart.racer.name : null,
      });
    }
  }

  drawParticles(race, position, playerY) {
    const ctx = this.ctx;
    for (const pt of race.particles) {
      const dz = pt.z - race.player.progress + SEG_LEN * 9;
      if (dz < SEG_LEN * 0.3 || dz > SEG_LEN * 60) continue;
      const scale = CAM_DEPTH / Math.max(SEG_LEN, dz);
      const x = VIEW_W / 2 + scale * (pt.x - race.player.offset) * ROAD_W * VIEW_W / 2;
      const y = VIEW_H * 0.86 - scale * (pt.y || 0) * 900 - dz * 0.004;
      const size = clamp(scale * 2600, 2, 15);
      ctx.globalAlpha = clamp(pt.life, 0, 1);
      ctx.fillStyle = pt.color;
      if (pt.kind === 'confetti') ctx.fillRect(x, y, size, size * 0.55);
      else { ctx.beginPath(); ctx.arc(x, y, size * 0.5, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }

  drawPlayerKart(race) {
    const ctx = this.ctx, p = race.player;
    const speedPct = p.speed / (SEG_LEN * 62);
    const bounce = Math.sin(race.time * 31) * speedPct * 2.4;
    const w = 330;
    const x = VIEW_W / 2 + p.steerVis * 26;
    const y = VIEW_H - 34 + bounce;
    drawKart(ctx, x, y, w, p.racer, {
      lean: p.steerVis, flame: p.boostT > 0, shield: p.shieldT > 0,
      spin: p.spinT > 0 ? race.time * 14 : 0, time: race.time,
    });
    if (p.drifting) {
      ctx.fillStyle = p.driftCharge >= 0.85 ? 'rgba(0,229,255,0.9)' : 'rgba(255,209,102,0.9)';
      ctx.font = '900 25px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(p.driftCharge >= 0.85 ? 'DRIFT BOOST READY — RELEASE!' : 'DRIFTING…', VIEW_W / 2, VIEW_H - 308);
    }
  }

  drawSpeedLines(race) {
    const ctx = this.ctx;
    ctx.strokeStyle = 'rgba(180,245,255,0.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + race.time * 0.7;
      const r1 = 300 + ((i * 67 + race.time * 900) % 190);
      const cx = VIEW_W / 2, cy = VIEW_H * 0.46;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 * 0.62);
      ctx.lineTo(cx + Math.cos(a) * (r1 + 64), cy + Math.sin(a) * (r1 + 64) * 0.62);
      ctx.stroke();
    }
  }

  drawVignette(race) {
    const ctx = this.ctx;
    const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,2,24,0.42)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Light monsoon drizzle.
    ctx.strokeStyle = 'rgba(190,225,255,0.20)'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 55; i++) {
      const rx = ((i * 211.3 + race.time * 260) % (VIEW_W + 60)) - 30;
      const ry = ((i * 137.9 + race.time * 640) % VIEW_H);
      ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 17);
    }
    ctx.stroke();
  }
}
