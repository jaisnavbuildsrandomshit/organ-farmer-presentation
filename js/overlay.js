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
    reset() { this.hideTitle(); this.showStart(); },
  };
}
