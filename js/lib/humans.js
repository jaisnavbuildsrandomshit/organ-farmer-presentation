import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { plaidTexture, denimTexture, strawTexture, labelTexture } from './textures.js';

// One rig for every character. Facing +z, standing on y = 0, ~1.8 m tall.
// Joints are Groups. Poses set a "base" rotation per joint; walk/kick/wave cycles add on top every frame.

const JOINTS = ['spine', 'chest', 'neck', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'thL', 'knL', 'ftL', 'thR', 'knR', 'ftR'];

const phys = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, ...o });

function mesh(geo, mat, pos = [0, 0, 0], scale) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  if (scale) m.scale.set(...scale);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
const sphere = (r, mat, pos, scale) => mesh(new THREE.SphereGeometry(r, 32, 24), mat, pos, scale);
const capsule = (r, len, mat, pos, scale) => mesh(new THREE.CapsuleGeometry(r, len, 8, 20), mat, pos, scale);
const rbox = (w, h, d, mat, pos, rad = 0.02) => mesh(new RoundedBoxGeometry(w, h, d, 3, rad), mat, pos);

const SKIN = { farmer: 0xe2a882, scientist: 0xc98f6b, guardA: 0x8d5a3c, guardB: 0xd9a37f };

function outfitMaterials(kind) {
  const skin = phys(SKIN[kind] ?? 0xd8a07c, { roughness: 0.55, sheen: 0.3, sheenColor: new THREE.Color(0xffc0a0) });
  if (kind === 'farmer') {
    return {
      skin,
      shirt: phys(0xffffff, { map: plaidTexture(), roughness: 0.85, sheen: 0.5, sheenColor: new THREE.Color(0xff9090) }),
      pants: phys(0xffffff, { map: denimTexture(), roughness: 0.9 }),
      shoe: phys(0x3b4a2c, { roughness: 0.35, clearcoat: 0.6 }), // green rubber boots
      hands: skin,
    };
  }
  if (kind === 'scientist') {
    return {
      skin,
      shirt: phys(0xf6f8f9, { roughness: 0.7, sheen: 0.3 }),
      pants: phys(0x50565c, { roughness: 0.75 }),
      shoe: phys(0x1a1a1a, { roughness: 0.3, clearcoat: 0.8 }),
      hands: phys(0x3d7be0, { roughness: 0.35, clearcoat: 0.4 }), // blue nitrile gloves
    };
  }
  // guards
  const suit = phys(0x15171b, { roughness: 0.55, sheen: 0.3, sheenColor: new THREE.Color(0x404858) });
  return { skin, shirt: suit, pants: suit, shoe: phys(0x0b0b0b, { roughness: 0.2, clearcoat: 1 }), hands: skin };
}

export function makeHuman(kind = 'farmer', { scale = 1 } = {}) {
  const M = outfitMaterials(kind);
  const isGuard = kind.startsWith('guard');
  const root = new THREE.Group();
  root.name = kind;
  const hips = new THREE.Group();
  hips.position.y = 0.95;
  root.add(hips);
  const J = {};
  const joint = (name, parent, pos) => { const g = new THREE.Group(); g.position.set(...pos); parent.add(g); J[name] = g; return g; };

  // ----- torso -----
  hips.add(sphere(1, M.pants, [0, 0.02, 0], [0.17, 0.12, 0.12]));
  joint('spine', hips, [0, 0.1, 0]);
  J.spine.add(sphere(1, kind === 'farmer' ? M.pants : M.shirt, [0, 0.08, 0], [0.165, 0.17, 0.115]));
  joint('chest', J.spine, [0, 0.2, 0]);
  const chestW = isGuard ? 0.235 : 0.2;
  J.chest.add(sphere(1, M.shirt, [0, 0.1, 0], [chestW, 0.19, 0.13]));
  joint('neck', J.chest, [0, 0.27, 0]);
  J.neck.add(mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.12, 16), M.skin, [0, 0.02, 0]));
  joint('head', J.neck, [0, 0.07, 0]);

  // ----- head + face -----
  const H = J.head;
  H.add(sphere(0.12, M.skin, [0, 0.11, 0], [1, 1.12, 1.05]));
  const white = phys(0xffffff, { roughness: 0.2, clearcoat: 1 });
  const dark = phys(0x1a1410, { roughness: 0.2, clearcoat: 1 });
  const brow = phys(kind === 'scientist' ? 0x2b1d14 : kind === 'farmer' ? 0x7a5a2e : 0x111111, { roughness: 0.9 });
  for (const s of [-1, 1]) {
    H.add(sphere(0.022, white, [0.045 * s, 0.13, 0.1], [1, 1.1, 0.6]));
    H.add(sphere(0.011, dark, [0.045 * s, 0.13, 0.115]));
    const b = rbox(0.05, 0.012, 0.014, brow, [0.046 * s, 0.17, 0.11], 0.005);
    b.rotation.z = -0.12 * s;
    H.add(b);
    H.add(sphere(0.03, M.skin, [0.122 * s, 0.11, 0], [0.4, 1, 0.7])); // ears
  }
  H.add(sphere(0.026, M.skin, [0, 0.1, 0.125], [0.8, 1, 1])); // nose
  const mouth = rbox(0.055, 0.014, 0.012, phys(0x6a1f1f, { roughness: 0.4 }), [0, 0.055, 0.112], 0.006);
  H.add(mouth);

  // ----- arms -----
  const armR = isGuard ? 0.065 : 0.055;
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const sh = joint('sh' + L, J.chest, [(chestW + 0.01) * s, 0.2, 0]);
    sh.add(sphere(armR * 1.15, M.shirt, [0, 0, 0]));
    sh.add(capsule(armR, 0.2, M.shirt, [0, -0.15, 0]));
    const el = joint('el' + L, sh, [0, -0.3, 0]);
    el.add(capsule(armR * 0.85, 0.19, kind === 'farmer' ? M.skin : M.shirt, [0, -0.13, 0]));
    if (kind === 'farmer') el.add(mesh(new THREE.CylinderGeometry(armR * 1.05, armR * 1.05, 0.05, 16), M.shirt, [0, -0.02, 0])); // rolled sleeve
    const ha = joint('ha' + L, el, [0, -0.27, 0]);
    ha.add(sphere(1, M.hands, [0, -0.055, 0.005], [0.045, 0.065, 0.032]));
    ha.add(capsule(0.014, 0.03, M.hands, [0.03 * s, -0.035, 0.03]));
  }

  // ----- legs -----
  for (const [s, L] of [[1, 'L'], [-1, 'R']]) {
    const th = joint('th' + L, hips, [0.095 * s, -0.02, 0]);
    th.add(capsule(isGuard ? 0.085 : 0.078, 0.3, M.pants, [0, -0.22, 0]));
    const kn = joint('kn' + L, th, [0, -0.45, 0]);
    kn.add(capsule(0.062, 0.3, kind === 'farmer' ? M.shoe : M.pants, [0, -0.2, 0]));
    const ft = joint('ft' + L, kn, [0, -0.43, 0]);
    ft.add(rbox(0.11, 0.08, kind === 'farmer' ? 0.28 : 0.26, M.shoe, [0, -0.03, 0.05], 0.035));
  }

  const props = {};

  // ----- outfit extras -----
  if (kind === 'farmer') {
    // overall bib + straps + buttons
    const bib = rbox(0.24, 0.2, 0.04, M.pants, [0, 0.02, 0.115], 0.015);
    J.chest.add(bib);
    for (const s of [-1, 1]) {
      const strap = rbox(0.05, 0.36, 0.02, M.pants, [0.08 * s, 0.14, 0.02], 0.008);
      strap.rotation.x = -0.25;
      J.chest.add(strap);
      J.chest.add(sphere(0.014, phys(0xd4b04a, { metalness: 1, roughness: 0.3 }), [0.085 * s, 0.11, 0.14]));
    }
    const pocket = rbox(0.1, 0.08, 0.01, M.pants, [0, 0.0, 0.14], 0.01);
    J.chest.add(pocket);
    // straw hat
    const straw = phys(0xffffff, { map: strawTexture(), roughness: 0.85 });
    const hat = new THREE.Group();
    hat.add(mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.12, 24), straw, [0, 0.07, 0]));
    hat.add(mesh(new THREE.CylinderGeometry(0.31, 0.32, 0.012, 40), straw, [0, 0.01, 0]));
    hat.add(mesh(new THREE.CylinderGeometry(0.142, 0.142, 0.03, 24), phys(0x7a2a1a), [0, 0.03, 0]));
    hat.position.set(0, 0.22, -0.01);
    hat.rotation.x = -0.08;
    H.add(hat);
    // wheat stalk in the mouth corner
    const wheat = new THREE.Group();
    wheat.add(mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.24, 6), phys(0xe0c271), [0, 0.12, 0]));
    for (let i = 0; i < 8; i++) {
      wheat.add(sphere(0.008, phys(0xd9b24c, { roughness: 0.7 }), [(i % 2 ? 0.006 : -0.006), 0.22 + i * 0.012, 0], [1, 1.8, 1]));
    }
    wheat.position.set(-0.03, 0.055, 0.115);
    wheat.rotation.set(1.25, 0, 0.6);
    H.add(wheat);
    props.wheat = wheat;
    // pitchfork in the right hand
    const wood = phys(0x8a5a2b, { roughness: 0.7 });
    const iron = phys(0x8c9196, { metalness: 1, roughness: 0.35 });
    const fork = new THREE.Group();
    fork.add(mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.55, 12), wood, [0, 0.35, 0]));
    fork.add(rbox(0.2, 0.025, 0.02, iron, [0, 1.12, 0], 0.008));
    for (const x of [-0.09, -0.03, 0.03, 0.09]) {
      fork.add(mesh(new THREE.CylinderGeometry(0.006, 0.003, 0.3, 8), iron, [x, 1.28, 0]));
    }
    fork.position.set(0, -0.06, 0.02);
    J.haR.add(fork);
    props.fork = fork;
    // a fly buzzing around the hat
    const fly = new THREE.Group();
    fly.add(sphere(0.008, phys(0x111111), [0, 0, 0], [1, 0.8, 1.3]));
    for (const s of [-1, 1]) {
      const w = mesh(new THREE.PlaneGeometry(0.012, 0.007), new THREE.MeshBasicMaterial({ color: 0xdde8ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), [0.008 * s, 0.004, 0]);
      fly.add(w);
    }
    root.add(fly);
    props.fly = fly;
    // lab coat for the callback (hidden until then)
    props.coat = addLabCoat(J, hips, true);
    props.coat.visible = false;
  }

  if (kind === 'scientist') {
    addLabCoat(J, hips, false);
    // hair
    const hair = phys(0x2b1d14, { roughness: 0.8 });
    H.add(sphere(0.126, hair, [0, 0.14, -0.012], [1.02, 1.05, 1.06]));
    H.children[H.children.length - 1].geometry = new THREE.SphereGeometry(0.126, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.55);
    // glasses
    const rim = phys(0x111111, { roughness: 0.3 });
    const lens = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transmission: 1, thickness: 0.002, transparent: true, opacity: 0.3 });
    const glasses = new THREE.Group();
    for (const s of [-1, 1]) {
      glasses.add(mesh(new THREE.TorusGeometry(0.028, 0.0045, 8, 24), rim, [0.046 * s, 0, 0]));
      glasses.add(mesh(new THREE.CircleGeometry(0.027, 24), lens, [0.046 * s, 0, -0.001]));
      const arm = rbox(0.004, 0.004, 0.11, rim, [0.075 * s, 0, -0.055], 0.001);
      glasses.add(arm);
    }
    glasses.add(rbox(0.03, 0.005, 0.005, rim, [0, 0.005, 0], 0.002));
    glasses.position.set(0, 0.132, 0.122);
    H.add(glasses);
    props.glasses = glasses;
  }

  if (isGuard) {
    // white shirt V, tie, sunglasses, earpiece
    const shirtV = mesh(new THREE.CircleGeometry(0.07, 3), phys(0xf2f2f2), [0, 0.2, 0.128]);
    shirtV.rotation.z = -Math.PI / 2;
    shirtV.scale.set(1.4, 0.8, 1);
    J.chest.add(shirtV);
    J.chest.add(rbox(0.03, 0.2, 0.01, phys(0x0a0a0a, { roughness: 0.4 }), [0, 0.13, 0.133], 0.005));
    const shades = phys(0x050505, { roughness: 0.05, clearcoat: 1, metalness: 0.5 });
    for (const s of [-1, 1]) H.add(rbox(0.06, 0.035, 0.012, shades, [0.045 * s, 0.135, 0.118], 0.01));
    H.add(rbox(0.04, 0.01, 0.01, shades, [0, 0.145, 0.122], 0.003));
    H.add(mesh(new THREE.TorusGeometry(0.015, 0.003, 6, 16), phys(0xd8d8d8), [-0.125, 0.07, -0.01]));
  }

  // ----- pose system -----
  const base = {};
  for (const n of JOINTS) base[n] = [0, 0, 0];
  const anim = { walk: 0, walkPhase: 0, walkSpeed: 1, march: isGuard, kick: 0, wave: 0, chew: kind === 'farmer' ? 1 : 0, typing: 0, mouth: 0, hipsY: 0.95, lastStep: 0 };

  root.scale.setScalar(scale);
  root.userData = {
    kind, J, base, anim, props, hips, mouth,
    onStep: null,
    update(t, dt) { applyRig(this, t, dt); },
  };
  setPose(root, kind === 'farmer' ? POSES.farmerIdle : POSES.idle);
  root.userData.update(0, 0);
  return root;
}

function addLabCoat(J, hips, overOveralls) {
  const coat = new THREE.Group();
  const white = phys(0xf7f9fa, { roughness: 0.65, sheen: 0.3, sheenColor: new THREE.Color(0xffffff) });
  const parts = [];
  // chest + belly shells slightly bigger than the body
  const c1 = sphere(1, white, [0, 0.1, 0], [0.212, 0.2, 0.142]); J.chest.add(c1); parts.push(c1);
  const c2 = sphere(1, white, [0, 0.08, 0], [0.178, 0.18, 0.128]); J.spine.add(c2); parts.push(c2);
  // flared skirt from the hips
  const skirt = mesh(new THREE.CylinderGeometry(0.19, 0.27, 0.6, 24, 1, true), white, [0, -0.25, 0]);
  skirt.material = white.clone(); skirt.material.side = THREE.DoubleSide;
  hips.add(skirt); parts.push(skirt);
  // sleeves
  for (const L of ['L', 'R']) {
    const s1 = capsule(0.062, 0.2, white, [0, -0.15, 0]); J['sh' + L].add(s1); parts.push(s1);
    const s2 = capsule(0.055, 0.17, white, [0, -0.12, 0]); J['el' + L].add(s2); parts.push(s2);
  }
  // lapels
  for (const s of [-1, 1]) {
    const lap = rbox(0.05, 0.22, 0.012, white, [0.06 * s, 0.12, 0.14], 0.006);
    lap.rotation.z = 0.25 * s;
    J.chest.add(lap); parts.push(lap);
  }
  if (!overOveralls) {
    const badge = mesh(new THREE.PlaneGeometry(0.06, 0.08), new THREE.MeshStandardMaterial({ map: labelTexture('ID 0417', 'LAB B-07') }), [0.11, 0.13, 0.145]);
    J.chest.add(badge); parts.push(badge);
    const pen = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8), phys(0x1b4fbf), [-0.1, 0.16, 0.14]);
    J.chest.add(pen); parts.push(pen);
  } else {
    // "CERTIFIED" badge for the callback
    const badge = mesh(new THREE.PlaneGeometry(0.1, 0.04), new THREE.MeshStandardMaterial({ map: labelTexture('CERTIFIED', 'ORGAN FARMER'), emissive: 0x222222 }), [0.11, 0.15, 0.148]);
    J.chest.add(badge); parts.push(badge);
  }
  // group-like visibility toggle over scattered parts
  return {
    set visible(v) { for (const p of parts) p.visible = v; },
    get visible() { return parts[0].visible; },
  };
}

// ---------- Poses (radians) ----------
// Arms: x < 0 swings forward; shL z > 0 / shR z < 0 lifts sideways. Knees bend with x > 0.
export const POSES = {
  idle: { shL: [0, 0, 0.08], shR: [0, 0, -0.08], elL: [-0.12, 0, 0], elR: [-0.12, 0, 0] },
  farmerIdle: { shL: [0, 0, 0.08], shR: [-0.12, 0, -0.14], elR: [-0.55, 0, 0], haR: [0.55, 0, 0] },
  farmerWave: { shL: [0, 0, 2.5], elL: [0, 0, 0.5], shR: [-0.12, 0, -0.14], elR: [-0.55, 0, 0], haR: [0.55, 0, 0], head: [0, 0, -0.1] },
  stare: { shL: [0, 0, 0.05], shR: [0, 0, -0.05], elL: [-0.1, 0, 0], elR: [-0.1, 0, 0], chest: [0.06, 0, 0], neck: [0.1, 0, 0], head: [0.05, 0, 0.28] },
  slamWindup: { chest: [0, -0.3, 0], shR: [-2.7, 0, -0.2], elR: [-0.4, 0, 0], shL: [0, 0, 0.1], head: [0, -0.2, 0] },
  slam: { chest: [0.1, 0.15, 0], shR: [-1.45, 0, 0.05], elR: [-0.05, 0, 0], haR: [-0.2, 0, 0], shL: [0, 0, 0.1] },
  point: { shL: [0, 0, 0.08], shR: [-1.5, 0, -0.3], elR: [-0.1, 0, 0], head: [0, 0, 0] },
  adjustGlasses: { shR: [-1.05, 0, 0.42], elR: [-2.25, 0, 0], haR: [0.3, 0, 0], shL: [0, 0, 0.08], elL: [-0.12, 0, 0], head: [-0.05, 0, 0] },
  guardStand: { shL: [0.05, 0, 0.1], shR: [0.05, 0, -0.1], elL: [-0.3, 0, 0], elR: [-0.3, 0, 0], chest: [-0.05, 0, 0] },
  guardGrabL: { shR: [-0.25, 0, -1.25], elR: [0, 0, -0.35], shL: [0, 0, 0.12], elL: [-0.2, 0, 0] }, // guard on the farmer's left uses his right arm
  guardGrabR: { shL: [-0.25, 0, 1.25], elL: [0, 0, 0.35], shR: [0, 0, -0.12], elR: [-0.2, 0, 0] },
  lifted: { shL: [-0.2, 0, 1.35], shR: [-0.2, 0, -1.35], elL: [0, 0, 0.3], elR: [-0.4, 0, -0.3], haR: [0.6, 0, 0], head: [0.1, 0, 0] },
  sit: { thL: [-1.55, 0, 0.04], thR: [-1.55, 0, -0.04], knL: [1.55, 0, 0], knR: [1.55, 0, 0], shL: [-0.55, 0, 0.08], shR: [-0.55, 0, -0.08], elL: [-0.95, 0, 0], elR: [-0.95, 0, 0], chest: [0.05, 0, 0], hipsY: 0.5 },
  thumbsUp: { shL: [0, 0, 0.08], shR: [-1.2, 0, -0.3], elR: [-1.4, 0, 0.2], haR: [0, 0, 0], head: [0, 0, 0.15] },
  facepalm: { shR: [-1.0, 0, 0.35], elR: [-2.35, 0, 0], haR: [0.4, 0, 0.2], chest: [0.15, 0, 0], neck: [0.15, 0, 0], head: [0.3, 0, 0], shL: [0, 0, 0.08] },
};

export function setPose(person, pose) {
  const { base, anim } = person.userData;
  for (const n of JOINTS) { const v = pose[n] || [0, 0, 0]; base[n][0] = v[0]; base[n][1] = v[1]; base[n][2] = v[2]; }
  anim.hipsY = pose.hipsY ?? 0.95;
}

// Tween from the current base pose to a new one.
export function tweenPose(tweens, person, pose, dur = 0.4, opts = {}) {
  const { base, anim } = person.userData;
  let from, fromY;
  return tweens.add({
    ch: 'pose-' + person.uuid, dur, delay: opts.delay || 0, ease: opts.ease,
    update(k) {
      if (!from) { from = {}; for (const n of JOINTS) from[n] = [...base[n]]; fromY = anim.hipsY; }
      for (const n of JOINTS) {
        const to = pose[n] || [0, 0, 0];
        for (let i = 0; i < 3; i++) base[n][i] = from[n][i] + (to[i] - from[n][i]) * k;
      }
      anim.hipsY = fromY + ((pose.hipsY ?? 0.95) - fromY) * k;
    },
    done: opts.done,
  });
}

function applyRig(ud, t, dt) {
  const { J, base, anim, props, hips, mouth } = ud;
  const off = {};
  const add = (n, x = 0, y = 0, z = 0) => { const o = off[n] || (off[n] = [0, 0, 0]); o[0] += x; o[1] += y; o[2] += z; };

  // walk / march cycle
  let bob = 0;
  if (anim.walk > 0.001) {
    anim.walkPhase += dt * 7.2 * anim.walkSpeed;
    const p = anim.walkPhase, w = anim.walk;
    const legA = anim.march ? 0.5 : 0.42, armA = anim.march ? 0.55 : 0.35;
    add('thL', -Math.sin(p) * legA * w); add('thR', Math.sin(p) * legA * w);
    add('knL', Math.max(0, Math.sin(p + 1.2)) * 0.7 * w); add('knR', Math.max(0, Math.sin(p + 1.2 + Math.PI)) * 0.7 * w);
    add('shL', Math.sin(p) * armA * w); add('shR', -Math.sin(p) * armA * w);
    if (!anim.march) { add('elL', -0.2 * w); add('elR', -0.2 * w); }
    bob = Math.abs(Math.cos(p)) * 0.025 * w;
    const step = Math.floor(p / Math.PI);
    if (step !== anim.lastStep) { anim.lastStep = step; ud.onStep?.(); }
  }
  // legs kicking while carried
  if (anim.kick > 0.001) {
    const k = anim.kick, p = t * 11;
    add('thL', (-0.35 + 0.55 * Math.sin(p)) * k); add('thR', (-0.35 + 0.55 * Math.sin(p + 2.2)) * k);
    add('knL', (0.6 + 0.5 * Math.sin(p + 1)) * k); add('knR', (0.6 + 0.5 * Math.sin(p + 3.2)) * k);
    add('chest', 0, 0.12 * Math.sin(t * 5) * k, 0);
    add('head', 0, 0.25 * Math.sin(t * 4.3) * k, 0);
  }
  if (anim.wave > 0.001) add('elL', 0, 0, Math.sin(t * 9) * 0.55 * anim.wave);
  if (anim.typing > 0.001) {
    add('elL', Math.sin(t * 23) * 0.05 * anim.typing); add('elR', Math.sin(t * 19 + 1) * 0.05 * anim.typing);
    add('haL', Math.max(0, Math.sin(t * 17)) * 0.15 * anim.typing); add('haR', Math.max(0, Math.sin(t * 21)) * 0.15 * anim.typing);
  }
  // idle sway
  add('chest', Math.sin(t * 1.3) * 0.012, 0, Math.sin(t * 0.9) * 0.01);

  for (const n of JOINTS) {
    const b = base[n], o = off[n];
    J[n].rotation.set(b[0] + (o ? o[0] : 0), b[1] + (o ? o[1] : 0), b[2] + (o ? o[2] : 0));
  }
  hips.position.y = anim.hipsY + bob;

  // mouth: chewing or shouting
  const chew = anim.chew * (0.5 + 0.5 * Math.sin(t * 7));
  mouth.scale.y = 1 + chew * 0.8 + anim.mouth * 5;
  if (props.wheat) props.wheat.rotation.z = 0.6 + 0.12 * Math.sin(t * 7) * anim.chew + 0.4 * Math.sin(t * 13) * anim.kick;
  if (props.fly) props.fly.position.set(Math.cos(t * 5.1) * 0.35, 1.95 + Math.sin(t * 7.3) * 0.08, Math.sin(t * 4.3) * 0.32);
}

// Face a world point (rotation about y). Model faces +z.
export function headingTo(from, to) { return Math.atan2(to.x - from.x, to.z - from.z); }
