import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as scene1 from './scenes/scene1-lab.js';

const scenes = [scene1];

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.82;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

// ---------- post-processing ----------
const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.3, 0.5, 1.4);
const filmPass = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
    float rand(vec2 c){ return fract(sin(dot(c, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 d = vUv - 0.5;
      float r2 = dot(d, d);
      vec2 off = d * r2 * 0.012;                       // chromatic aberration, stronger at the edges
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      col *= mix(1.0, 0.45, smoothstep(0.12, 0.55, r2)); // vignette
      float n = rand(vUv * 1000.0 + fract(uTime) * 61.7) - 0.5;
      col *= 1.0 + n * 0.09;                            // film grain
      gl_FragColor = vec4(col, 1.0);
    }`,
});
composer.addPass(renderPass);
composer.addPass(bloom);
composer.addPass(filmPass);
composer.addPass(new OutputPass());

// ---------- procedural audio (Web Audio only, starts on first click/key) ----------
const audio = {
  ctx: null, out: null, muted: false, _wait: [],
  start() {
    if (this.ctx) return;
    const c = this.ctx = new AudioContext();
    this.out = c.createGain();
    this.out.gain.value = this.muted ? 0 : 0.8;
    this.out.connect(c.destination);
    this._wait.splice(0).forEach((f) => f(this));
  },
  ready(fn) { this.ctx ? fn(this) : this._wait.push(fn); },
  toggleMute() {
    this.muted = !this.muted;
    if (this.out) this.out.gain.setTargetAtTime(this.muted ? 0 : 0.8, this.ctx.currentTime, 0.05);
  },
  _noise(seconds = 2) {
    const c = this.ctx, b = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  },
  // 60 Hz mains hum with harmonics. Returns { stop }.
  hum(level = 0.05) {
    const c = this.ctx, g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 500; g.gain.value = 0;
    g.gain.setTargetAtTime(level, c.currentTime, 1.5);
    const oscs = [[60, 1], [120, 0.5], [180, 0.25], [240, 0.12]].map(([f, a]) => {
      const o = c.createOscillator(), og = c.createGain();
      o.frequency.value = f; og.gain.value = a; o.connect(og).connect(lp); o.start(); return o;
    });
    lp.connect(g).connect(this.out);
    return { stop: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.2); oscs.forEach((o) => o.stop(c.currentTime + 1)); } };
  },
  // Fluorescent-tube buzz. Returns { set(level), stop }.
  buzz() {
    const c = this.ctx, g = c.createGain(), bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 0.8; g.gain.value = 0;
    const saw = c.createOscillator(); saw.type = 'sawtooth'; saw.frequency.value = 120;
    const sawG = c.createGain(); sawG.gain.value = 0.6;
    const n = c.createBufferSource(); n.buffer = this._noise(); n.loop = true;
    const nG = c.createGain(); nG.gain.value = 0.25;
    saw.connect(sawG).connect(bp); n.connect(nG).connect(bp); bp.connect(g).connect(this.out);
    saw.start(); n.start();
    return {
      set: (v) => g.gain.setTargetAtTime(v, c.currentTime, 0.01),
      stop: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.05); saw.stop(c.currentTime + 0.5); n.stop(c.currentTime + 0.5); },
    };
  },
  // One heartbeat thump (low sine pitch-drop + muffled click).
  thump(strength = 1) {
    const c = this.ctx, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(75, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.14);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9 * strength, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.3);
    const n = c.createBufferSource(); n.buffer = this._noise(0.1);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
    const ng = c.createGain(); ng.gain.setValueAtTime(0.5 * strength, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    n.connect(lp).connect(ng).connect(this.out); n.start(t);
  },
};

// ---------- scene navigation ----------
const overlay = document.getElementById('overlay');
const counter = document.getElementById('counter');
const startHint = document.getElementById('start');
const ctx = { renderer, overlay, audio };
let index = -1, current = null, t0 = 0;

function load(i) {
  if (i < 0 || i >= scenes.length) return;
  if (current) current.dispose();
  overlay.innerHTML = '';
  index = i;
  current = scenes[i].create(ctx);
  renderPass.scene = current.scene;
  renderPass.camera = current.camera;
  onResize();
  renderer.compile(current.scene, current.camera); // compile shaders now so the scene's clock starts smooth
  t0 = -1; // start the scene clock on its first rendered frame
  counter.textContent = `${i + 1} / ${scenes.length}`;
}

function next() { if (current && !current.next()) load(index + 1); }

function begin() {
  if (audio.ctx) return false;
  audio.start();
  startHint.classList.add('hidden');
  return true;
}

addEventListener('click', () => { if (!begin()) next(); });
addEventListener('keydown', (e) => {
  const first = begin();
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); if (!first) next(); }
  else if (e.key === 'ArrowLeft') load(index - 1);
  else if (e.key === 'f' || e.key === 'F') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  else if (e.key === 'm' || e.key === 'M') audio.toggleMute();
  else if (e.key === 'h' || e.key === 'H') counter.classList.toggle('hidden');
});

function onResize() {
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  if (current) { current.camera.aspect = innerWidth / innerHeight; current.camera.updateProjectionMatrix(); }
}
addEventListener('resize', onResize);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  const warmup = t0 < 0; // first frame of a scene finishes GPU warm-up; its clock starts after it
  const t = warmup ? 0 : (performance.now() - t0) / 1000;
  current.update(dt, t);
  filmPass.uniforms.uTime.value = t;
  composer.render(dt);
  if (warmup) t0 = performance.now();
});

load(0);
