import * as THREE from 'three';
import { rng } from './noise.js';
import { fur, pinkSkin, ratEye } from './materials.js';

// Tapered tube (thick at the start, thin at the end) for tails.
function taperedTube(curve, segs, r0, r1, mat) {
  const radial = 10;
  const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  const p = geo.attributes.position;
  const c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    curve.getPointAt(u, c);
    const r = r0 + (r1 - r0) * u;
    for (let j = 0; j <= radial; j++) {
      const idx = i * (radial + 1) + j;
      v.fromBufferAttribute(p, idx).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

const ell = (sx, sy, sz, mat, seg = 32) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75)), mat);
  m.scale.set(sx, sy, sz);
  m.castShadow = true; m.receiveShadow = true;
  return m;
};

// White lab rat, ~0.2 m nose to rump, facing +z. Origin on the floor under its belly.
// userData.back = local point on top of the back where an organ attaches.
export function makeRat(seed = 1) {
  const r = rng(seed * 31 + 5);
  const g = new THREE.Group();
  const F = fur(), P = pinkSkin();

  const torso = new THREE.Group();
  g.add(torso);
  const body = ell(0.046, 0.04, 0.085, F);
  body.position.set(0, 0.042, 0);
  const haunch = ell(0.052, 0.045, 0.058, F);
  haunch.position.set(0, 0.045, -0.045);
  const chest = ell(0.038, 0.034, 0.045, F);
  chest.position.set(0, 0.04, 0.058);
  torso.add(body, haunch, chest);

  const head = new THREE.Group();
  head.position.set(0, 0.05, 0.095);
  const skull = ell(0.03, 0.028, 0.04, F);
  skull.position.z = 0.012;
  const snout = ell(0.017, 0.016, 0.03, F);
  snout.position.set(0, -0.006, 0.045);
  const nose = ell(0.0065, 0.0055, 0.006, P, 16);
  nose.position.set(0, -0.004, 0.074);
  head.add(skull, snout, nose);
  for (const s of [-1, 1]) {
    const eye = ell(0.0065, 0.0065, 0.0065, ratEye(), 16);
    eye.position.set(0.021 * s, 0.01, 0.03);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.017, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45), P);
    ear.material = P;
    ear.scale.set(1, 1, 0.45);
    ear.position.set(0.02 * s, 0.03, 0.0);
    ear.rotation.set(-0.3, 0.6 * s, 0.4 * s);
    ear.castShadow = true;
    // whiskers
    const wmat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
    const pts = [];
    for (let k = 0; k < 4; k++) {
      pts.push(new THREE.Vector3(0.008 * s, -0.004, 0.068), new THREE.Vector3((0.05 + r() * 0.02) * s, -0.01 + k * 0.006, 0.05 + r() * 0.03));
    }
    const wh = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), wmat);
    head.add(eye, ear, wh);
  }
  g.add(head);

  // paws
  for (const [x, z] of [[-0.03, 0.06], [0.03, 0.06], [-0.035, -0.06], [0.035, -0.06]]) {
    const paw = ell(0.012, 0.006, 0.016, P, 16);
    paw.position.set(x, 0.005, z);
    g.add(paw);
  }

  // tail
  const side = r() < 0.5 ? -1 : 1;
  const pts = [[0, 0.03, -0.095], [0.01 * side, 0.012, -0.14], [0.05 * side, 0.008, -0.19], [0.09 * side, 0.008, -0.2], [0.12 * side, 0.008, -0.17], [0.13 * side, 0.008, -0.12]]
    .map((p) => new THREE.Vector3(...p));
  const tail = taperedTube(new THREE.CatmullRomCurve3(pts), 40, 0.0075, 0.0022, P);
  tail.castShadow = true;
  g.add(tail);

  const twitchAt = { t: 1 + r() * 4, yaw: 0, target: 0 };
  const breathe = 2.2 + r() * 0.8, off = r() * 10;
  g.userData = {
    back: new THREE.Vector3(0, 0.078, -0.01),
    update(t, dt) {
      const b = Math.sin(t * breathe * Math.PI + off);
      torso.scale.set(1 + 0.025 * b, 1 + 0.035 * b, 1);
      nose.position.y = -0.004 + 0.0012 * Math.sin(t * 22 + off);
      if (t > twitchAt.t) { twitchAt.target = (r() - 0.5) * 0.9; twitchAt.t = t + 0.6 + r() * 3.5; }
      twitchAt.yaw += (twitchAt.target - twitchAt.yaw) * Math.min(1, dt * 14);
      head.rotation.y = twitchAt.yaw;
      head.rotation.x = 0.12 + 0.05 * Math.sin(t * 0.7 + off);
    },
  };
  return g;
}
