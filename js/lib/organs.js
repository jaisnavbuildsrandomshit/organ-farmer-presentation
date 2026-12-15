import * as THREE from 'three';
import { fbm, smoothstep } from './noise.js';
import { wetOrgan } from './materials.js';

// Procedural organs. Each returns a Group with userData.update(t) for its motion.
// Sizes are in "organ units" (~1 = radius); scale the group where it is used.

const V = new THREE.Vector3();

function shape(geo, fn) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    V.fromBufferAttribute(p, i);
    fn(V);
    p.setXYZ(i, V.x, V.y, V.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// shortcut: SphereGeometry has a UV seam, so vertex normals show a faint line there.
// Upgrade: mergeVertices before displacing if it is ever visible in a close-up.
function lumpy(geo, amp, freq, seed) {
  return shape(geo, (v) => {
    const n = fbm(v.x * freq + seed, v.y * freq, v.z * freq - seed);
    v.multiplyScalar(1 + amp * n);
  });
}

// Lub-dub pulse for phase 0..1 (0 = first beat).
export function lubdub(ph) {
  const g = (c, w) => Math.exp(-(((ph - c) / w) ** 2));
  return g(0.04, 0.045) + 0.7 * g(0.24, 0.05);
}

function tube(points, radius, mat, seg = 24) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, seg, radius, 12, false), mat);
  m.castShadow = true;
  return m;
}

// Raw tissue ring + glossy blood where the organ meets the animal.
function tissueBase(radius, seed) {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    lumpy(new THREE.TorusGeometry(radius, radius * 0.28, 16, 48), 0.18, 2.5, seed),
    wetOrgan('#8e1a1d', 'rgba(60,0,10,0.9)', seed + 40, { rough: 0.3, bump: 3 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.scale.z = 0.55;
  const seep = new THREE.Mesh(
    lumpy(new THREE.TorusGeometry(radius * 1.25, radius * 0.22, 12, 48), 0.25, 3, seed + 3),
    new THREE.MeshPhysicalMaterial({ color: 0x3f0306, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03 }),
  );
  seep.rotation.x = Math.PI / 2;
  seep.scale.z = 0.25;
  seep.position.y = -radius * 0.12;
  g.add(ring, seep);
  return g;
}

export function makeHeart({ seed = 1, bpm = 70, phase = 0, seg = 96 } = {}) {
  const g = new THREE.Group();
  const geo = shape(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)), (v) => {
    const { x, y, z } = v;
    let r = 1 + 0.05 * fbm(x * 2.5 + seed, y * 2.5, z * 2.5);
    r += 0.16 * Math.exp(-((x - 0.42) ** 2 + (y - 0.72) ** 2 + z * z) * 5); // right atrium
    r += 0.13 * Math.exp(-((x + 0.38) ** 2 + (y - 0.68) ** 2 + (z + 0.15) ** 2) * 5); // left atrium
    r -= 0.06 * Math.exp(-((x - 0.1 + y * 0.3) ** 2) * 40) * smoothstep(-0.9, 0.4, y) * (z > 0 ? 1 : 0); // groove
    v.multiplyScalar(r);
    const k = 0.32 + 0.68 * smoothstep(-1.15, 0.45, v.y); // taper to apex
    v.x *= k; v.z *= k * 0.86;
    v.x -= 0.22 * (1 - smoothstep(-1, 0.2, v.y)); // apex leans
    v.y *= 1.12;
  });
  const muscle = wetOrgan('#6e0c14', 'rgba(30,0,40,0.95)', seed, { rough: 0.42, bump: 4 });
  const body = new THREE.Mesh(geo, muscle);
  body.rotation.z = 0.32;
  body.castShadow = true;
  g.add(body);

  // fat + vessels on top
  const vessel = wetOrgan('#9b3036', 'rgba(70,0,20,0.6)', seed + 9, { rough: 0.3 });
  const vein = wetOrgan('#4a1530', 'rgba(20,0,30,0.7)', seed + 17, { rough: 0.3 });
  const vessels = new THREE.Group();
  vessels.add(tube([[0.05, 0.75, 0.05], [0.12, 1.25, 0.05], [-0.15, 1.55, 0.0], [-0.55, 1.45, -0.1], [-0.75, 1.1, -0.2]], 0.2, vessel));
  vessels.add(tube([[0.35, 0.7, 0.25], [0.45, 1.15, 0.35], [0.7, 1.35, 0.2]], 0.15, vessel));
  vessels.add(tube([[-0.45, 0.65, -0.25], [-0.6, 1.0, -0.45], [-0.62, 1.35, -0.5]], 0.13, vein));
  vessels.add(tube([[0.55, 0.55, -0.1], [0.85, 0.75, -0.2], [1.05, 0.95, -0.15]], 0.11, vein));
  // coronary arteries on the surface
  vessels.add(tube([[0.15, 0.6, 0.62], [0.05, 0.1, 0.78], [-0.15, -0.5, 0.55], [-0.35, -0.95, 0.2]], 0.035, vein, 32));
  vessels.add(tube([[0.45, 0.45, 0.55], [0.62, -0.05, 0.45], [0.45, -0.55, 0.3]], 0.03, vein, 24));
  vessels.rotation.z = 0.32;
  g.add(vessels);

  const base = tissueBase(0.55, seed);
  base.position.y = -1.05;
  g.add(base);

  const period = 60 / bpm;
  g.userData = {
    kind: 'heart',
    period,
    phaseAt: (t) => (((t + phase * period) / period) % 1),
    update(t) {
      const p = lubdub(g.userData.phaseAt(t));
      const s = 1 + 0.085 * p;
      body.scale.set(s, 1 + 0.06 * p, s);
      vessels.scale.setScalar(1 + 0.03 * p);
    },
  };
  return g;
}

export function makeKidney({ seed = 2, seg = 72 } = {}) {
  const g = new THREE.Group();
  const geo = shape(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)), (v) => {
    v.multiplyScalar(1 + 0.03 * fbm(v.x * 3 + seed, v.y * 3, v.z * 3));
    v.x *= 0.62; v.z *= 0.4;
    if (v.x > 0) v.x *= 1 - 0.6 * Math.exp(-v.y * v.y * 5); // the bean dent (hilum)
    v.x -= 0.12 * v.y * v.y;
  });
  const mat = wetOrgan('#5d1518', 'rgba(30,0,20,0.8)', seed, { rough: 0.3 });
  const body = new THREE.Mesh(geo, mat);
  body.castShadow = true;
  g.add(body);
  const ureter = tube([[0.15, 0, 0], [0.45, -0.1, 0.05], [0.7, -0.5, 0.1], [0.75, -0.9, 0.05]], 0.07, wetOrgan('#b8858a', 'rgba(120,40,50,0.5)', seed + 3));
  const artery = tube([[0.15, 0.1, 0.05], [0.5, 0.25, 0.1], [0.8, 0.3, 0.0]], 0.06, wetOrgan('#9b3036', 'rgba(70,0,20,0.6)', seed + 5));
  g.add(ureter, artery);
  const inner = new THREE.Group();
  inner.add(body, ureter, artery);
  inner.rotation.z = Math.PI / 2;
  inner.position.y = 0.15;
  g.add(inner);
  const base = tissueBase(0.5, seed);
  base.position.y = -0.38;
  g.add(base);
  g.userData = { kind: 'kidney', update(t) { const s = 1 + 0.025 * Math.sin(t * 2.4 + seed); inner.scale.set(s, s, s); } };
  return g;
}

export function makeLung({ seed = 3, seg = 72 } = {}) {
  const g = new THREE.Group();
  const geo = shape(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)), (v) => {
    let r = 1 + 0.035 * fbm(v.x * 9 + seed, v.y * 9, v.z * 9) + 0.05 * fbm(v.x * 2, v.y * 2 + seed, v.z * 2);
    r -= 0.12 * Math.exp(-((v.y - 0.05 + 0.5 * v.x) ** 2) * 45); // fissure between lobes
    v.multiplyScalar(r);
    v.x *= 0.62; v.z *= 0.45;
    v.x *= 0.75 + 0.25 * smoothstep(1, -0.6, v.y); // narrower at the top
  });
  const mat = wetOrgan('#cf8487', 'rgba(130,40,70,0.45)', seed, { rough: 0.5, bump: 3.5, sheen: 0.5 });
  const body = new THREE.Mesh(geo, mat);
  body.castShadow = true;
  body.position.y = 0.95;
  g.add(body);
  const base = tissueBase(0.45, seed);
  base.position.y = 0.0;
  g.add(base);
  g.userData = { kind: 'lung', update(t) { const s = Math.sin(t * 1.6 + seed) * 0.5 + 0.5; body.scale.set(1 + 0.06 * s, 1 + 0.04 * s, 1 + 0.07 * s); } };
  return g;
}

export function makeLiver({ seed = 4 } = {}) {
  const g = new THREE.Group();
  const geo = shape(new THREE.SphereGeometry(1, 72, 54), (v) => {
    v.multiplyScalar(1 + 0.03 * fbm(v.x * 3 + seed, v.y * 3, v.z * 3));
    v.x *= 1.25; v.z *= 0.8;
    v.y *= 0.55 * (0.4 + 0.6 * smoothstep(1.3, -1.2, v.x)); // wedge: thick on one end
    if (v.y < 0) v.y *= 0.5;
  });
  const mat = wetOrgan('#5a1812', 'rgba(25,0,10,0.6)', seed, { rough: 0.22, bump: 1.4 });
  const body = new THREE.Mesh(geo, mat);
  body.castShadow = true;
  body.position.y = 0.3;
  g.add(body);
  const base = tissueBase(0.5, seed);
  g.add(base);
  g.userData = { kind: 'liver', update(t) { body.scale.y = 1 + 0.02 * Math.sin(t * 1.1 + seed); } };
  return g;
}

// Human ear standing up, like the 1997 "ear mouse".
export function makeEar({ seed = 5 } = {}) {
  const g = new THREE.Group();
  const flesh = new THREE.MeshPhysicalMaterial({
    color: 0xe7ae98, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.25,
    sheen: 0.6, sheenColor: new THREE.Color(0xffc8b8),
  });
  const rim = (t) => { // outline of the ear (helix), t in 0..1
    const a = Math.PI * (0.55 + 1.65 * t);
    const rx = 0.62, ry = 1.0;
    const pinch = 1 - 0.28 * smoothstep(0.75, 1, t); // narrows to the lobe
    return new THREE.Vector3(Math.cos(a) * rx * pinch, Math.sin(a) * ry + 0.15, 0);
  };
  const outline = [];
  for (let i = 0; i <= 40; i++) outline.push(rim(i / 40));
  // flat-ish ear plate
  const shapeObj = new THREE.Shape(outline.map((p) => new THREE.Vector2(p.x, p.y)));
  const plate = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shapeObj, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 4, curveSegments: 24 }),
    flesh,
  );
  plate.position.z = -0.05;
  // rolled helix rim
  const helix = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline), 80, 0.11, 12, false), flesh);
  helix.position.z = 0.06;
  // concha (the bowl) and antihelix ridge
  const concha = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xb9705f, roughness: 0.55 }));
  concha.scale.set(1, 1.2, 0.25); concha.position.set(0.05, -0.05, 0.08);
  const ridge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.25, 0.75, 0.08), new THREE.Vector3(-0.15, 0.55, 0.1), new THREE.Vector3(-0.3, 0.1, 0.1), new THREE.Vector3(-0.15, -0.4, 0.1),
  ]), 30, 0.07, 10, false), flesh);
  const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), flesh);
  lobe.scale.set(1, 1.1, 0.6); lobe.position.set(0.12, -0.85, 0.02);
  const ear = new THREE.Group();
  ear.add(plate, helix, concha, ridge, lobe);
  for (const m of ear.children) m.castShadow = true;
  ear.position.y = 1.0;
  ear.rotation.y = -0.5;
  g.add(ear);
  const base = tissueBase(0.4, seed);
  base.position.y = -0.05;
  g.add(base);
  g.userData = { kind: 'ear', update(t) { ear.rotation.z = 0.03 * Math.sin(t * 0.9 + seed); } };
  return g;
}

export const ORGAN_MAKERS = { heart: makeHeart, kidney: makeKidney, lung: makeLung, liver: makeLiver, ear: makeEar };
