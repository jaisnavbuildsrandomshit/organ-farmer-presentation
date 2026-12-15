import { SPOTS } from '../sets/lab.js';
import { place, walkTo, turnTo, pose, headingTo } from '../lib/acting.js';
import { tweenPose, POSES } from '../lib/humans.js';
import { openWaitlist } from '../windows/waitlist.js';
import { openTimeline } from '../windows/timeline.js';
import { openAccess, openOwnCells, openCost, openBlackMarket } from '../windows/benefits.js';
import { openPipeline } from '../windows/pipeline.js';

// The whole show, one entry per click. Numbers match [CLICK n] in PRESENTER-SCRIPT.md.
// Every animation goes through ctx.tweens so beats can be finished or replayed instantly.


// ---------- helpers ----------

// One continuous camera: a smooth move (no cuts), then an optional slow ambient drift.
function cut(c, lab, pos, target, drift, dur = 1.5) {
  c.camTo(lab.cam, { pos, target }, dur, {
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

function flashTo(c, to, dur, opts = {}) {
  const o = { v: opts.from ?? 0 };
  return c.tweens.add({ ch: 'flash', dur, delay: opts.delay || 0, update(k) { c.overlay.flash(o.v + (to - o.v) * k); }, done: opts.done });
}

const CREDITS = `
  <h1>ORGAN FARMER</h1>
  <p style="letter-spacing:.4em;opacity:.8">JOBS OF THE FUTURE</p>
  <h2>PRESENTED BY</h2>
  <p>Jaisnav Mohapatra<br>Dhruv Jain<br>Dhairya Bohra<br>Ananya Bohara</p>
  <h2>SOURCES</h2>
  <p>Yamaguchi et al., <i>Nature</i> (2017): mouse pancreas grown in rats</p>
  <p>Wang et al., <i>Cell Stem Cell</i> (2023): humanized kidneys in pig embryos</p>
  <p>Mass General Brigham (2025): Tim Andrews pig-kidney transplant</p>
  <p>UT Southwestern, <i>Cell</i> (2025): Jun Wu, MAVS gene and chimeras</p>
  <p>Vacanti mouse (1997) · GAO (2026) · organdonor.gov · OPTN/SRTR</p>
  <p>United Therapeutics / Revivicor, eGenesis trial announcements · NOTA (1984)</p>
  <p>WHO (2007) organ trafficking estimate · USRDS dialysis costs</p>
  <h2>PHOTOS</h2>
  <p>"Vacanti mouse" (1997), via Wikipedia</p>
  <p>Chimeric mouse with pups, Wikimedia Commons</p>
  <p>United Therapeutics facilities, Wikimedia Commons</p>
  <p>other photos: see assets/photos/credits.txt</p>
  <div class="end">THANK YOU</div>
  <div style="height:30vh"></div>`;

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
      // pull back out of the close-up: the farmer is just standing there
      cut(c, lab, [2.3, 1.55, 3.6], [-0.6, 1.0, -1.0], { pos: [2.0, 1.55, 3.1], target: [-0.6, 1.0, -1.0], dur: 14 }, 2.4);
      place(f, SPOTS.farmer, FARMER_YAW);
      tweenPose(c.tweens, f, POSES.farmerIdle, 0.01);
      c.tweens.wait(1.3, () => c.audio.moo());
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
      cut(c, lab, [-1.0, 1.62, 3.0], [-3.25, 1.45, 0.85], null, 1.2);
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
  // 8: over the shoulder, then straight INTO the monitor: the desktop breaks into pixels,
  // the data world is behind the glass, and the camera flies through. No cut.
  {
    id: 'into-computer', set: 'lab',
    enter(c) {
      const lab = c.sets.lab, S = lab.screenPos, W = c.world, data = c.sets.desktop;
      lab.cam.drift = 0;
      W.portalIn.active = true;
      c.camTo(lab.cam, { pos: [S.x + 0.36, S.y + 0.2, S.z + 0.62], target: [S.x, S.y, S.z] }, 2.4, {
        done: () => c.camTo(lab.cam, { pos: [S.x, S.y, S.z + 0.03], target: [S.x, S.y, S.z - 1] }, 1.3, {
          ease: c.ease.in,
          done: () => {
            // through the glass: the same camera, now in the data world
            W.mapRig(lab.cam, data.cam, W.Tin);
            c.useSet('desktop');
            W.portalIn.active = false;
            const f = data.cam.target.clone().sub(data.cam.pos).normalize();
            c.camTo(data.cam, { pos: data.cam.pos.clone().addScaledVector(f, 1.2), target: data.cam.target.clone().addScaledVector(f, 1.2) }, 4, { ease: c.ease.out, ambient: true });
          },
        }),
      });
      c.tweenValue(W.portalIn.uniforms.uMix, 'value', 1, 1.2, { delay: 1.9, ch: 'pixels', ease: c.ease.linear });
      c.tweens.wait(1.9, () => c.audio.glitch(0.5));
      c.tweens.wait(2.4, () => c.audio.whoosh());
    },
  },

  // 9: the waiting list: 100,000 people
  { id: 'waitlist', set: 'desktop', enter(c) { const D = c.sets.desktop; D.apps = D.apps || {}; D.apps.wait = openWaitlist(c); D.apps.wait.pourIn(); } },
  // 10: new names keep arriving, some go dark
  { id: 'waitlist-live', set: 'desktop', enter(c) { c.sets.desktop.apps.wait.goLive(); } },

  // 11–15: the timeline + real photos
  { id: 'tl-1997', set: 'desktop', enter(c) { const D = c.sets.desktop; D.close('waitlist'); D.apps.tl = openTimeline(c); D.apps.tl.go(0); } },
  { id: 'tl-2017', set: 'desktop', enter(c) { c.sets.desktop.apps.tl.go(1); } },
  { id: 'tl-2023', set: 'desktop', enter(c) { c.sets.desktop.apps.tl.go(2); } },
  { id: 'tl-2025', set: 'desktop', enter(c) { c.sets.desktop.apps.tl.go(3); } },
  { id: 'tl-today', set: 'desktop', enter(c) { c.sets.desktop.apps.tl.go(4); } },

  // 16–19: benefits, one window per click
  { id: 'access', set: 'desktop', enter(c) { const D = c.sets.desktop; D.close('timeline'); openAccess(c); } },
  { id: 'own-cells', set: 'desktop', enter(c) { c.sets.desktop.dim(['access'], true); openOwnCells(c); } },
  { id: 'cost', set: 'desktop', enter(c) { c.sets.desktop.dim(['cells'], true); openCost(c); } },
  { id: 'black-market', set: 'desktop', enter(c) { c.sets.desktop.dim(['cost'], true); openBlackMarket(c); } },

  // 20–21: how the business works
  {
    id: 'pipeline', set: 'desktop',
    enter(c) {
      const D = c.sets.desktop;
      for (const id of ['access', 'cells', 'cost', 'black']) D.close(id);
      c.tweens.wait(0.35, () => { D.apps.pipe = openPipeline(c); D.apps.pipe.run(); });
    },
  },
  { id: 'delivery', set: 'desktop', enter(c) { c.sets.desktop.apps.pipe.deliver(); } },

  // 22: a doorway opens in mid-air showing the lab; fly through it and come out of the
  // monitor. The lab is empty. A hologram badge rises.
  {
    id: 'job-badge', set: 'desktop',
    enter(c) {
      const lab = c.sets.lab, A = lab.act3.st, W = c.world, data = c.sets.desktop;
      lab.scientist.visible = false;
      lab.scientist.userData.anim.typing = 0;
      lab.cam.drift = 0;
      data.stopFollow();
      for (const id of ['pipeline']) data.get(id)?.el.classList.add('away');
      W.placeExit(1.25);
      W.portalOut.active = true;
      c.tweenValue(data.state, 'exitScale', 1, 0.6, { ease: c.ease.out });
      c.audio.whoosh(0.6);
      const P = data.exit.position, f = data.cam.target.clone().sub(data.cam.pos).normalize();
      c.camTo(data.cam, { pos: P.clone().addScaledVector(f, -0.03), target: P.clone().addScaledVector(f, 10) }, 1.5, {
        delay: 0.5, ease: c.ease.in,
        done: () => {
          W.mapRig(data.cam, lab.cam, W.Tout);
          const n = lab.cam.target.clone().sub(lab.cam.pos).normalize();
          lab.cam.pos.addScaledVector(n, 0.07);
          c.useSet('lab');
          W.portalOut.active = false;
          data.closeAll();
          c.camTo(lab.cam, { pos: [0, 1.65, 4.3], target: [0, 1.5, 0.2] }, 4.0, { ease: c.ease.out });
          c.tweenValue(lab.state, 'dim', 1, 1.6, { delay: 1.2, ch: 'lab-dim' });
          c.tweenValue(A, 'badge', 1, 1.3, { delay: 2.4, ease: c.ease.out });
          c.tweens.wait(2.5, () => c.audio.sparkle());
        },
      });
    },
  },
  // 23: daily tasks
  {
    id: 'tasks', set: 'lab',
    enter(c) {
      const A = c.sets.lab.act3;
      A.back.material.map = A.backTex.tasks;
      c.tweenValue(A.st, 'flip', 1, 0.8);
      c.audio.whoosh(0.5);
      c.tweenValue(A.st, 'tasks', 1, 1.4, { delay: 0.5 });
    },
  },
  // 24: skills
  {
    id: 'skills', set: 'lab',
    enter(c) {
      const A = c.sets.lab.act3;
      c.tweenValue(A.st, 'tasks', 0, 0.4);
      c.tweens.wait(0.2, () => { A.back.material.map = A.backTex.skills; c.audio.tick(); });
      c.tweenValue(A.st, 'skills', 1, 1.0, { delay: 0.4 });
    },
  },
  // 25: education + closest jobs today
  {
    id: 'education', set: 'lab',
    enter(c) {
      const A = c.sets.lab.act3;
      c.tweenValue(A.st, 'skills', 0, 0.4);
      c.tweens.wait(0.2, () => { A.back.material.map = A.backTex.edu; c.audio.tick(); });
      c.tweenValue(A.st, 'jobs', 1, 1.4, { delay: 0.4 });
    },
  },
  // 26: the big question: DRUG or HUMAN ORGAN? → UNDECIDED
  {
    id: 'big-question', set: 'lab',
    enter(c) {
      const lab = c.sets.lab, A = lab.act3.st;
      c.tweenValue(A, 'jobs', 0, 0.4);
      c.tweenValue(A, 'badge', 0, 0.6, { delay: 0.2 });
      c.camTo(lab.cam, { pos: [0, 1.85, 4.9], target: [0, 1.35, 0.2] }, 1.6);
      c.tweenValue(A, 'ped', 1, 1.3, { delay: 0.5, ease: c.ease.out });
      c.tweenValue(A, 'heart', 1, 0.8, { delay: 1.4, ease: c.ease.out });
      c.tweenValue(A, 'wobble', 1, 1.0, { delay: 1.6 });
      c.tweens.wait(4.2, () => {
        c.tweenValue(A, 'wobble', 0, 0.4);
        c.overlay.stamp(true);
        c.audio.stamp();
        lab.state.shake = 0.8;
        c.tweenValue(lab.state, 'shake', 0, 0.4);
        c.tweenValue(c.post.u.uDesat, 'value', 1, 0.7, { ch: 'desat' });
      });
    },
  },
  // 27: the farmer is back, certified
  {
    id: 'callback', set: 'lab',
    enter(c) {
      const lab = c.sets.lab, A = lab.act3.st, f = lab.farmer, s = lab.scientist;
      c.overlay.stamp(false);
      c.tweenValue(c.post.u.uDesat, 'value', 0, 0.5, { ch: 'desat' });
      c.tweenValue(lab.state, 'dim', 0, 0.25, { ch: 'lab-dim' });
      c.tweenValue(A, 'ped', 0, 0.8);
      c.tweenValue(A, 'heart', 0, 0.4);
      cut(c, lab, [0.6, 1.6, 4.6], [-0.6, 1.15, 0.6], { pos: [0.4, 1.58, 4.2], target: [-0.6, 1.15, 0.6], dur: 10 }, 1.3);
      // scientist standing by his desk
      place(s, [1.5, 1.3], 0);
      tweenPose(c.tweens, s, POSES.idle, 0.01);
      Object.assign(s.userData.anim, { typing: 0, walk: 0 });
      // the farmer walks in wearing a lab coat
      f.userData.props.coat.visible = true;
      Object.assign(f.userData.anim, { kick: 0, mouth: 0, chew: 1, wave: 0 });
      f.position.y = 0;
      place(f, [SPOTS.corridor[0], SPOTS.door[1]], Math.PI / 2);
      tweenPose(c.tweens, f, POSES.farmerIdle, 0.01);
      openDoor(c, lab, true);
      const toCam = Math.atan2(0.6 - (-0.7), 4.6 - 0.7);
      turnTo(c, s, Math.atan2(-0.7 - 1.5, 0.7 - 1.3), 0.6, { delay: 0.8 });
      walkTo(c, f, [-0.7, 0.7], {
        speed: 1.3, delay: 0.4, face: toCam,
        done: () => {
          pose(c, f, 'thumbsUp', 0.35, { delay: 0.35, done: () => c.audio.sparkle() });
          openDoor(c, lab, false, 0.4);
        },
      });
    },
  },
  // 28: facepalm
  {
    id: 'facepalm', set: 'lab',
    enter(c) {
      const lab = c.sets.lab;
      c.camTo(lab.cam, { pos: [0.9, 1.6, 3.6], target: [0.4, 1.3, 0.9] }, 2.2, { ease: c.ease.inOut });
      pose(c, lab.scientist, 'facepalm', 1.5, { delay: 0.3 });
    },
  },
  // 29: crane straight up through the ceiling and the roof: the lab is a building in a
  // field of organ crops at sunset. Same scene, same camera.
  {
    id: 'field', set: 'lab',
    enter(c) {
      const lab = c.sets.lab;
      lab.cam.drift = 0;
      c.audio.whoosh(0.8);
      c.camPath(lab.cam, [[0.5, 2.4, 2.9], [0.2, 4.6, 3.2], [0, 11, 9], [0, 21, 34]], [0, 1, -30], 9, { ease: c.ease.inOut });
    },
  },
  // 30: credits roll over the field
  {
    id: 'credits', set: 'lab',
    enter(c) {
      const lab = c.sets.lab;
      c.overlay.credits(true, CREDITS, 42);
      c.camTo(lab.cam, { pos: [6, 34, 60], target: [0, 0, -40] }, 45, { ambient: true, ease: c.ease.sine });
    },
  },
];
