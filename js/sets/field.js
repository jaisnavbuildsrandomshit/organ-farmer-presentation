import * as THREE from 'three';
import { makeHeart, makeKidney, makeLung, lubdub } from '../lib/organs.js';
import { rng } from '../lib/noise.js';

// Final shot: the lab is a small white building in farmland at sunset.
// The "crops" are beating organs on stalks, swaying like wheat.

export function createField(ctx) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xe9905a, 25, 150);

  // sky dome
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: new THREE.Vector3(0, 0.08, -1).normalize() } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `
      uniform vec3 uSun; varying vec3 vDir;
      void main(){
        float h = vDir.y;
        vec3 top = vec3(0.16, 0.12, 0.32), mid = vec3(0.95, 0.45, 0.25), low = vec3(1.0, 0.72, 0.38);
        vec3 c = mix(low, mid, smoothstep(0.0, 0.12, h));
        c = mix(c, top, smoothstep(0.12, 0.6, h));
        float s = max(dot(vDir, uSun), 0.0);
        c += vec3(1.0, 0.6, 0.3) * pow(s, 18.0) * 0.9 + vec3(1.0, 0.85, 0.6) * pow(s, 600.0) * 6.0;
        gl_FragColor = vec4(c * 1.6, 1.0);
      }`,
  }));
  scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffb070, 3.2);
  sun.position.set(0, 12, -60);
  scene.add(sun, new THREE.HemisphereLight(0xffc69a, 0x3a2418, 0.9));
  scene.environment = ctx.env;
  scene.environmentIntensity = 0.35;

  // ground with furrow rows
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#5a3a22'; g.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) { g.fillStyle = 'rgba(30,18,10,.55)'; g.fillRect(x, 0, 10, 512); g.fillStyle = 'rgba(140,100,60,.25)'; g.fillRect(x + 14, 0, 6, 512); }
  const groundTex = new THREE.CanvasTexture(c);
  groundTex.colorSpace = THREE.SRGBColorSpace; groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(50, 50);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);

  // the lab building in the middle
  const lab = new THREE.Group();
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf2f4f5, roughness: 0.4, clearcoat: 0.3 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(9, 3.6, 10), white);
  body.position.y = 1.8;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.3, 10.4), new THREE.MeshStandardMaterial({ color: 0xc9d0d4, roughness: 0.5 }));
  roof.position.y = 3.75;
  lab.add(body, roof);
  const winMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff, toneMapped: false });
  for (const z of [-3, 0, 3]) for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.7), winMat);
    w.position.set(s * 4.51, 2.4, z); w.rotation.y = s * Math.PI / 2;
    lab.add(w);
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.6), new THREE.MeshBasicMaterial({ color: 0x29c5b5, toneMapped: false }));
  sign.position.set(0, 3.1, 5.01);
  lab.add(sign);
  scene.add(lab);

  // ---------- crops ----------
  const r = rng(42);
  const organs = [makeHeart({ seed: 7, seg: 20 }), makeKidney({ seed: 8, seg: 18 }), makeLung({ seed: 9, seg: 18 })];
  // Take the main mesh of each organ (geometry + wet material).
  const organMeshes = organs.map((o) => { let m; o.traverse((x) => { if (!m && x.isMesh && x.geometry.attributes.position.count > 200) m = x; }); return m; });
  const plants = [];
  const rowGap = 1.25, plantGap = 1.0;
  for (let x = -42; x <= 42; x += rowGap) {
    for (let z = -95; z <= 30; z += plantGap) {
      if (Math.abs(x) < 7 && Math.abs(z) < 8) continue; // clearing around the lab
      const jitter = (r() - 0.5) * 0.25;
      plants.push({ x: x + jitter, z: z + (r() - 0.5) * 0.3, type: Math.floor(r() * 3), h: 1.0 + r() * 0.35, ph: r(), s: 0.85 + r() * 0.3 });
    }
  }
  const stalkGeo = new THREE.CylinderGeometry(0.02, 0.035, 1, 6);
  stalkGeo.translate(0, 0.5, 0);
  const stalks = new THREE.InstancedMesh(stalkGeo, new THREE.MeshStandardMaterial({ color: 0x6f8f2e, roughness: 0.8 }), plants.length);
  const leafGeo = new THREE.PlaneGeometry(0.08, 0.45); leafGeo.translate(0, 0.22, 0);
  const leaves = new THREE.InstancedMesh(leafGeo, new THREE.MeshStandardMaterial({ color: 0x86a63a, roughness: 0.8, side: THREE.DoubleSide }), plants.length);
  const byType = [0, 1, 2].map((ti) => plants.filter((p) => p.type === ti));
  const organInst = byType.map((list, ti) => {
    const m = new THREE.InstancedMesh(organMeshes[ti].geometry, organMeshes[ti].material, list.length);
    scene.add(m);
    return m;
  });
  scene.add(stalks, leaves);

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const counters = [0, 0, 0];
  function updateCrops(t) {
    counters.fill(0);
    for (let i = 0; i < plants.length; i++) {
      const p = plants[i];
      const sway = Math.sin(t * 1.2 + p.x * 0.18 + p.z * 0.07) * 0.09 + Math.sin(t * 2.3 + p.ph * 6) * 0.025;
      E.set(sway * 0.4, 0, sway);
      Q.setFromEuler(E);
      P.set(p.x, 0, p.z); S.set(1, p.h, 1);
      M.compose(P, Q, S); stalks.setMatrixAt(i, M);
      E.set(sway * 0.4, p.ph * 6, sway + 0.6); Q.setFromEuler(E);
      S.set(1, 1, 1); M.compose(P, Q, S); leaves.setMatrixAt(i, M);
      // organ on top of the stalk, beating
      const topX = -Math.sin(sway) * p.h, topY = Math.cos(sway) * p.h, topZ = Math.sin(sway * 0.4) * p.h;
      const beat = p.type === 0 ? lubdub(((t / 0.86) + p.ph) % 1) : 0.5 + 0.5 * Math.sin(t * 2 + p.ph * 6);
      const sc = 0.17 * p.s * (1 + (p.type === 0 ? 0.09 : 0.03) * beat);
      P.set(p.x + topX, topY + 0.12, p.z + topZ);
      E.set(sway * 0.4, p.ph * 6, sway); Q.setFromEuler(E);
      S.set(sc, sc, sc);
      M.compose(P, Q, S);
      organInst[p.type].setMatrixAt(counters[p.type]++, M);
    }
    stalks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    for (const m of organInst) m.instanceMatrix.needsUpdate = true;
  }

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 600);
  const cam = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  const state = {};

  function reset() {
    cam.pos.set(0, 3.2, 1);
    cam.target.set(0, 30, 0.5);
    state.wind = 0;
    state.lastBeat = 0;
  }

  function update(dt, t) {
    updateCrops(t);
    camera.position.copy(cam.pos);
    camera.lookAt(cam.target);
    ctx.audio.setWind(state.wind);
    const ph = ((t / 0.86) % 1);
    if (state.wind > 0.5 && ph < state.lastBeat) ctx.audio.heartbeat(0.22);
    state.lastBeat = ph;
  }

  function resize(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); }

  reset();
  updateCrops(0);
  return {
    scene, camera, cam, state, update, reset, resize,
    show(on) { if (!on) ctx.audio.setWind(0); else ctx.audio.setHum(0); },
  };
}
