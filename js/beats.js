

// The whole show, one entry per click. Numbers match [CLICK n] in PRESENTER-SCRIPT.md.
// Every animation goes through ctx.tweens so beats can be finished or replayed instantly.

export const beats = [
  // 0: start screen click → fade into the lab, slow push toward the shelf
  {
    id: 'lab-open', set: 'lab',
    enter(c) {
      const lab = c.sets.lab;
      c.overlay.hideStart();
      c.tweenValue(c.post.u.uFade, 'value', 1, 3, { ch: 'fade' });
      c.camTo(lab.cam, { pos: [0, 1.42, 0.35], target: [0, 1.18, -3.6] }, 22, { ambient: true, ease: c.ease.sine });
    },
  },

  // 1: glide down to shelf height and track along the middle shelf
  {
    id: 'lab-glide', set: 'lab',
    enter(c) {
      const lab = c.sets.lab;
      lab.state.flickerRate = 2.5;
      c.camTo(lab.cam, { pos: [-1.35, 1.2, -2.2], target: [-1.1, 1.08, -3.75] }, 4, {
        done: () => c.camTo(lab.cam, { pos: [1.0, 1.15, -2.3], target: [1.2, 1.05, -3.75] }, 16, { ambient: true, ease: c.ease.linear }),
      });
    },
  },

  // 2: close-up on CARDIAC-03, heartbeat swells, glitch → title
  {
    id: 'title', set: 'lab',
    enter(c) {
      const lab = c.sets.lab;
      const h = lab.heroPos;
      c.camTo(lab.cam, { pos: [h.x + 0.08, h.y + 0.1, h.z + 0.62], target: [h.x, h.y - 0.02, h.z] }, 3.2, {
        done: () => c.camTo(lab.cam, { pos: [h.x + 0.06, h.y + 0.09, h.z + 0.55], target: [h.x, h.y - 0.02, h.z] }, 25, { ambient: true, ease: c.ease.linear }),
      });
      c.tweenValue(lab.state, 'heartVol', 1, 3.2);
      // glitch hit after a few heartbeats
      c.tweens.wait(5.0, () => {
        c.audio.glitch(0.7);
        c.tweenValue(c.post.u.uGlitch, 'value', 1, 0.15, {
          done: () => {
            c.overlay.showTitle();
            c.tweenValue(c.post.u.uGlitch, 'value', 0, 0.5);
            c.tweenValue(lab.state, 'heartVol', 0.45, 2);
          },
        });
      });
    },
  },
];

