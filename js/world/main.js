import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createPost } from '../post.js';
import { AudioEngine } from '../audio.js';
import { Director } from '../director.js';
import { Tweens, ease } from '../lib/tween.js';
import { createOverlay } from '../overlay.js';
import { createLab } from '../sets/lab.js';
import { desktopScreenTexture } from '../lib/textures.js';
import { createOutdoors } from './outdoors.js';
import { createDataWorld } from './dataworld.js';
import { createPortal } from './portal.js';
import { beats } from './beats.js';
import { createCaptions } from './captions.js';
const captions = createCaptions();

// ONE continuous world: the lab (inside a real building in a sunset organ field) and the
// computer's data world, joined by a see-through doorway in the monitor. No cuts.

RectAreaLightUniformsLib.init();

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
// sharp image: never render below the screen's native resolution (retina screens may go down to 1x)
const MAX_PR = Math.min(window.devicePixelRatio, 1.5), MIN_PR = 1;
renderer.setPixelRatio(MAX_PR);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.getElementById('app').appendChild(renderer.domElement);
document.body.classList.add('world-mode');

const audio = new AudioEngine();
const tweens = new Tweens();
const overlay = createOverlay();
const post = createPost(renderer, { samples: 4 }); // smooth edges (MSAA)

const ctx = { renderer, audio, tweens, overlay, post, ease, sets: {}, set: null, lite: true };
audio.muted = true; // no sound in this version (M turns it on)
ctx.env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

ctx.useSet = (name) => {
  const s = ctx.sets[name];
  if (ctx.set === s) return;
  ctx.set?.show?.(false);
  ctx.set = s;
  s.show?.(true);
  post.setScene(s.scene, s.camera);
};

ctx.resetAll = () => {
  for (const s of Object.values(ctx.sets)) s.reset();
  overlay.reset();
  post.reset();
  world.reset();
};

// ---------- camera moves: position on a line (or a curve), view direction by yaw/pitch ----------
const v3 = (a) => (a.isVector3 ? a.clone() : new THREE.Vector3(...a));
const yp = (d) => ({ yaw: Math.atan2(d.x, -d.z), pitch: Math.asin(THREE.MathUtils.clamp(d.y / d.length(), -1, 1)) });
const dirOf = (yaw, pitch) => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
function aimer(rig, T, Pend) {
  const d0 = rig.target.clone().sub(rig.pos), d1 = T.clone().sub(Pend);
  const a = yp(d0), b = yp(d1);
  let dy = b.yaw - a.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  const l0 = d0.length(), l1 = d1.length();
  return (k, P) => { rig.pos.copy(P); rig.target.copy(P).addScaledVector(dirOf(a.yaw + dy * k, a.pitch + (b.pitch - a.pitch) * k), l0 + (l1 - l0) * k); };
}
ctx.camTo = (rig, { pos, target }, dur, opts = {}) => {
  let P0, aim; const P = v3(pos), T = v3(target), tmp = new THREE.Vector3();
  if (rig === ctx.sets.desktop?.cam) ctx.sets.desktop.stopFollow();
  return tweens.add({
    ch: 'cam', dur, delay: opts.delay || 0, ease: opts.ease || ease.inOut, ambient: !!opts.ambient,
    update(k) {
      if (!P0) { P0 = rig.pos.clone(); aim = aimer(rig, T, P); }
      aim(k, tmp.lerpVectors(P0, P, k));
    },
    done: opts.done,
  });
};
// along a smooth curve through points (the first point is wherever the camera is now)
ctx.camPath = (rig, points, target, dur, opts = {}) => {
  let curve, aim; const T = v3(target), tmp = new THREE.Vector3();
  return tweens.add({
    ch: 'cam', dur, delay: opts.delay || 0, ease: opts.ease || ease.inOut,
    update(k) {
      if (!curve) { curve = new THREE.CatmullRomCurve3([rig.pos.clone(), ...points.map(v3)], false, 'centripetal'); aim = aimer(rig, T, v3(points[points.length - 1])); }
      aim(k, curve.getPointAt(k, tmp));
    },
    done: opts.done,
  });
};
ctx.tweenValue = (obj, key, to, dur, opts = {}) => {
  let from;
  return tweens.add({
    dur, delay: opts.delay || 0, ease: opts.ease || ease.inOut, ch: opts.ch, ambient: !!opts.ambient,
    update(k) { if (from === undefined) from = obj[key]; obj[key] = from + (to - from) * k; },
    done: opts.done,
  });
};

// ---------- the sets ----------
const lab = ctx.sets.lab = createLab(ctx);
lab.camera.near = 0.02; lab.camera.far = 900; lab.camera.updateProjectionMatrix();
// everything inside the building goes in one group, hidden once the camera is above the roof
// (lights stay where they are, so hiding it never forces a shader recompile)
const interior = new THREE.Group();
for (const o of [...lab.scene.children]) if (!o.isLight) interior.add(o);
lab.scene.add(interior);
const outdoors = createOutdoors(ctx, lab.scene);
const data = ctx.sets.desktop = createDataWorld(ctx);
ctx.sets.data = data;

// plenum between the lab ceiling and the roof (seen for a moment as the camera rises through)
{
  const m = new THREE.MeshStandardMaterial({ color: 0x2a2f33, roughness: 0.9 });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(8, 9), m); top.rotation.x = -Math.PI / 2; top.position.set(0, 3.215, 0.5);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(10.9, 9.6), m); under.rotation.x = Math.PI / 2; under.position.set(-1.15, 3.73, 0.5);
  lab.scene.add(top, under);
}

// ---------- the doorway in the monitor ----------
const screen = lab.desk.userData.screen;
const portalIn = createPortal(renderer, desktopScreenTexture());
const portalOut = createPortal(renderer, null);
screen.material = portalIn.material;
data.exitPlane.material = portalOut.material;
lab.scene.updateMatrixWorld(true);
const S = screen.matrixWorld.clone();
const D = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 11, 36), new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0)).setPosition(0, 11, 36);
const Tin = D.clone().multiply(S.clone().invert());
const Sflip = S.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI));
const Tout = new THREE.Matrix4();
const world = {
  portalIn, portalOut, S, D, Tin, Sflip, Tout,
  reset() { portalIn.active = false; portalOut.active = false; portalIn.uniforms.uMix.value = 0; setOutside(false, true); },
  // fix the exit doorway right in front of the data camera, facing it
  placeExit(dist = 1.2) {
    data.camera.position.copy(data.cam.pos); data.camera.lookAt(data.cam.target);
    const q = data.camera.quaternion.clone();
    const p = data.cam.pos.clone().add(new THREE.Vector3(0, 0, -dist).applyQuaternion(q));
    data.exit.position.copy(p); data.exit.quaternion.copy(q);
    data.exit.updateMatrixWorld(true);
    const E = new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1));
    Tout.multiplyMatrices(Sflip, E.clone().invert());
    return p;
  },
  // carry a camera rig through a doorway
  mapRig(from, to, T) { to.pos.copy(from.pos).applyMatrix4(T); to.target.copy(from.target).applyMatrix4(T); },
};
ctx.world = world;
data.exit.userData.onScale = null;

// ---------- inside / outside ----------
const labLook = { bg: lab.scene.background, fog: lab.scene.fog, env: lab.scene.environment, envI: lab.scene.environmentIntensity };
const outFog = new THREE.FogExp2(0xc99a7a, 0.0018);
let outside = null;
function setOutside(on, force = false) {
  if (outside === on && !force) return;
  outside = on;
  outdoors.setOutside(on);
  lab.scene.background = on ? outdoors.background : labLook.bg;
  lab.scene.fog = on ? outFog : labLook.fog;
  lab.scene.environment = on ? outdoors.env : labLook.env;
  lab.scene.environmentIntensity = on ? 0.9 : labLook.envI;
  lab.state.outside = on;
  outdoors.state.wind = on ? Math.max(outdoors.state.wind, 0.4) : 0;
  audio.setHum(on ? 0 : 1);
  if (!on) audio.setWind(0);
}
setOutside(false, true);

ctx.useSet('lab');
ctx.resetAll();

const director = new Director(ctx, beats);
director.onChange = (i) => { overlay.setCounter(`${i} / ${beats.length - 1}`); captions.show(i); };
renderer.compile(lab.scene, lab.camera);
renderer.compile(data.scene, data.camera);
overlay.ready();

// ---------- input ----------
let digits = '';
function go(fn) { document.body.classList.add('playing'); fn(); }
window.addEventListener('keydown', (e) => {
  const k = e.key;
  if (/^[0-9]$/.test(k)) { digits += k; return; }
  if (k === 'Enter' && digits) { const n = parseInt(digits, 10); digits = ''; go(() => director.seek(n)); return; }
  digits = '';
  if (k === 'ArrowRight' || k === ' ' || k === 'PageDown' || k === 'Enter') { e.preventDefault(); go(() => director.next()); }
  else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(() => director.prev()); }
  else if (k === 'r' || k === 'R') go(() => director.replay());
  else if (k === 'f' || k === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); }
  else if (k === 'm' || k === 'M') { audio.init(); audio.toggleMute(); }
  else if (k === 't' || k === 'T') captions.toggle();
  else if (k === 'h' || k === 'H') overlay.toggleCounter();
  else if (k === 'b' || k === 'B') overlay.toggleBlack();
});
window.addEventListener('pointerdown', (e) => {
  if (e.button === 0) go(() => director.next());
  else if (e.button === 2) go(() => director.prev());
});
window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('resize', () => {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h); post.setSize(w, h);
  for (const s of Object.values(ctx.sets)) s.resize?.(w, h);
});

// ---------- loop ----------
const clock = new THREE.Clock();
let t = 0;
function step(dt) {
  t += dt;
  tweens.tick(dt);
  ctx.set.update(dt, t);
  if (ctx.set === lab) {
    if (portalIn.active) data.update(dt, t);
    setOutside(lab.camera.position.y > 3.3);
    interior.visible = lab.camera.position.y < 4.2;
    outdoors.update(dt, t, lab.camera);
    const ex = outside ? 0.5 : 0.85;
    renderer.toneMappingExposure += (ex - renderer.toneMappingExposure) * Math.min(1, dt * 3);
  } else {
    if (portalOut.active) lab.update(dt, t);
    renderer.toneMappingExposure += (0.85 - renderer.toneMappingExposure) * Math.min(1, dt * 3);
  }
}
function advance(sec, s = 1 / 30) { for (let k = 0; k < sec; k += s) step(s); }
// adaptive resolution: drop the pixel ratio when frames get slow, raise it when there is headroom
let pr = MAX_PR, acc = 0, frames = 0, nframe = 0, shadowEvery = 2;
renderer.shadowMap.autoUpdate = false; // shadows refresh every other frame (see the loop)
// Basic-laptop mode: when frames are slow, step down one level at a time, cheapest-looking change first.
// It never renders below native resolution, so the picture never gets pixelated.
// Add ?basic to the URL to start in the lightest mode right away.
let level = 0;
const LEVELS = [
  () => { shadowEvery = 4; },                          // 1: shadows refresh less often
  () => { post.bloom.enabled = false; },               // 2: no glow pass
  () => {                                              // 3: no MSAA (edges a little sharper/jaggier)
    for (const rt of [post.composer.renderTarget1, post.composer.renderTarget2]) { rt.samples = 0; rt.dispose(); }
  },
  () => { shadowEvery = 10; outdoors.state.slow = true; }, // 4: minimal shadow + crop updates
];
function stepDown() { if (level < LEVELS.length) LEVELS[level++](); }
if (/[?&]basic\b/.test(location.search)) { pr = MIN_PR; renderer.setPixelRatio(pr); post.composer.setPixelRatio(pr); while (level < LEVELS.length) stepDown(); }
let calm = 0;
function adapt(dt) {
  acc += dt; frames++;
  if (acc < 1.5) return;
  const fps = frames / acc; acc = 0; frames = 0;
  if (calm > 0) { calm--; return; } // ignore the second after a big change
  let np = pr;
  if (fps < 45) {
    if (pr > MIN_PR) np = Math.max(MIN_PR, pr - 0.25);
    else { stepDown(); calm = 1; }
  } else if (fps > 58 && level === 0) np = Math.min(MAX_PR, pr + 0.1);
  if (Math.abs(np - pr) > 0.01) {
    pr = np; calm = 1;
    renderer.setPixelRatio(pr);
    post.composer.setPixelRatio(pr);
    post.setSize(window.innerWidth, window.innerHeight);
  }
}
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  adapt(dt);
  if (nframe++ % shadowEvery === 0) renderer.shadowMap.needsUpdate = true;
  step(Math.min(dt, 0.05));
  if (ctx.set === lab && portalIn.active) portalIn.render(data.scene, lab.camera, Tin, D, t);
  if (ctx.set === data && portalOut.active) portalOut.render(lab.scene, data.camera, Tout, Sflip, t);
  post.render(0, t);
});

window.__show = { director, ctx, advance };
