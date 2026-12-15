// The HTML layer above the 3D canvas.

export function createOverlay() {
  const $ = (id) => document.getElementById(id);
  const start = $('start'), title = $('title'), counter = $('beat-counter'), black = $('blackout');

  return {
    ready() { $('start-hint').textContent = 'click to begin'; },
    hideStart() { start.classList.add('gone'); },
    showStart() { start.classList.remove('gone'); },
    showTitle() {
      title.classList.remove('hidden');
      // restart CSS animations
      for (const el of title.children) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    },
    hideTitle() { title.classList.add('hidden'); },
    setCounter(text) { counter.textContent = text; },
    toggleCounter() { counter.classList.toggle('hidden'); },
    toggleBlack() { black.classList.toggle('hidden'); },
    stamp(on) {
      const el = $('stamp');
      el.classList.toggle('hidden', !on);
      if (on) { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }
    },
    // Movie-style credits. html = inner markup, dur = seconds to roll.
    credits(on, html = '', dur = 40) {
      const el = $('credits'), roll = el.querySelector('.roll');
      el.classList.toggle('hidden', !on);
      if (!on) return;
      roll.innerHTML = html;
      roll.style.transition = 'none';
      roll.style.transform = 'translateY(0)';
      void roll.offsetWidth;
      roll.style.transition = `transform ${dur}s linear`;
      roll.style.transform = `translateY(calc(-100% - 100vh))`;
    },
    flash(v) { $('flash').style.opacity = v; },
    reset() { this.hideTitle(); this.showStart(); this.stamp(false); this.credits(false); this.flash(0); },
  };
}
