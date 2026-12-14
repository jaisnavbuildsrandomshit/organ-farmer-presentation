// Walks through the beat list. One click = one beat.
// Going back resets everything and replays earlier beats instantly (beats are deterministic).

export class Director {
  constructor(ctx, beats) {
    this.ctx = ctx;
    this.beats = beats;
    this.i = -1;
    this.onChange = null;
  }

  next() {
    const { tweens } = this.ctx;
    if (tweens.busy()) { tweens.finishBlocking(); return; } // early click: finish, don't skip
    if (this.i >= this.beats.length - 1) return;
    this.enter(this.i + 1);
  }

  prev() { if (this.i > 0) this.seek(this.i - 1); }

  replay() {
    if (this.i < 0) return;
    const i = this.i;
    this.seek(i - 1);
    this.enter(i);
  }

  enter(i) {
    this.i = i;
    const b = this.beats[i];
    this.ctx.useSet(b.set);
    b.enter(this.ctx);
    this.onChange?.(i);
  }

  // Jump to beat n with everything before it already played.
  seek(n) {
    const c = this.ctx;
    n = Math.max(-1, Math.min(n, this.beats.length - 1));
    c.tweens.kill();
    c.audio.silent = true;
    c.resetAll();
    for (let k = 0; k <= n; k++) {
      c.useSet(this.beats[k].set);
      this.beats[k].enter(c);
      c.tweens.finishAll();
    }
    c.audio.silent = false;
    this.i = n;
    this.onChange?.(n);
  }
}
