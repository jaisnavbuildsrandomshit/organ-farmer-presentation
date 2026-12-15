import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { createPost } from './post.js';
import { AudioEngine } from './audio.js';
import { Director } from './director.js';
import { Tweens, ease } from './lib/tween.js';
import { createOverlay } from './overlay.js';
import { createLab } from './sets/lab.js';
import { createDesktop } from './sets/desktop.js';
import { createField } from './sets/field.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { beats } from './beats.js';

RectAreaLightUniformsLib.init();

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('app').appendChild(renderer.domElement);

const audio = new AudioEngine();
const tweens = new Tweens();
const overlay = createOverlay();
const post = createPost(renderer);

const ctx = { renderer, audio, tweens, overlay, post, ease, sets: {}, set: null };
ctx.env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

ctx.useSet = (name) => {
  const s = ctx.sets[name];
  if (ctx.set === s) return;
  ctx.set?.show?.(false);
  ctx.set = s;
  s.show?.(true);
  if (s.scene) post.setScene(s.scene, s.camera);
};

ctx.resetAll = () => {
  for (const s of Object.values(ctx.sets)) s.reset();
  overlay.reset();
  post.reset();
};

// Move a camera rig {pos, target} to a new framing.
const v3 = (a) => (a.isVector3 ? a : new THREE.Vector3(...a));
ctx.camTo = (rig, { pos, target }, dur, opts = {}) => {
  let fp, ft;
  const P = v3(pos), T = v3(target);
  return tweens.add({
    ch: 'cam', dur, delay: opts.delay || 0, ease: opts.ease || ease.inOut, ambient: !!opts.ambient,
    update(k) {
      if (!fp) { fp = rig.pos.clone(); ft = rig.target.clone(); }
      rig.pos.lerpVectors(fp, P, k);
      rig.target.lerpVectors(ft, T, k);
    },
    done: opts.done,
  });
};

// Tween a single number on any object.
ctx.tweenValue = (obj, key, to, dur, opts = {}) => {
  let from;
  return tweens.add({
    dur, delay: opts.delay || 0, ease: opts.ease || ease.inOut, ch: opts.ch, ambient: !!opts.ambient,
    update(k) { if (from === undefined) from = obj[key]; obj[key] = from + (to - from) * k; },
    done: opts.done,
  });
};

ctx.sets.lab = createLab(ctx);
ctx.sets.desktop = createDesktop(ctx);
ctx.sets.field = createField(ctx);
ctx.useSet('lab');
ctx.resetAll();

const director = new Director(ctx, beats);
director.onChange = (i) => overlay.setCounter(`${i} / ${beats.length - 1}`);

// Compile shaders up front so the first beats don't stutter.
renderer.compile(ctx.sets.lab.scene, ctx.sets.lab.camera);
renderer.compile(ctx.sets.field.scene, ctx.sets.field.camera);
overlay.ready();

// ---------- Input ----------
let digits = '';
function go(fn) { audio.init(); document.body.classList.add('playing'); fn(); }

window.addEventListener('keydown', (e) => {
  const k = e.key;
  if (/^[0-9]$/.test(k)) { digits += k; return; }
  if (k === 'Enter' && digits) { const n = parseInt(digits, 10); digits = ''; go(() => director.seek(n)); return; }
  digits = '';
  if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'Enter') { e.preventDefault(); go(() => director.next()); }
  else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(() => director.prev()); }
  else if (k === 'r' || k === 'R') go(() => director.replay());
  else if (k === 'f' || k === 'F') {
    if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen();
  }
  else if (k === 'm' || k === 'M') audio.toggleMute();
  else if (k === 'h' || k === 'H') overlay.toggleCounter();
  else if (k === 'b' || k === 'B') overlay.toggleBlack();
  else if (k === 'Escape') digits = '';
});
window.addEventListener('pointerdown', (e) => {
  if (e.button === 0) go(() => director.next());
  else if (e.button === 2) go(() => director.prev());
});
window.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('resize', () => {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  post.setSize(w, h);
  for (const s of Object.values(ctx.sets)) s.resize?.(w, h);
});

// ---------- Loop ----------
const clock = new THREE.Clock();
let t = 0;
// Fast-forward the show without rendering (used by automated screenshot checks).
function advance(sec, step = 1 / 30) {
  for (let s = 0; s < sec; s += step) { t += step; tweens.tick(step); ctx.set.update(step, t); }
}
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  tweens.tick(dt);
  ctx.set.update(dt, t);
  if (ctx.set.render) ctx.set.render(renderer, t);
  else post.render(dt, t);
});

// For rehearsal/debugging from the console and automated checks.
window.__show = { director, ctx, advance };
