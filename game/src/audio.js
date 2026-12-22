// All sound is synthesised with WebAudio: a puttering kart engine, pentatonic
// gamelan-flavoured plucks for music, and one-shot effects. No audio files.
export class SoundEngine {
  constructor() {
    this.ctx = null; this.muted = false; this.musicTimer = 0; this.step = 0;
    this.engineOsc = null; this.engineGain = null;
  }
  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.55;
    this.master.connect(this.ctx.destination);
    // Engine: sawtooth + lowpass, pitch follows speed.
    this.engineOsc = this.ctx.createOscillator(); this.engineOsc.type = 'sawtooth';
    this.engineFilter = this.ctx.createBiquadFilter(); this.engineFilter.type = 'lowpass'; this.engineFilter.frequency.value = 700;
    this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
    this.engineOsc.connect(this.engineFilter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }
  setEngine(speedRatio, racing) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineOsc.frequency.setTargetAtTime(55 + speedRatio * 165, t, 0.06);
    this.engineFilter.frequency.setTargetAtTime(420 + speedRatio * 1500, t, 0.08);
    this.engineGain.gain.setTargetAtTime(this.muted || !racing ? 0 : 0.028 + speedRatio * 0.03, t, 0.09);
  }
  tone(freq, dur = 0.18, type = 'sine', vol = 0.16, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master); osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  noise(dur = 0.35, vol = 0.12, freq = 900) {
    if (!this.ctx || this.muted) return;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
    const gain = this.ctx.createGain(); gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master); src.start();
  }
  beep(final) { this.tone(final ? 880 : 440, final ? 0.5 : 0.22, 'square', 0.10); }
  pickup() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.16, i * 0.07)); }
  boost() { this.noise(0.55, 0.16, 1400); this.tone(300, 0.5, 'sawtooth', 0.07, 0, 980); }
  shield() { this.tone(520, 0.4, 'sine', 0.14, 0, 1040); }
  slick() { this.tone(700, 0.3, 'sine', 0.12, 0, 180); }
  spin() { this.tone(900, 0.7, 'square', 0.08, 0, 140); this.noise(0.4, 0.10, 600); }
  bump() { this.noise(0.16, 0.18, 300); this.tone(120, 0.18, 'sine', 0.18); }
  driftReady() { this.tone(1560, 0.14, 'triangle', 0.12); }
  lap() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.15, i * 0.09)); }
  fanfare() { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.17, i * 0.14)); }
  // Gentle looping pluck melody (pelog-ish pentatonic) + soft gong pulse.
  updateMusic(dt, playing) {
    if (!this.ctx || this.muted || !playing) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.24;
    const scale = [261.6, 311.1, 349.2, 392.0, 466.2, 523.3, 622.3, 698.5];
    const melody = [4, -1, 5, 4, 2, -1, 3, 4, 5, -1, 7, 5, 4, 3, 2, -1, 4, -1, 5, 4, 2, 3, 1, -1, 2, -1, 3, 2, 0, -1, -1, -1];
    const note = melody[this.step % melody.length];
    if (note >= 0) this.tone(scale[note], 0.5, 'triangle', 0.055);
    if (this.step % 16 === 0) this.tone(130.8, 1.6, 'sine', 0.07);
    if (this.step % 4 === 2) this.noise(0.05, 0.018, 5200);
    this.step++;
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
}
