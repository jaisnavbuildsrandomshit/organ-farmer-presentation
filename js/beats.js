import { SPOTS } from './sets/lab.js';
import { place, walkTo, turnTo, pose, headingTo } from './lib/acting.js';
import { tweenPose, POSES } from './lib/humans.js';

// The whole show, one entry per click. Numbers match [CLICK n] in PRESENTER-SCRIPT.md.
// Every animation goes through ctx.tweens so beats can be finished or replayed instantly.


// ---------- helpers ----------

// Hard camera cut, then an optional slow ambient move.
function cut(c, lab, pos, target, drift) {
  c.camTo(lab.cam, { pos, target }, 0, {
    done: () => { if (drift) c.camTo(lab.cam, drift, drift.dur || 12, { ambient: true, ease: c.ease.sine }); },
  });
}

// Short glitch hit to cover a cut.
function glitchHit(c, amount = 0.6, dur = 0.3) {
  c.audio.glitch(dur);
  c.tweenValue(c.post.u.uGlitch, 'value', amount, dur * 0.3, { ch: 'glitch', done: () => c.tweenValue(c.post.u.uGlitch, 'value', 0, dur * 0.7, { ch: 'glitch' }) });
}

function openDoor(c, lab, open, delay = 0) {
  c.tweens.wait(delay, () => {
    c.audio.hiss();
    c.tweenValue(lab.state, 'doorOpen', open ? 1 : 0, 0.75, { ch: 'door' });
  });
}

const FARMER_YAW = Math.atan2(2.3 - SPOTS.farmer[0], 3.6 - SPOTS.farmer[1]); // faces the beat-3 camera
const CHAIR = [SPOTS.desk[0], SPOTS.desk[1] + 0.74];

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
  // 3: wide shot, the farmer is standing in the lab. Moo. Wave.
  {
    id: 'wrong-farmer', set: 'lab',
    enter(c) {
      const lab = c.sets.lab, f = lab.farmer;
      c.overlay.hideTitle();
      lab.state.heartVol = 0.3;
      glitchHit(c, 0.8, 0.35);
      cut(c, lab, [2.3, 1.55, 3.6], [-0.6, 1.0, -1.0], { pos: [2.0, 1.55, 3.1], target: [-0.6, 1.0, -1.0], dur: 14 });
      place(f, SPOTS.farmer, FARMER_YAW);
      tweenPose(c.tweens, f, POSES.farmerIdle, 0.01);
      c.tweens.wait(0.25, () => c.audio.moo());
      pose(c, f, 'farmerWave', 0.35, { delay: 0.9 });
      c.tweenValue(f.userData.anim, 'wave', 1, 0.3, { delay: 1.1, ch: 'wave' });
      c.tweens.wait(3.2, () => {
        c.tweenValue(f.userData.anim, 'wave', 0, 0.2, { ch: 'wave' });
        pose(c, f, 'farmerIdle', 0.45);
      });
    },
  },

  // 4: door hiss, the scientist walks in, stops, stares.
  {
    id: 'not-that-farmer', set: 'lab',
    enter(c) {
      const lab = c.sets.lab, f = lab.farmer, s = lab.scientist;
      cut(c, lab, [1.0, 1.6, 3.0], [-1.9, 1.2, 0.0], { pos: [0.6, 1.58, 2.6], target: [-1.9, 1.25, 0.0], dur: 16 });
      openDoor(c, lab, true);
      place(s, [SPOTS.corridor[0], SPOTS.door[1]], Math.PI / 2);
      tweenPose(c.tweens, s, POSES.idle, 0.01);
      const faceFarmer = Math.atan2(SPOTS.farmer[0] - SPOTS.scientistStop[0], SPOTS.farmer[1] - SPOTS.scientistStop[1]);
      walkTo(c, s, [-3.4, 1.4], {
        speed: 1.25, delay: 0.5,
        done: () => walkTo(c, s, SPOTS.scientistStop, {
          speed: 1.1, face: faceFarmer,
          done: () => pose(c, s, 'stare', 1.4, { delay: 0.4 }),
        }),
      });
      // the farmer turns his head and stops chewing
      c.tweens.wait(1.4, () => {
        tweenPose(c.tweens, f, { ...POSES.farmerIdle, chest: [0, -0.3, 0], neck: [0, -0.3, 0], head: [0, -0.45, 0] }, 0.6);
        c.tweenValue(f.userData.anim, 'chew', 0, 0.5, { delay: 1.2 });
      });
      openDoor(c, lab, false, 3.6);
    },
  },

  // 5: SLAM. Alarm. Everything goes red.
  {
    id: 'security', set: 'lab',
    enter(c) {
      const lab = c.sets.lab, s = lab.scientist, f = lab.farmer;
      const btn = lab.button.userData.btn;
      turnTo(c, s, -Math.PI / 2, 0.3);
      pose(c, s, 'slamWindup', 0.3, { delay: 0.15 });
      pose(c, s, 'slam', 0.12, {
        delay: 0.65,
        done: () => {
          c.audio.slam();
          lab.state.shake = 1;
          c.tweenValue(lab.state, 'shake', 0, 0.45);
          c.tweenValue(btn.position, 'z', 0.015, 0.06, { done: () => c.tweenValue(btn.position, 'z', 0.04, 0.3) });
          c.tweenValue(lab.state, 'alarm', 1, 0.15, { ch: 'alarm' });
          tweenPose(c.tweens, f, { ...POSES.farmerIdle, chest: [-0.05, -0.3, 0], neck: [0, -0.3, 0], head: [-0.1, -0.45, 0] }, 0.2);
          c.tweenValue(f.userData.anim, 'mouth', 0.5, 0.2);
        },
      });
      const faceFarmer = Math.atan2(SPOTS.farmer[0] - SPOTS.scientistStop[0], SPOTS.farmer[1] - SPOTS.scientistStop[1]);
      turnTo(c, s, faceFarmer, 0.5, { delay: 1.6 });
      pose(c, s, 'idle', 0.6, { delay: 1.6 });
    },
  },

  // 6: two guards march in, lift the farmer by the arms and carry him out, legs kicking.
  {
    id: 'carried-out', set: 'lab',
    enter(c) {
      const lab = c.sets.lab, f = lab.farmer, gA = lab.guardA, gB = lab.guardB;
      cut(c, lab, [0.9, 1.65, -2.5], [-2.0, 1.05, 0.7], { pos: [0.7, 1.6, -2.3], target: [-2.4, 1.05, 1.0], dur: 12 });
      openDoor(c, lab, true);
      const F = { x: SPOTS.farmer[0], z: SPOTS.farmer[1] };
      const D1 = [-3.35, 1.6], OUT = [-5.6, 1.6];
      const h1 = headingTo(F, D1);
      const LAT = 0.46;
      const side = (p, h, s) => [p.x + s * LAT * Math.cos(h), p.z - s * LAT * Math.sin(h)];
      const spotA = side(F, h1, 1), spotB = side(F, h1, -1);

      for (const [g, z] of [[gA, 1.35], [gB, 1.85]]) {
        place(g, [SPOTS.corridor[0], z], Math.PI / 2);
        tweenPose(c.tweens, g, POSES.guardStand, 0.01);
        g.userData.anim.walk = 0;
      }
      // the farmer turns round to face the camera, nervous
      turnTo(c, f, h1 + Math.PI, 0.5, { delay: 0.8 });
      tweenPose(c.tweens, f, POSES.farmerIdle, 0.4, { delay: 0.8 });

      walkTo(c, gB, [-3.3, 1.85], { speed: 1.5, delay: 0.55, done: () => walkTo(c, gB, spotB, { speed: 1.5, face: h1 }) });
      walkTo(c, gA, [-3.3, 1.35], {
        speed: 1.5, delay: 0.4,
        done: () => walkTo(c, gA, spotA, {
          speed: 1.5, face: h1,
          done: () => c.tweens.wait(0.45, grab),
        }),
      });

      function grab() {
        tweenPose(c.tweens, gA, POSES.guardGrabL, 0.3);
        tweenPose(c.tweens, gB, POSES.guardGrabR, 0.3);
        c.tweens.wait(0.35, () => {
          c.tweenValue(f.position, 'y', 0.3, 0.3, { ease: c.ease.out });
          tweenPose(c.tweens, f, POSES.lifted, 0.25);
          c.tweenValue(f.userData.anim, 'kick', 1, 0.3);
          c.tweenValue(f.userData.anim, 'mouth', 1, 0.2);
          c.tweens.wait(0.8, () => carry(F, D1, 2.6, () => carry({ x: D1[0], z: D1[1] }, OUT, 1.6, offstage)));
        });
      }

      function carry(from, to, dur, done) {
        const h = headingTo(from, to);
        for (const g of [gA, gB]) g.userData.anim.walkSpeed = 1.15;
        c.tweens.add({
          ch: 'carry', dur, ease: c.ease.linear,
          update(k) {
            const p = { x: from.x + (to[0] - from.x) * k, z: from.z + (to[1] - from.z) * k };
            f.position.x = p.x; f.position.z = p.z;
            f.rotation.y = h + Math.PI;
            const a = side(p, h, 1), b = side(p, h, -1);
            gA.position.set(a[0], 0, a[1]); gB.position.set(b[0], 0, b[1]);
            gA.rotation.y = gB.rotation.y = h;
            gA.userData.anim.walk = gB.userData.anim.walk = k < 1 ? 1 : 0;
          },
          done,
        });
      }

      function offstage() {
        for (const p of [f, gA, gB]) { p.visible = false; p.userData.anim.walk = 0; }
        f.userData.anim.kick = 0;
        openDoor(c, lab, false, 0.2);
      }
    },
  },

  // 7: door shut, alarm off, silence. Glasses. He goes and sits at his computer.
  {
    id: 'silence', set: 'lab',
    enter(c) {
      const lab = c.sets.lab, s = lab.scientist;
      c.tweenValue(lab.state, 'alarm', 0, 0.25, { ch: 'alarm' });
      if (lab.state.doorOpen > 0) openDoor(c, lab, false);
      const toCam = Math.atan2(-1.0 - SPOTS.scientistStop[0], 3.0 - SPOTS.scientistStop[1]);
      cut(c, lab, [-1.0, 1.62, 3.0], [-3.25, 1.45, 0.85]);
      turnTo(c, s, toCam, 0.6, { delay: 1.0 });
      pose(c, s, 'adjustGlasses', 0.45, { delay: 1.7 });
      pose(c, s, 'idle', 0.45, { delay: 2.7 });
      walkTo(c, s, [1.7, 3.15], {
        speed: 1.3, delay: 3.3,
        done: () => walkTo(c, s, CHAIR, {
          speed: 0.9, face: Math.PI,
          done: () => pose(c, s, 'sit', 0.6, {
            delay: 0.35,
            done: () => c.tweenValue(s.userData.anim, 'typing', 1, 0.3),
          }),
        }),
      });
      c.tweens.wait(3.6, () => c.camTo(lab.cam, { pos: [4.1, 1.85, 4.7], target: [2.3, 1.0, 1.8] }, 5.5, { ease: c.ease.inOut }));
    },
  },
];

