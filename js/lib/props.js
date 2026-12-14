import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { steel, darkSteel, whitePlastic, acrylic, glass, emissive } from './materials.js';
import { labelTexture, beddingTexture, perforatedTexture, ecgScreen } from './textures.js';
import { makeRat } from './animals.js';
import { ORGAN_MAKERS } from './organs.js';
import { rng } from './noise.js';

export function box(w, h, d, mat, { cast = true, receive = true, r = 0 } = {}) {
  const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}

// ---------- Specimen enclosure ----------
export const ENC = { w: 0.5, h: 0.34, d: 0.38 };

const ORGAN_SIZE = { heart: 0.05, kidney: 0.055, lung: 0.05, liver: 0.045, ear: 0.05 };

export function makeEnclosure({ kind, label, seed, hero = false }) {
  const g = new THREE.Group();
  const r = rng(seed);
  const { w, h, d } = ENC;

  // base tray + bedding
  const tray = box(w, 0.03, d, whitePlastic());
  tray.position.y = 0.015;
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, d - 0.02), new THREE.MeshStandardMaterial({
    map: beddingTexture(seed), roughness: 0.95,
  }));
  bed.rotation.x = -Math.PI / 2; bed.position.y = 0.031; bed.receiveShadow = true;

  // acrylic box (no shadows from glass)
  const shell = box(w, h, d, acrylic(), { cast: false, receive: false });
  shell.position.y = h / 2;
  shell.renderOrder = 2;
  // steel lid + frame
  const lid = box(w + 0.01, 0.018, d + 0.01, steel());
  lid.position.y = h + 0.009;
  const frame = new THREE.Group();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const post = box(0.012, h, 0.012, steel());
    post.position.set(sx * (w / 2 - 0.006), h / 2, sz * (d / 2 - 0.006));
    frame.add(post);
  }

  // label plate on the front
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.04), new THREE.MeshStandardMaterial({ map: labelTexture(label), roughness: 0.4, metalness: 0.2 }));
  plate.position.set(-w / 2 + 0.1, 0.05, d / 2 + 0.002);

  // status LED
  const amber = !hero && r() < 0.2;
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.006, 12, 8), emissive(amber ? 0xffa21a : 0x2bff6a, 4));
  led.position.set(w / 2 - 0.03, h + 0.02, d / 2 - 0.01);

  // rat + organ
  const rat = makeRat(seed);
  rat.position.set((r() - 0.5) * 0.12, 0.031, (r() - 0.5) * 0.06);
  rat.rotation.y = (r() - 0.5) * 2.4;
  const organ = ORGAN_MAKERS[kind]({ seed, bpm: hero ? 70 : 62 + r() * 22, phase: r() });
  organ.scale.setScalar(ORGAN_SIZE[kind] * (hero ? 1.25 : 0.9 + r() * 0.2));
  organ.position.copy(rat.userData.back);
  organ.rotation.y = r() * Math.PI * 2;
  rat.add(organ);

  g.add(tray, bed, rat, frame, lid, plate, led, shell);
  g.userData = {
    rat, organ, led, amber, blink: r() * 5,
    update(t, dt) {
      rat.userData.update(t, dt);
      organ.userData.update(t);
      led.material.emissiveIntensity = amber ? 2 + 2 * (Math.sin(t * 6 + this.blink) > 0.6 ? 1 : 0) : 3.5;
    },
  };
  return g;
}

// IV drip bag + line going into an enclosure.
export function makeIV(from, to, seed) {
  const g = new THREE.Group();
  const bag = box(0.06, 0.09, 0.025, new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.15, transmission: 0.6, thickness: 0.01, transparent: true, opacity: 0.6,
  }), { r: 0.012, cast: false });
  bag.position.copy(from);
  const fluid = box(0.05, 0.05, 0.018, new THREE.MeshPhysicalMaterial({ color: 0x8a0d16, roughness: 0.2, clearcoat: 1 }), { r: 0.008, cast: false });
  fluid.position.copy(from).add(new THREE.Vector3(0, -0.015, 0));
  const hook = box(0.004, 0.03, 0.004, steel());
  hook.position.copy(from).add(new THREE.Vector3(0, 0.06, 0));
  const r = rng(seed);
  const mid = from.clone().lerp(to, 0.5).add(new THREE.Vector3((r() - 0.5) * 0.06, 0.03, 0.05));
  const curve = new THREE.CatmullRomCurve3([
    from.clone().add(new THREE.Vector3(0, -0.045, 0)), from.clone().add(new THREE.Vector3(0, -0.08, 0.01)), mid, to,
  ]);
  const line = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.0028, 8, false), new THREE.MeshPhysicalMaterial({
    color: 0x9c1420, roughness: 0.15, clearcoat: 1, transmission: 0.25, thickness: 0.004,
  }));
  g.add(bag, fluid, hook, line);
  return g;
}

// ---------- Shelving unit (3 shelves x 5 enclosures) ----------
export const SHELF = { cols: 5, rows: 3, pitch: 0.6, levels: [0.35, 0.95, 1.55], width: 3.1, depth: 0.46, top: 2.2 };

export function makeShelfFrame() {
  const g = new THREE.Group();
  const S = steel();
  const { width, depth, top, levels } = SHELF;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const up = box(0.04, top, 0.04, S);
    up.position.set(sx * width / 2, top / 2, sz * (depth / 2 - 0.02));
    g.add(up);
  }
  for (const y of [...levels.map((l) => l - 0.015), top - 0.015]) {
    const s = box(width + 0.04, 0.03, depth, S);
    s.position.y = y;
    g.add(s);
    // lip in front
    const lip = box(width + 0.04, 0.05, 0.012, S);
    lip.position.set(0, y - 0.01, depth / 2);
    g.add(lip);
  }
  // perforated back panel
  const back = new THREE.Mesh(new THREE.PlaneGeometry(width, top), new THREE.MeshStandardMaterial({
    map: perforatedTexture(), metalness: 0.7, roughness: 0.45,
  }));
  back.material.map.wrapS = back.material.map.wrapT = THREE.RepeatWrapping;
  back.material.map.repeat.set(12, 9);
  back.position.set(0, top / 2, -depth / 2 + 0.005);
  back.receiveShadow = true;
  g.add(back);
  // little feet
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.03, 16), darkSteel());
    foot.position.set(sx * width / 2, 0.015, sz * (depth / 2 - 0.02));
    g.add(foot);
  }
  return g;
}

// ---------- Room props ----------
export function makeCounter(len, { sink = false } = {}) {
  const g = new THREE.Group();
  const cab = box(len, 0.86, 0.6, whitePlastic());
  cab.position.y = 0.43;
  const top = box(len + 0.02, 0.04, 0.64, steel());
  top.position.y = 0.88;
  g.add(cab, top);
  // drawer lines
  for (let x = -len / 2 + 0.3; x < len / 2; x += 0.6) {
    const handle = box(0.16, 0.012, 0.02, steel());
    handle.position.set(x, 0.75, 0.31);
    g.add(handle);
  }
  if (sink) {
    const basin = box(0.5, 0.02, 0.4, darkSteel());
    basin.position.set(len / 2 - 0.5, 0.895, 0);
    const faucet = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -0.22), new THREE.Vector3(0, 0.3, -0.22), new THREE.Vector3(0, 0.36, -0.12), new THREE.Vector3(0, 0.28, -0.05),
    ]), 20, 0.012, 10), steel());
    faucet.position.set(len / 2 - 0.5, 0.9, 0);
    g.add(basin, faucet);
  }
  return g;
}

export function makeBiosafetyCabinet() {
  const g = new THREE.Group();
  const body = box(1.3, 1.25, 0.8, whitePlastic());
  body.position.y = 1.4;
  const legs = box(1.2, 0.78, 0.7, darkSteel());
  legs.position.y = 0.39;
  const sash = box(1.2, 0.5, 0.01, glass(), { cast: false });
  sash.position.set(0, 1.3, 0.41);
  sash.rotation.x = -0.12;
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.02, 0.02), emissive(0x7fd8ff, 5));
  strip.position.set(0, 1.92, 0.38);
  const opening = box(1.15, 0.45, 0.02, new THREE.MeshStandardMaterial({ color: 0x9fb6c0, roughness: 0.3 }));
  opening.position.set(0, 1.15, 0.37);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.08), emissive(0x29c5b5, 1.5));
  panel.position.set(0.45, 1.88, 0.405);
  g.add(body, legs, opening, sash, strip, panel);
  return g;
}

export function makeFridge(seed = 9) {
  const g = new THREE.Group();
  const r = rng(seed);
  const shell = box(0.75, 1.9, 0.7, steel());
  shell.position.y = 0.95;
  const inside = box(0.66, 1.7, 0.02, new THREE.MeshStandardMaterial({ color: 0xdfeaf0, emissive: 0xbfe6ff, emissiveIntensity: 0.25 }));
  inside.position.set(0, 1.0, 0.34);
  g.add(shell, inside);
  for (let s = 0; s < 5; s++) {
    const y = 0.35 + s * 0.33;
    const sh = box(0.66, 0.01, 0.1, glass(), { cast: false });
    sh.position.set(0, y, 0.38);
    g.add(sh);
    for (let i = 0; i < 6; i++) {
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.1 + r() * 0.06, 12), new THREE.MeshPhysicalMaterial({
        color: [0xc8202a, 0x29c5b5, 0xf2f2f2, 0xffb020][Math.floor(r() * 4)], roughness: 0.2, clearcoat: 1,
      }));
      bottle.position.set(-0.27 + i * 0.105, y + 0.06, 0.38);
      g.add(bottle);
    }
  }
  const door = box(0.74, 1.88, 0.02, glass(), { cast: false });
  door.position.set(0, 0.95, 0.44);
  const handle = box(0.02, 0.5, 0.03, steel());
  handle.position.set(0.32, 1.1, 0.46);
  g.add(door, handle);
  return g;
}

// Wall ECG monitor on an arm. Returns { group, ecg }.
export function makeECGMonitor() {
  const g = new THREE.Group();
  const ecg = ecgScreen();
  const shell = box(0.5, 0.32, 0.05, new THREE.MeshStandardMaterial({ color: 0x2a2f33, roughness: 0.5 }), { r: 0.01 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.27), new THREE.MeshBasicMaterial({ map: ecg.tex, toneMapped: false }));
  screen.position.z = 0.026;
  const arm = box(0.04, 0.04, 0.3, darkSteel());
  arm.position.z = -0.17;
  g.add(shell, screen, arm);
  return { group: g, ecg };
}

// Sliding door with a window, in its frame. Facing +x (mounted on the left wall).
export function makeDoor() {
  const g = new THREE.Group();
  const frame = new THREE.Group();
  const S = steel();
  const left = box(0.1, 2.3, 0.12, S); left.position.set(-0.75, 1.15, 0);
  const right = box(0.1, 2.3, 0.12, S); right.position.set(0.75, 1.15, 0);
  const top = box(1.6, 0.12, 0.12, S); top.position.set(0, 2.3, 0);
  frame.add(left, right, top);
  const panel = new THREE.Group();
  const slab = box(1.4, 2.24, 0.05, new THREE.MeshPhysicalMaterial({ color: 0xdfe5e8, metalness: 0.5, roughness: 0.35 }));
  slab.position.y = 1.12;
  const win = box(0.5, 0.6, 0.055, glass(), { cast: false });
  win.position.set(0, 1.55, 0);
  const stripe = box(1.4, 0.06, 0.056, new THREE.MeshStandardMaterial({ color: 0xc1121f, roughness: 0.4 }));
  stripe.position.y = 1.0;
  panel.add(slab, win, stripe);
  panel.position.z = 0.03;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), new THREE.MeshBasicMaterial({ map: labelTexture('LAB B-07', 'AUTHORIZED ONLY') }));
  sign.position.set(0, 2.5, 0.01);
  g.add(frame, panel, sign);
  g.userData = { panel, setOpen(k) { panel.position.x = -1.45 * k; } };
  return g;
}

// Big red wall button in a yellow/black box.
export function makeAlarmButton() {
  const g = new THREE.Group();
  const plate = box(0.2, 0.2, 0.04, new THREE.MeshStandardMaterial({ color: 0xf2c200, roughness: 0.5 }));
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.05, 32), new THREE.MeshPhysicalMaterial({ color: 0xd4141f, roughness: 0.25, clearcoat: 1, emissive: 0x400000 }));
  btn.rotation.x = Math.PI / 2; btn.position.z = 0.04;
  g.add(plate, btn);
  g.userData = { btn };
  return g;
}

// Ceiling siren (off until the alarm).
export function makeSiren() {
  const g = new THREE.Group();
  const base = box(0.18, 0.04, 0.18, darkSteel());
  const domeMat = new THREE.MeshPhysicalMaterial({ color: 0xaa0a10, roughness: 0.2, transmission: 0.3, emissive: 0xff0010, emissiveIntensity: 0 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.rotation.x = Math.PI; dome.position.y = -0.02;
  g.add(base, dome);
  g.userData = { domeMat };
  return g;
}

// Scientist's desk with a monitor (screen faces +z), keyboard, mug, and a chair.
export function makeDesk(screenTex) {
  const g = new THREE.Group();
  const top = box(1.6, 0.04, 0.75, new THREE.MeshPhysicalMaterial({ color: 0xeef2f4, roughness: 0.3, clearcoat: 0.5 }));
  top.position.y = 0.74;
  g.add(top);
  for (const sx of [-1, 1]) {
    const leg = box(0.04, 0.72, 0.7, steel());
    leg.position.set(sx * 0.76, 0.36, 0);
    g.add(leg);
  }
  const monitor = new THREE.Group();
  const shell = box(0.66, 0.4, 0.03, new THREE.MeshStandardMaterial({ color: 0x1b1f23, roughness: 0.4 }), { r: 0.01 });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.z = 0.016;
  const neck = box(0.05, 0.18, 0.03, darkSteel());
  neck.position.set(0, -0.26, -0.03);
  const foot = box(0.24, 0.015, 0.18, darkSteel());
  foot.position.set(0, -0.35, 0);
  monitor.add(shell, screen, neck, foot);
  monitor.position.set(0, 0.76 + 0.35, -0.18);
  monitor.rotation.x = -0.05;
  g.add(monitor);
  const kb = box(0.44, 0.02, 0.14, new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.6 }), { r: 0.006 });
  kb.position.set(0, 0.77, 0.12);
  const mouse = box(0.06, 0.025, 0.1, new THREE.MeshStandardMaterial({ color: 0x2a2e33, roughness: 0.5 }), { r: 0.012 });
  mouse.position.set(0.34, 0.77, 0.12);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.038, 0.1, 20), new THREE.MeshPhysicalMaterial({ color: 0x29c5b5, roughness: 0.25, clearcoat: 1 }));
  mug.position.set(-0.55, 0.81, 0.05); mug.castShadow = true;
  g.add(kb, mouse, mug);
  // chair (behind the desk, on +z)
  const chair = new THREE.Group();
  const seat = box(0.48, 0.07, 0.46, new THREE.MeshStandardMaterial({ color: 0x23272b, roughness: 0.7 }), { r: 0.02 });
  seat.position.y = 0.46;
  const back = box(0.46, 0.55, 0.06, new THREE.MeshStandardMaterial({ color: 0x23272b, roughness: 0.7 }), { r: 0.02 });
  back.position.set(0, 0.8, 0.24);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 12), steel());
  post.position.y = 0.22;
  const star = box(0.6, 0.03, 0.06, darkSteel());
  star.position.y = 0.04;
  const star2 = star.clone(); star2.rotation.y = Math.PI / 2;
  chair.add(seat, back, post, star, star2);
  chair.position.set(0, 0, 0.72);
  g.add(chair);
  g.userData = { monitor, screen, chair };
  return g;
}
