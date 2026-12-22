// Procedural kart + scenery art: every sprite is drawn with canvas paths at
// projection time, so the game ships no image files and stays crisp at any size.

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

// Rear three-quarter kart. (x,y) is the ground contact centre, w the kart width.
export function drawKart(ctx, x, y, w, racer, opts = {}) {
  const h = w * 0.78, lean = opts.lean || 0, spin = opts.spin || 0;
  ctx.save();
  ctx.translate(x, y);
  // Wet-road reflection + shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.56, w * 0.13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 0.20; ctx.fillStyle = racer.body;
  ctx.beginPath(); ctx.ellipse(0, w * 0.10, w * 0.44, w * 0.10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.rotate(lean * 0.06 + Math.sin(spin) * 0.5);
  const squash = 1 - Math.abs(Math.sin(spin)) * 0.35;
  ctx.scale(squash, 1);

  // Exhaust flames when boosting.
  if (opts.flame) {
    for (const s of [-1, 1]) {
      const fx = s * w * 0.20, fy = -h * 0.16, fl = w * (0.34 + 0.14 * Math.sin(opts.time * 40 + s));
      const grad = ctx.createLinearGradient(fx, fy, fx, fy + fl);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, '#00e5ff'); grad.addColorStop(1, 'rgba(255,77,109,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(fx - w * 0.07, fy); ctx.lineTo(fx + w * 0.07, fy); ctx.lineTo(fx, fy + fl); ctx.closePath(); ctx.fill();
    }
  }
  // Rear tyres with glowing rims.
  for (const s of [-1, 1]) {
    const tx = s * w * 0.40, tw = w * 0.20, th = h * 0.42;
    ctx.fillStyle = '#14101f'; rr(ctx, tx - tw / 2, -th, tw, th, tw * 0.32); ctx.fill();
    ctx.fillStyle = '#2a2140'; rr(ctx, tx - tw / 2, -th, tw, th * 0.30, tw * 0.3); ctx.fill();
    ctx.fillStyle = racer.trim;
    ctx.beginPath(); ctx.ellipse(tx, -th * 0.42, tw * 0.26, th * 0.20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14101f';
    ctx.beginPath(); ctx.ellipse(tx, -th * 0.42, tw * 0.12, th * 0.10, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Chassis / rear bodywork with a two-tone sweep.
  const bodyGrad = ctx.createLinearGradient(0, -h * 0.62, 0, -h * 0.05);
  bodyGrad.addColorStop(0, shade(racer.body, 55)); bodyGrad.addColorStop(0.55, racer.body); bodyGrad.addColorStop(1, shade(racer.body, -70));
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.10);
  ctx.quadraticCurveTo(-w * 0.46, -h * 0.48, -w * 0.30, -h * 0.56);
  ctx.lineTo(w * 0.30, -h * 0.56);
  ctx.quadraticCurveTo(w * 0.46, -h * 0.48, w * 0.42, -h * 0.10);
  ctx.quadraticCurveTo(0, h * 0.02, -w * 0.42, -h * 0.10);
  ctx.fill();
  ctx.fillStyle = racer.trim;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.22); ctx.quadraticCurveTo(0, -h * 0.34, w * 0.42, -h * 0.22);
  ctx.lineTo(w * 0.42, -h * 0.13); ctx.quadraticCurveTo(0, -h * 0.25, -w * 0.42, -h * 0.13); ctx.closePath(); ctx.fill();
  // Tail lights + exhausts.
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#ff2244';
    ctx.shadowColor = '#ff2244'; ctx.shadowBlur = w * 0.06;
    rr(ctx, s * w * 0.30 - w * 0.09, -h * 0.40, w * 0.18, h * 0.09, w * 0.04); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#3a3352';
    ctx.beginPath(); ctx.ellipse(s * w * 0.20, -h * 0.16, w * 0.055, h * 0.05, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0d0a18';
    ctx.beginPath(); ctx.ellipse(s * w * 0.20, -h * 0.16, w * 0.032, h * 0.03, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Seat, driver torso, arms to the wheel.
  ctx.fillStyle = '#1d1533'; rr(ctx, -w * 0.24, -h * 0.78, w * 0.48, h * 0.34, w * 0.10); ctx.fill();
  ctx.fillStyle = shade(racer.trim, -10);
  ctx.beginPath(); ctx.ellipse(0, -h * 0.66, w * 0.20, h * 0.20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = shade(racer.trim, -25); ctx.lineWidth = w * 0.075; ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(s * w * 0.16, -h * 0.70);
    ctx.quadraticCurveTo(s * w * 0.34, -h * 0.62, s * w * 0.30, -h * 0.50); ctx.stroke();
  }
  // Helmet with visor stripe and a little lantern crest.
  const hy = -h * 0.94, hr = w * 0.185;
  const helmGrad = ctx.createRadialGradient(-hr * 0.4, hy - hr * 0.5, hr * 0.2, 0, hy, hr * 1.25);
  helmGrad.addColorStop(0, '#ffffff'); helmGrad.addColorStop(0.35, racer.helmet); helmGrad.addColorStop(1, shade(racer.body, -30));
  ctx.fillStyle = helmGrad;
  ctx.beginPath(); ctx.arc(0, hy, hr, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = racer.trim;
  ctx.beginPath(); ctx.ellipse(0, hy - hr * 0.55, hr * 0.30, hr * 0.58, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe45e'; ctx.shadowColor = '#ffb703'; ctx.shadowBlur = w * 0.05;
  ctx.beginPath(); ctx.ellipse(0, hy - hr * 1.08, hr * 0.22, hr * 0.30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // Rear wing on struts, crew colours.
  ctx.fillStyle = '#1d1533';
  ctx.fillRect(-w * 0.30, -h * 0.86, w * 0.05, h * 0.30);
  ctx.fillRect(w * 0.25, -h * 0.86, w * 0.05, h * 0.30);
  const wingGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  wingGrad.addColorStop(0, shade(racer.body, -40)); wingGrad.addColorStop(0.5, shade(racer.body, 40)); wingGrad.addColorStop(1, shade(racer.body, -40));
  ctx.fillStyle = wingGrad; rr(ctx, -w * 0.50, -h * 0.98, w, h * 0.13, w * 0.05); ctx.fill();
  ctx.fillStyle = racer.trim; rr(ctx, -w * 0.50, -h * 0.885, w, h * 0.035, w * 0.02); ctx.fill();

  if (opts.shield) {
    ctx.strokeStyle = 'rgba(255,228,94,0.9)'; ctx.lineWidth = Math.max(2, w * 0.02);
    ctx.shadowColor = '#ffe45e'; ctx.shadowBlur = w * 0.08;
    ctx.beginPath(); ctx.ellipse(0, -h * 0.48, w * 0.62, h * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  if (opts.name && w > 46) {
    ctx.save();
    ctx.font = `700 ${Math.min(21, Math.max(11, w * 0.13))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    const tw = ctx.measureText(opts.name).width + 14;
    ctx.fillStyle = 'rgba(18,7,31,0.72)';
    rr(ctx, x - tw / 2, y - h - Math.min(34, w * 0.30), tw, Math.min(27, Math.max(16, w * 0.19)), 7); ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.fillText(opts.name, x, y - h - Math.min(34, w * 0.30) + Math.min(19, Math.max(12, w * 0.145)));
    ctx.restore();
  }
}

// Floating item crate: glowing lantern-box with a question glyph, bobbing + spinning.
export function drawItemBox(ctx, x, y, size, time, phase = 0) {
  const bob = Math.sin(time * 3 + phase) * size * 0.10;
  const squash = 0.72 + 0.28 * Math.abs(Math.cos(time * 2.2 + phase));
  ctx.save(); ctx.translate(x, y + bob);
  ctx.fillStyle = 'rgba(0,229,255,0.25)';
  ctx.beginPath(); ctx.ellipse(0, size * 0.62 - bob, size * 0.55, size * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(squash, 1);
  const g = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
  g.addColorStop(0, '#aef7ff'); g.addColorStop(0.5, '#00c2ff'); g.addColorStop(1, '#7b2ff7');
  ctx.fillStyle = g; ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = size * 0.35;
  rr(ctx, -size / 2, -size / 2, size, size, size * 0.16); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = Math.max(2, size * 0.06);
  rr(ctx, -size / 2, -size / 2, size, size, size * 0.16); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${size * 0.72}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, size * 0.04);
  ctx.restore();
}

export function drawSlick(ctx, x, y, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,60,30,0.75)';
  ctx.beginPath(); ctx.ellipse(x, y, w * 0.5, w * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,180,60,0.8)';
  ctx.beginPath(); ctx.ellipse(x - w * 0.14, y - w * 0.03, w * 0.22, w * 0.07, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Scenery billboards. (x,y) ground point, s = scale unit (roughly road half-width px).
export function drawScenery(ctx, kind, x, y, s, hue, seed = 0.5, time = 0) {
  ctx.save(); ctx.translate(x, y);
  if (kind === 'lantern') {
    const hgt = s * 1.55;
    ctx.strokeStyle = '#241539'; ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -hgt); ctx.stroke();
    const sway = Math.sin(time * 1.6 + seed * 9) * s * 0.04;
    for (let i = 0; i < 3; i++) {
      const ly = -hgt + i * s * 0.30, r = s * (0.17 - i * 0.02);
      ctx.fillStyle = i % 2 ? '#ffe45e' : hue;
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = s * 0.22;
      ctx.beginPath(); ctx.ellipse(sway * (i + 1) * 0.5, ly, r * 0.82, r, 0, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(90,40,0,0.55)'; ctx.lineWidth = Math.max(1, s * 0.016);
      for (const f of [-0.5, 0, 0.5]) {
        ctx.beginPath(); ctx.ellipse(sway * (i + 1) * 0.5, ly, r * 0.82 * Math.abs(f || 0.18), r, 0, 0, Math.PI * 2); ctx.stroke();
      }
    }
  } else if (kind === 'stall') {
    const w = s * 2.3, hgt = s * 1.25;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.55, s * 0.16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2145'; ctx.fillRect(-w / 2, -hgt * 0.72, w, hgt * 0.72);
    ctx.fillStyle = '#5a3566'; ctx.fillRect(-w / 2, -hgt * 0.72, w, hgt * 0.10);
    // Striped awning.
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = i % 2 ? '#fff3d6' : hue;
      ctx.beginPath();
      const ax = -w * 0.58 + (w * 1.16 * i) / 6, aw = (w * 1.16) / 6;
      ctx.moveTo(ax, -hgt * 0.72); ctx.lineTo(ax + aw, -hgt * 0.72);
      ctx.lineTo(ax + aw * 0.82, -hgt); ctx.lineTo(ax + aw * 0.18, -hgt); ctx.closePath(); ctx.fill();
    }
    // Warm interior, hanging bulbs, crates of fruit.
    const glow = ctx.createLinearGradient(0, -hgt * 0.72, 0, 0);
    glow.addColorStop(0, 'rgba(255,190,80,0.95)'); glow.addColorStop(1, 'rgba(255,120,60,0.55)');
    ctx.fillStyle = glow; ctx.fillRect(-w * 0.42, -hgt * 0.62, w * 0.84, hgt * 0.40);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = '#fff7c0'; ctx.shadowColor = '#ffb703'; ctx.shadowBlur = s * 0.12;
      ctx.beginPath(); ctx.arc(-w * 0.36 + i * w * 0.18, -hgt * 0.56 + Math.sin(seed * 20 + i) * s * 0.02, s * 0.045, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
    const fruit = ['#ff9f1c', '#ff4d6d', '#00e5a0', '#ffe45e'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = fruit[(i + Math.floor(seed * 9)) % 4];
      ctx.beginPath(); ctx.arc(-w * 0.36 + i * w * 0.10, -hgt * 0.20, s * 0.075, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#2a1838'; ctx.fillRect(-w * 0.46, -hgt * 0.14, w * 0.92, hgt * 0.14);
  } else if (kind === 'arch') {
    // Lantern arch spanning the road: posts at both edges, string of lights.
    const half = s * 1.28, top = -s * 1.72;
    ctx.strokeStyle = '#241539'; ctx.lineWidth = Math.max(3, s * 0.07);
    ctx.beginPath(); ctx.moveTo(-half, 0); ctx.lineTo(-half, top); ctx.moveTo(half, 0); ctx.lineTo(half, top); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-half, top); ctx.quadraticCurveTo(0, top - s * 0.42, half, top); ctx.stroke();
    const cols = ['#ff4d6d', '#ffe45e', '#00e5ff', '#00e5a0', '#ff7a1a'];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, lx = -half + 2 * half * t;
      const ly = top - Math.sin(t * Math.PI) * s * 0.40 + s * 0.10;
      ctx.fillStyle = cols[i % 5]; ctx.shadowColor = cols[i % 5]; ctx.shadowBlur = s * 0.18;
      ctx.beginPath(); ctx.ellipse(lx, ly, s * 0.085, s * 0.115, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.shadowBlur = 0;
  } else if (kind === 'palm') {
    const hgt = s * 1.9, bend = (seed - 0.5) * s * 0.8;
    ctx.strokeStyle = '#4a2c3a'; ctx.lineWidth = Math.max(3, s * 0.09); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(bend * 0.4, -hgt * 0.6, bend, -hgt); ctx.stroke();
    ctx.strokeStyle = hue; ctx.lineWidth = Math.max(2, s * 0.055);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + seed * 3;
      ctx.beginPath(); ctx.moveTo(bend, -hgt);
      ctx.quadraticCurveTo(bend + Math.cos(a) * s * 0.55, -hgt - s * 0.34 + Math.abs(Math.sin(a)) * s * 0.1,
        bend + Math.cos(a) * s * 0.95, -hgt - s * 0.05 + Math.abs(Math.sin(a)) * s * 0.22);
      ctx.stroke();
    }
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath(); ctx.arc(bend - s * 0.08, -hgt + s * 0.06, s * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bend + s * 0.09, -hgt + s * 0.08, s * 0.08, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'mast' || kind === 'boat') {
    const hgt = s * (kind === 'mast' ? 2.3 : 1.5);
    if (kind === 'boat') {
      ctx.fillStyle = hue;
      ctx.beginPath(); ctx.moveTo(-s * 1.1, -s * 0.18); ctx.lineTo(s * 1.1, -s * 0.18);
      ctx.lineTo(s * 0.72, s * 0.16); ctx.lineTo(-s * 0.72, s * 0.16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-s * 1.1, -s * 0.30, s * 2.2, s * 0.12);
    }
    ctx.strokeStyle = '#2a1a3e'; ctx.lineWidth = Math.max(2, s * 0.05);
    ctx.beginPath(); ctx.moveTo(0, -s * 0.2); ctx.lineTo(0, -hgt); ctx.stroke();
    ctx.fillStyle = 'rgba(255,243,214,0.92)';
    ctx.beginPath(); ctx.moveTo(0, -hgt); ctx.lineTo(s * 0.85, -hgt * 0.42); ctx.lineTo(0, -hgt * 0.42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = hue; ctx.shadowColor = hue; ctx.shadowBlur = s * 0.16;
    ctx.beginPath(); ctx.ellipse(0, -hgt - s * 0.08, s * 0.09, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  } else if (kind === 'house') {
    const w = s * 2.0, hgt = s * (1.3 + seed * 0.7);
    ctx.fillStyle = shade(hue, -95); ctx.fillRect(-w / 2, -hgt, w, hgt);
    ctx.fillStyle = shade(hue, -45);
    ctx.beginPath(); ctx.moveTo(-w * 0.62, -hgt); ctx.lineTo(0, -hgt - s * 0.55); ctx.lineTo(w * 0.62, -hgt); ctx.closePath(); ctx.fill();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      if ((r * 3 + c + Math.floor(seed * 7)) % 3 === 0) continue;
      ctx.fillStyle = 'rgba(255,205,110,0.95)'; ctx.shadowColor = '#ffb703'; ctx.shadowBlur = s * 0.08;
      ctx.fillRect(-w * 0.36 + c * w * 0.28, -hgt * 0.82 + r * hgt * 0.27, w * 0.16, hgt * 0.16);
    }
    ctx.shadowBlur = 0;
  } else if (kind === 'sign') {
    const w = s * 1.15, hgt = s * 1.05;
    ctx.fillStyle = '#241539'; ctx.fillRect(-s * 0.04, -hgt, s * 0.08, hgt);
    ctx.fillStyle = hue; ctx.shadowColor = hue; ctx.shadowBlur = s * 0.20;
    rr(ctx, -w / 2, -hgt - s * 0.62, w, s * 0.62, s * 0.10); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = `900 ${s * 0.34}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(['GP', '★', '»»', '☾'][Math.floor(seed * 4) % 4], 0, -hgt - s * 0.20);
  } else if (kind === 'rail') {
    ctx.fillStyle = 'rgba(155,231,255,0.85)';
    ctx.fillRect(-s * 0.30, -s * 0.42, s * 0.60, s * 0.09);
    ctx.fillRect(-s * 0.26, -s * 0.42, s * 0.07, s * 0.42);
    ctx.fillRect(s * 0.19, -s * 0.42, s * 0.07, s * 0.42);
  }
  ctx.restore();
}
