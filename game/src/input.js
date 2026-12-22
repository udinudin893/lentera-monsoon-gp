// Keyboard + mouse input. Keys are tracked as held state; one-shot actions
// (item, pause, mute, confirm) are queued for the race loop to consume.
export class Input {
  constructor(canvas, viewW, viewH) {
    this.canvas = canvas; this.viewW = viewW; this.viewH = viewH;
    this.held = new Set(); this.pressed = new Set();
    this.mouseX = viewW / 2; this.mouseY = viewH / 2; this.mouseDown = false;
    this.clicks = [];
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.held.add(k);
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.held.clear());
    const toView = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * viewW, y: ((e.clientY - r.top) / r.height) * viewH };
    };
    canvas.addEventListener('pointermove', (e) => { const p = toView(e); this.mouseX = p.x; this.mouseY = p.y; });
    canvas.addEventListener('pointerdown', (e) => {
      const p = toView(e); this.mouseX = p.x; this.mouseY = p.y;
      this.mouseDown = true; this.clicks.push(p);
    });
    window.addEventListener('pointerup', () => { this.mouseDown = false; });
  }
  get steer() {
    let s = 0;
    if (this.held.has('arrowleft') || this.held.has('a')) s -= 1;
    if (this.held.has('arrowright') || this.held.has('d')) s += 1;
    if (s === 0 && this.mouseDown) s = Math.max(-1, Math.min(1, (this.mouseX - this.viewW / 2) / (this.viewW * 0.28)));
    return s;
  }
  get throttle() { return this.held.has('arrowup') || this.held.has('w') || this.mouseDown; }
  get braking() { return this.held.has('arrowdown') || this.held.has('s'); }
  get drifting() { return this.held.has('shift'); }
  consume(...keys) {
    for (const k of keys) if (this.pressed.has(k)) { this.pressed.delete(k); return true; }
    return false;
  }
  takeClicks() { const c = this.clicks; this.clicks = []; return c; }
  endFrame() { this.pressed.clear(); }
}
