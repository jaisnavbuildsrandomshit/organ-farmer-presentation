import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

// Act 2's "inside the computer" as ONE 3D world. Every app the scientist opens is a zone
// (a place in this world); opening an app flies the camera to its zone. Same API as the
// classic desktop (open / close / miniScene / dim / closeAll), so the beats barely change.
// Text panels stay as a glass HUD over the world.

const ZONES = {
  waitlist: { at: [0, 0, 0] },
  timeline: { at: [95, 2, -50], shift: 0.25 },
  access: { at: [170, 0, -20] },
  cells: { at: [215, 2.6, -45] },
  cost: { at: [260, 0, -20] },
  black: { at: [305, 0, -45] },
  pipeline: { at: [360, 0, -20] },
};

function gridTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#050d12'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(95,246,232,0.38)'; g.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  g.strokeStyle = 'rgba(95,246,232,0.07)'; g.lineWidth = 1;
  for (let i = 32; i < 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(140, 140); t.anisotropy = 8;
  return t;
}

export function createDataWorld(ctx) {
  const root = document.getElementById('desktop');
  const layer = root.querySelector('.windows');
  const wins = new Map();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x06121a);
  scene.fog = new THREE.FogExp2(0x061016, 0.0095);
  scene.environment = ctx.env;
  scene.environmentIntensity = 0.6;
  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.02, 1500);
  const cam = { pos: new THREE.Vector3(), target: new THREE.Vector3(), drift: 0 };

  // glossy floor: a real reflection under a faint glowing grid
  const mirror = new Reflector(new THREE.PlaneGeometry(1400, 1400), { clipBias: 0.003, textureWidth: 1024, textureHeight: 1024, color: 0x3a4a52 });
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(180, -0.06, -30);
  const grid = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ map: gridTex(), emissiveMap: null, transparent: true, opacity: 0.82, roughness: 0.35, metalness: 0.2 }));
  grid.rotation.x = -Math.PI / 2; grid.position.set(180, -0.04, -30);
  scene.add(mirror, grid);
  scene.add(new THREE.HemisphereLight(0x9fe8ff, 0x061016, 0.35));

  // floating dust so flights between zones feel like moving through space
  {
    const n = 6000, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = -60 + Math.random() * 480; p[i * 3 + 1] = Math.random() * 40; p[i * 3 + 2] = -120 + Math.random() * 180; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const dust = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x7ff3ff, size: 0.09, transparent: true, opacity: 0.5, depthWrite: false }));
    scene.add(dust);
  }
  // light pillars marking each zone on the horizon
  for (const z of Object.values(ZONES)) {
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 120, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0x5ff6e8, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.set(z.at[0] - 14, 60, z.at[2] - 26);
    scene.add(beam);
  }

  // ---------- windows → zones ----------
  function miniScene(bg = 0x0b1f2a, { fov = 40, env = 0.6 } = {}) {
    const group = new THREE.Group();
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 400);
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 6, 5);
    group.add(key, key.target, new THREE.HemisphereLight(0xcfefff, 0x203040, 0.6));
    void bg; void env;
    return { scene: group, camera, update: null, group };
  }

  // camera follows the active zone's own camera (blended, so moving between zones is a flight)
  const follow = { mini: null, k: 1, fromP: new THREE.Vector3(), fromT: new THREE.Vector3(), fromFov: 40, fromShift: 0, zone: null };
  const live = { p: new THREE.Vector3(), t: new THREE.Vector3(), fwd: new THREE.Vector3() };
  let shift = 0;

  function flyTo(mini, zone, dur = 2.2) {
    follow.fromP.copy(cam.pos); follow.fromT.copy(cam.target); follow.fromFov = camera.fov; follow.fromShift = shift;
    follow.mini = mini; follow.zone = zone; follow.k = 0;
    ctx.tweens.add({ ch: 'cam', dur, ease: ctx.ease.inOut, update(k) { follow.k = k; } });
  }

  function open({ id, title, mini = null, html = '' }) {
    close(id, true);
    const el = document.createElement('div');
    el.className = 'win';
    el.innerHTML = `
      <div class="win-bar"><span class="win-title">${title}</span></div>
      <div class="win-body"><div class="win-3d"></div><div class="win-html">${html}</div></div>`;
    layer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('open'));
    const w = { id, el, mini, body: el.querySelector('.win-3d'), html: el.querySelector('.win-html'), $: (sel) => el.querySelector(sel) };
    wins.set(id, w);
    if (mini) {
      const zone = ZONES[id] || { at: [0, 0, 0] };
      mini.group.position.set(...zone.at);
      scene.add(mini.group);
      for (const o of wins.values()) if (o !== w) o.el.classList.add('away');
      flyTo(mini, zone, id === 'waitlist' ? 2.6 : 2.2);
    }
    ctx.audio.whoosh(0.6);
    return w;
  }

  function close(id, silent = false) {
    const w = wins.get(id);
    if (!w) return;
    wins.delete(id);
    const drop = () => { w.el.remove(); if (w.mini && follow.mini !== w.mini) scene.remove(w.mini.group); };
    if (silent) { w.el.remove(); if (w.mini) scene.remove(w.mini.group); return; }
    w.el.classList.remove('open'); w.el.classList.add('closing');
    setTimeout(drop, 2500);
  }
  const get = (id) => wins.get(id);
  function closeAll() { for (const id of [...wins.keys()]) close(id, true); }
  function dim(ids, on) { for (const id of ids) wins.get(id)?.el.classList.toggle('away', on); }

  // ---------- exit doorway (a floating screen that shows the lab) ----------
  const exit = new THREE.Group();
  const exitPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  const bezel = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.42), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x5ff6e8).multiplyScalar(2.2), transparent: true, opacity: 0.85 }));
  bezel.position.z = -0.004;
  exit.add(exitPlane, bezel);
  exit.visible = false;
  scene.add(exit);

  const state = { exitScale: 0 };

  function update(dt, t) {
    for (const w of wins.values()) w.mini?.update?.(dt, t, w);
    if (follow.mini) {
      const mc = follow.mini.camera, o = follow.mini.group.position;
      live.p.copy(mc.position).add(o);
      live.fwd.set(0, 0, -1).applyQuaternion(mc.quaternion);
      live.t.copy(live.p).addScaledVector(live.fwd, 10);
      const k = follow.k;
      cam.pos.lerpVectors(follow.fromP, live.p, k);
      // blend the look target along an arc so it never swings through the camera
      const a = follow.fromT.clone().sub(follow.fromP).normalize(), b = live.fwd;
      const d = a.lerp(b, k).normalize();
      cam.target.copy(cam.pos).addScaledVector(d, 10);
      const fov = follow.fromFov + (mc.fov - follow.fromFov) * k;
      if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
      shift = follow.fromShift + ((follow.zone?.shift || 0) - follow.fromShift) * k;
    }
    exit.scale.setScalar(Math.max(0.001, state.exitScale));
    exit.visible = state.exitScale > 0.001;
    bezel.material.opacity = 0.5 + 0.35 * Math.sin(t * 4);
    camera.position.copy(cam.pos);
    camera.lookAt(cam.target);
    const W = window.innerWidth, H = window.innerHeight;
    if (Math.abs(shift) > 1e-4) camera.setViewOffset(W, H, shift * W, 0, W, H);
    else if (camera.view) camera.clearViewOffset();
  }

  function reset() {
    closeAll();
    for (const c of [...scene.children]) if (c.isGroup && c !== exit) scene.remove(c);
    follow.mini = null; follow.zone = null; follow.k = 1; shift = 0;
    state.exitScale = 0;
    camera.fov = 40; camera.updateProjectionMatrix();
    cam.pos.set(0, 10, 34); cam.target.set(0, 0, 0);
  }
  function resize(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
  reset();

  return {
    scene, camera, cam, state, exit, exitPlane, isData: true,
    open, close, get, closeAll, dim, miniScene, update, reset, resize,
    stopFollow() { follow.mini = null; shift = 0; },
    show(on) { root.classList.toggle('hidden', !on); if (on) ctx.audio.setHum(0.15); },
  };
}
