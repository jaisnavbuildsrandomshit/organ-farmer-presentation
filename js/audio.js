// Procedural sound. No audio files. Everything is quiet on purpose: people talk over it.

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.silent = false; // true while the director replays beats instantly
    this.muted = false;
  }

  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = (this.ctx = new C());
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);

    // One second of white noise, reused by every noisy sound.
    const len = ctx.sampleRate;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    this.startHum();
    this.startBuzz();
  }

  get t() { return this.ctx.currentTime; }
  get ok() { return !!this.ctx && !this.silent; }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : 1, this.t, 0.05);
  }

  // Lab hum: mains 60 Hz plus its harmonic, gently wobbling.
  startHum() {
    const c = this.ctx;
    this.hum = c.createGain();
    this.hum.gain.value = 0.035;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 320;
    for (const [f, g] of [[60, 1], [120, 0.5], [180, 0.15]]) {
      const o = c.createOscillator(); o.frequency.value = f;
      const og = c.createGain(); og.gain.value = g;
      o.connect(og).connect(lp); o.start();
    }
    const lfo = c.createOscillator(); lfo.frequency.value = 0.13;
    const lg = c.createGain(); lg.gain.value = 0.008;
    lfo.connect(lg).connect(this.hum.gain); lfo.start();
    lp.connect(this.hum).connect(this.master);
  }

  setHum(level) { if (this.ctx) this.hum.gain.setTargetAtTime(0.035 * level, this.t, 0.3); }

  // Fluorescent buzz, driven by the flickering panel.
  startBuzz() {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 1.5;
    this.buzz = c.createGain(); this.buzz.gain.value = 0;
    o.connect(bp).connect(this.buzz).connect(this.master); o.start();
  }

  setBuzz(v) { if (this.ctx) this.buzz.gain.setTargetAtTime(v * 0.02, this.t, 0.01); }

  noise(at, dur, { type = 'bandpass', freq = 1000, q = 1, gain = 0.1, attack = 0.005 } = {}) {
    const c = this.ctx;
    const src = c.createBufferSource(); src.buffer = this.noiseBuf;
    const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(at, Math.random() * 0.5); src.stop(at + dur + 0.05);
    return { f, g };
  }

  thump(at, gain) {
    const c = this.ctx;
    const o = c.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(72, at);
    o.frequency.exponentialRampToValueAtTime(36, at + 0.14);
    const g = c.createGain();
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(gain, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.26);
    o.connect(g).connect(this.master);
    o.start(at); o.stop(at + 0.3);
  }

  // Lub-dub.
  heartbeat(vol = 1) {
    if (!this.ok || vol <= 0.001) return;
    const t = this.t;
    this.thump(t, 0.32 * vol);
    this.thump(t + 0.17, 0.22 * vol);
  }

  beep(vol = 1) {
    if (!this.ok) return;
    const c = this.ctx, t = this.t;
    const o = c.createOscillator(); o.frequency.value = 980;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.018 * vol, t + 0.005);
    g.gain.setValueAtTime(0.018 * vol, t + 0.06);
    g.gain.linearRampToValueAtTime(0, t + 0.075);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.1);
  }

  // Digital glitch: chopped noise bursts and a stuttering square tone.
  glitch(dur = 0.6) {
    if (!this.ok) return;
    const c = this.ctx, t0 = this.t;
    for (let x = 0; x < dur; x += 0.04 + Math.random() * 0.04) {
      this.noise(t0 + x, 0.02 + Math.random() * 0.04, { freq: 300 + Math.random() * 5000, q: 2, gain: 0.12 });
    }
    const o = c.createOscillator(); o.type = 'square';
    const g = c.createGain(); g.gain.value = 0;
    for (let x = 0; x < dur; x += 0.05) {
      o.frequency.setValueAtTime(80 + Math.random() * 900, t0 + x);
      g.gain.setValueAtTime(Math.random() < 0.5 ? 0.03 : 0, t0 + x);
    }
    g.gain.setValueAtTime(0, t0 + dur);
    o.connect(g).connect(this.master); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  // Cartoon cow.
  moo() {
    if (!this.ok) return;
    const c = this.ctx, t = this.t, d = 1.3;
    const o = c.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(95, t);
    o.frequency.linearRampToValueAtTime(135, t + 0.35);
    o.frequency.linearRampToValueAtTime(120, t + 0.9);
    o.frequency.linearRampToValueAtTime(85, t + d);
    const vib = c.createOscillator(); vib.frequency.value = 5.5;
    const vg = c.createGain(); vg.gain.value = 3; vib.connect(vg).connect(o.frequency);
    const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 3;
    f1.frequency.setValueAtTime(350, t); f1.frequency.linearRampToValueAtTime(750, t + 0.5); f1.frequency.linearRampToValueAtTime(450, t + d);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.12);
    g.gain.setValueAtTime(0.5, t + d - 0.3); g.gain.linearRampToValueAtTime(0, t + d);
    o.connect(f1).connect(lp).connect(g).connect(this.master);
    o.start(t); vib.start(t); o.stop(t + d + 0.05); vib.stop(t + d + 0.05);
  }

  // Sliding door.
  hiss() {
    if (!this.ok) return;
    const { f } = this.noise(this.t, 0.9, { type: 'highpass', freq: 3500, q: 0.7, gain: 0.16, attack: 0.03 });
    f.frequency.exponentialRampToValueAtTime(900, this.t + 0.8);
  }

  step(vol = 1) {
    if (!this.ok) return;
    this.noise(this.t, 0.07, { type: 'bandpass', freq: 260, q: 1.2, gain: 0.07 * vol, attack: 0.002 });
    this.noise(this.t, 0.03, { type: 'highpass', freq: 3000, q: 0.7, gain: 0.015 * vol, attack: 0.001 });
  }

  slam() {
    if (!this.ok) return;
    this.thump(this.t, 0.6);
    this.noise(this.t, 0.15, { type: 'lowpass', freq: 900, gain: 0.25, attack: 0.002 });
  }

  key() {
    if (!this.ok) return;
    this.noise(this.t, 0.025, { type: 'bandpass', freq: 2500 + Math.random() * 1500, q: 2, gain: 0.03, attack: 0.001 });
  }

  // Two-tone whoop alarm. Driven by state, so it is correct after jumping between beats.
  setAlarm(on) {
    if (!this.ctx) return;
    if (!this.alarm) {
      const c = this.ctx;
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 820;
      const lfo = c.createOscillator(); lfo.type = 'sawtooth'; lfo.frequency.value = 1.6;
      const lg = c.createGain(); lg.gain.value = 320; lfo.connect(lg).connect(o.frequency);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
      const g = c.createGain(); g.gain.value = 0;
      o.connect(lp).connect(g).connect(this.master); o.start(); lfo.start();
      this.alarm = { g, on: false };
    }
    if (this.alarm.on === on) return;
    this.alarm.on = on;
    this.alarm.g.gain.setTargetAtTime(on ? 0.07 : 0, this.t, on ? 0.02 : 0.08);
  }
  whoosh(vol = 1) {
    if (!this.ok) return;
    const { f } = this.noise(this.t, 0.5, { type: 'bandpass', freq: 400, q: 0.8, gain: 0.12 * vol, attack: 0.15 });
    f.frequency.exponentialRampToValueAtTime(3000, this.t + 0.45);
  }

  pop() {
    if (!this.ok) return;
    const c = this.ctx, t = this.t;
    const o = c.createOscillator(); o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.06);
    const g = c.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.15);
  }

  tick(vol = 1) {
    if (!this.ok) return;
    this.noise(this.t, 0.02, { type: 'highpass', freq: 4000, gain: 0.04 * vol, attack: 0.001 });
  }

  chime(freqs = [880, 1320], vol = 1) {
    if (!this.ok) return;
    const c = this.ctx;
    freqs.forEach((f, i) => {
      const t = this.t + i * 0.08;
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.65);
    });
  }

  coin() { this.chime([1568, 2093], 0.7); }
  sparkle() { this.chime([1047, 1319, 1568, 2093, 2637], 0.8); }
  error() { this.chime([311, 233], 1.2); }

  stamp() {
    if (!this.ok) return;
    this.thump(this.t, 0.7);
    this.noise(this.t, 0.2, { type: 'lowpass', freq: 600, gain: 0.3, attack: 0.002 });
  }

  // Wind for the field. Driven by state.
  setWind(level) {
    if (!this.ctx) return;
    if (!this.wind) {
      const c = this.ctx;
      const src = c.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500; f.Q.value = 0.6;
      const lfo = c.createOscillator(); lfo.frequency.value = 0.15;
      const lg = c.createGain(); lg.gain.value = 250; lfo.connect(lg).connect(f.frequency);
      const g = c.createGain(); g.gain.value = 0;
      src.connect(f).connect(g).connect(this.master); src.start(); lfo.start();
      this.wind = { g, level: 0 };
    }
    if (Math.abs(this.wind.level - level) < 0.01) return;
    this.wind.level = level;
    this.wind.g.gain.setTargetAtTime(0.09 * level, this.t, 0.6);
  }
}

