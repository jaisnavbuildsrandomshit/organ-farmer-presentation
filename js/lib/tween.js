// Tiny tween manager. Every animation in a beat is a tween, so the director can
// finish a beat instantly (double-click) or replay beats instantly (going back).
// "ambient" tweens are slow camera glides: a click does not finish them, the next
// tween on the same channel replaces them.

export const ease = {
  linear: (k) => k,
  inOut: (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  out: (k) => 1 - Math.pow(1 - k, 3),
  in: (k) => k * k * k,
  sine: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k),
};

export class Tweens {
  constructor() { this.list = []; }

  add({ dur = 1, delay = 0, ease: e = ease.inOut, update, done, ch, ambient = false }) {
    if (ch) this.list = this.list.filter((t) => t.ch !== ch);
    const t = { dur, delay, ease: e, update, done, ch, ambient, el: 0 };
    this.list.push(t);
    return t;
  }

  // Run fn after a delay.
  wait(sec, fn, opts = {}) { return this.add({ dur: 0, delay: sec, done: fn, ...opts }); }

  tick(dt) {
    for (const t of [...this.list]) {
      if (!this.list.includes(t)) continue;
      t.el += dt;
      const k = t.el - t.delay;
      if (k < 0) continue;
      const p = t.dur > 0 ? Math.min(1, k / t.dur) : 1;
      t.update?.(t.ease(p));
      if (p >= 1) {
        this.list.splice(this.list.indexOf(t), 1);
        t.done?.();
      }
    }
  }

  busy() { return this.list.some((t) => !t.ambient); }

  // Jump every tween (and anything they chain) to its end state.
  finishAll(onlyBlocking = false) {
    for (let guard = 0; guard < 500; guard++) {
      const todo = this.list.filter((t) => !(onlyBlocking && t.ambient));
      if (!todo.length) return;
      this.list = this.list.filter((t) => !todo.includes(t));
      for (const t of todo) { t.update?.(1); t.done?.(); }
    }
  }

  finishBlocking() { this.finishAll(true); }
  kill() { this.list = []; }
}
