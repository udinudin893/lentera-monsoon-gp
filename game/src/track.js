// Track building: a lantern-lit loop through market lanes, a harbour bridge,
// palm switchbacks and a final stall-row straight. Segments carry curve, height,
// scenery, item boxes and dropped slicks; colours alternate for speed feel.
import { SEG_LEN, ROAD_W } from './config.js';
import { easeInOut, makeRandom } from './random.js';

const LENGTH = { short: 26, medium: 48, long: 78 };
const CURVE = { none: 0, easy: 2, medium: 4, hard: 6 };

export class Track {
  constructor(seed = 1) {
    this.segments = [];
    this.random = makeRandom(seed * 7919 + 13);
    this.buildCourse();
    this.length = this.segments.length * SEG_LEN;
    this.minimap = this.buildMinimap();
  }

  lastY() { return this.segments.length ? this.segments[this.segments.length - 1].p2.world.y : 0; }

  addSegment(curve, y) {
    const n = this.segments.length;
    this.segments.push({
      index: n, curve,
      p1: { world: { x: 0, y: this.lastY(), z: n * SEG_LEN }, camera: {}, screen: {} },
      p2: { world: { x: 0, y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
      sprites: [], boxes: [], slicks: [], fog: 0, clip: 0, looped: false,
      color: Math.floor(n / 3) % 2 ? 'dark' : 'light',
      zone: 'market',
    });
  }

  addRoad(enter, hold, leave, curve, height, zone) {
    const startY = this.lastY(), endY = startY + height * SEG_LEN;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) this.addSegment(easeInOut(0, curve, n / enter), easeInOut(startY, endY, n / total));
    for (let n = 0; n < hold; n++) this.addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
    for (let n = 0; n < leave; n++) this.addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
    for (let i = this.segments.length - total; i < this.segments.length; i++) this.segments[i].zone = zone;
  }

  straight(n, zone) { this.addRoad(n, n, n, 0, 0, zone); }
  hill(n, h, zone) { this.addRoad(n, n, n, 0, h, zone); }
  curveRoad(n, c, h, zone) { this.addRoad(n, n, n, c, h, zone); }
  sCurves(zone) {
    this.addRoad(LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, 6, zone);
    this.addRoad(LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.medium, -8, zone);
    this.addRoad(LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.easy, 4, zone);
    this.addRoad(LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.medium, -2, zone);
  }

  buildCourse() {
    // Start/finish straight under the great lantern arch.
    this.straight(LENGTH.long, 'start');
    this.curveRoad(LENGTH.medium, CURVE.easy, 10, 'market');      // lantern lane sweeper
    this.sCurves('market');                                       // stall-row esses
    this.curveRoad(LENGTH.long, CURVE.medium, 22, 'harbour');     // climb to the bridge
    this.hill(LENGTH.medium, -18, 'harbour');                     // bridge crest & drop
    this.curveRoad(LENGTH.medium, -CURVE.hard, 6, 'palms');       // palm hairpin (drift!)
    this.straight(LENGTH.short, 'palms');
    this.curveRoad(LENGTH.long, -CURVE.easy, -12, 'canal');       // canal-side run
    this.sCurves('canal');
    this.curveRoad(LENGTH.medium, CURVE.hard, 14, 'market');      // spice-corner climb
    this.hill(LENGTH.short, -10, 'market');
    this.curveRoad(LENGTH.long, CURVE.easy, 0, 'start');          // home sweep
    // Close the loop smoothly back to y=0.
    const startY = this.lastY(), n = LENGTH.medium;
    for (let i = 0; i < n; i++) {
      this.addSegment(0, easeInOut(startY, 0, i / n));
      this.segments[this.segments.length - 1].zone = 'start';
    }
    this.decorate();
    // Start/finish paint: chequered line on segment 2, grid slots behind it.
    for (let i = 0; i < 6; i++) this.segments[i].color = i % 2 ? 'gridDark' : 'gridLight';
    this.segments[2].finish = true;
    this.segments[3].finish = true;
  }

  decorate() {
    const rand = this.random, segs = this.segments;
    const stallColors = ['#ff4d6d', '#00c2ff', '#ffe45e', '#00e5a0', '#ff7a1a', '#b388ff'];
    for (let i = 10; i < segs.length; i++) {
      const seg = segs[i], zone = seg.zone;
      // Lantern poles line both edges everywhere — the signature of the course.
      if (i % 4 === 0) {
        seg.sprites.push({ kind: 'lantern', offset: -1.55, hue: stallColors[i % stallColors.length] });
        seg.sprites.push({ kind: 'lantern', offset: 1.55, hue: stallColors[(i + 3) % stallColors.length] });
      }
      if (zone === 'market' || zone === 'start') {
        if (i % 7 === 0) seg.sprites.push({ kind: 'stall', offset: -2.9 - rand() * 1.2, hue: stallColors[Math.floor(rand() * 6)], seed: rand() });
        if (i % 7 === 3) seg.sprites.push({ kind: 'stall', offset: 2.9 + rand() * 1.2, hue: stallColors[Math.floor(rand() * 6)], seed: rand() });
        if (i % 23 === 0) seg.sprites.push({ kind: 'arch', offset: 0, hue: '#ffe45e', seed: rand() });
      } else if (zone === 'harbour') {
        if (i % 5 === 0) seg.sprites.push({ kind: 'mast', offset: -3.4 - rand() * 2, hue: '#00c2ff', seed: rand() });
        if (i % 6 === 2) seg.sprites.push({ kind: 'boat', offset: 3.6 + rand() * 2.4, hue: stallColors[Math.floor(rand() * 6)], seed: rand() });
        if (i % 3 === 0) seg.sprites.push({ kind: 'rail', offset: i % 6 ? -1.35 : 1.35, hue: '#9be7ff' });
      } else if (zone === 'palms') {
        if (i % 4 === 1) seg.sprites.push({ kind: 'palm', offset: -2.4 - rand() * 2, hue: '#00e5a0', seed: rand() });
        if (i % 4 === 3) seg.sprites.push({ kind: 'palm', offset: 2.4 + rand() * 2, hue: '#00c98a', seed: rand() });
      } else if (zone === 'canal') {
        if (i % 6 === 0) seg.sprites.push({ kind: 'house', offset: -3.2 - rand(), hue: stallColors[Math.floor(rand() * 6)], seed: rand() });
        if (i % 6 === 3) seg.sprites.push({ kind: 'house', offset: 3.2 + rand(), hue: stallColors[Math.floor(rand() * 6)], seed: rand() });
      }
      if (i % 31 === 0) seg.sprites.push({ kind: 'sign', offset: i % 62 ? -2.1 : 2.1, hue: stallColors[Math.floor(rand() * 6)], seed: rand() });
    }
    // Item-box rows: five across the road, respawning — comebacks live here.
    for (let i = 90; i < segs.length; i += 150) {
      for (const off of [-0.72, -0.36, 0, 0.36, 0.72]) {
        segs[i].boxes.push({ offset: off, taken: 0, spin: rand() * Math.PI * 2 });
      }
    }
    // A shortcut of boost pads through the palm hairpin's inside.
    const hairpin = Math.floor(segs.length * 0.52);
    for (let i = 0; i < 8; i++) segs[hairpin + i].boostPad = -0.62;
  }

  segmentAt(z) {
    const n = this.segments.length;
    return this.segments[Math.floor(z / SEG_LEN) % n < 0 ? 0 : Math.floor(z / SEG_LEN) % n];
  }

  // Top-down outline for the minimap, integrated from segment curves.
  buildMinimap() {
    const pts = []; let x = 0, y = 0, heading = -Math.PI / 2;
    for (const seg of this.segments) {
      heading += seg.curve * 0.0029;
      x += Math.cos(heading) * 10; y += Math.sin(heading) * 10;
      pts.push({ x, y });
    }
    // Blend the tail back to the head so the loop looks closed.
    const dx = pts[0].x - pts[pts.length - 1].x, dy = pts[0].y - pts[pts.length - 1].y;
    pts.forEach((p, i) => { const t = i / pts.length; p.x += dx * t; p.y += dy * t; });
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    return pts.map(p => ({ x: (p.x - minX) / (maxX - minX || 1), y: (p.y - minY) / (maxY - minY || 1) }));
  }

  minimapPoint(progress) {
    const n = this.minimap.length;
    const idx = ((Math.floor(progress / SEG_LEN) % n) + n) % n;
    return this.minimap[idx];
  }
}
export { ROAD_W };
