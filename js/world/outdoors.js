import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { makeHeart, makeKidney, makeLung, lubdub } from '../lib/organs.js';
import { rng, fbm } from '../lib/noise.js';
import { makeSign, txt, FONT } from './sign.js';

// Everything outside the lab, in the SAME scene as the lab: the building's shell, the farm,
// the organ crops, a physically based sunset sky. The camera rises through the lab ceiling
// and roof straight into this (no cut).

// building shell (the lab room is x -4..4, z -4..5, ceiling 3.2; the corridor reaches x -6.4)
const SHELL = { x0: -6.6, x1: 4.3, z0: -4.3, z1: 5.3, h: 3.75 };

function canvasTex(w, h, paint, { repeat = [1, 1], srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 8;
  return t;
}

// tilled soil: furrows + clods, as colour and as a bump map
function soilTextures() {
  const N = 512, r = rng(5);
  const h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const row = 0.5 + 0.5 * Math.cos((x / N) * Math.PI * 2 * 8); // 8 furrows per tile
    const n = fbm(x / 40, y / 40, 1.7, 4) * 0.5 + 0.5;
    h[y * N + x] = row * 0.7 + n * 0.3 + (r() - 0.5) * 0.12;
  }
  const paint = (colour) => (g) => {
    const img = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const v = Math.min(1, Math.max(0, h[i]));
      if (colour) {
        const dry = 0.55 + v * 0.45;
        img.data[i * 4] = 96 * dry + 20; img.data[i * 4 + 1] = 66 * dry + 12; img.data[i * 4 + 2] = 44 * dry + 8;
      } else { const b = v * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = b; }
      img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  };
  return {
    map: canvasTex(N, N, paint(true), { repeat: [60, 60] }),
    bump: canvasTex(N, N, paint(false), { repeat: [60, 60], srgb: false }),
  };
}

function panelWallTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#e9edee'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,.10)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 3, 0, 2, h); }
    // rain streaks + dust at the bottom
    const r = rng(3);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(90,80,70,${0.02 + r() * 0.05})`; g.fillRect(r() * w, r() * h * 0.6, 1 + r() * 2, 30 + r() * 140); }
    const grd = g.createLinearGradient(0, h * 0.75, 0, h); grd.addColorStop(0, 'rgba(120,95,70,0)'); grd.addColorStop(1, 'rgba(120,95,70,.45)');
    g.fillStyle = grd; g.fillRect(0, h * 0.75, w, h * 0.25);
  });
}

function roofTex() {
  const r = rng(8);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#b9bdbd'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { const v = 150 + r() * 70; g.fillStyle = `rgba(${v},${v},${v - 4},.5)`; g.fillRect(r() * w, r() * h, 2, 2); }
    for (let y = 0; y < h; y += 128) { g.fillStyle = 'rgba(60,60,60,.25)'; g.fillRect(0, y, w, 3); }
  }, { repeat: [3, 3] });
}

function gravelTex() {
  const r = rng(11);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8d8072'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 16000; i++) { const v = 90 + r() * 110; g.fillStyle = `rgb(${v},${v * 0.93},${v * 0.85})`; g.beginPath(); g.arc(r() * w, r() * h, 0.8 + r() * 2.2, 0, 7); g.fill(); }
  }, { repeat: [8, 8] });
}

function roadTex() {
  const r = rng(12);
  return canvasTex(256, 1024, (g, w, h) => {
    g.fillStyle = '#7a6350'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { const v = 80 + r() * 70; g.fillStyle = `rgba(${v},${v * 0.82},${v * 0.66},.6)`; g.fillRect(r() * w, r() * h, 2, 3); }
    for (const x of [0.28, 0.72]) { g.fillStyle = 'rgba(60,45,35,.55)'; g.fillRect(x * w - 14, 0, 28, h); }
  }, { repeat: [1, 30] });
}

export function createOutdoors(ctx, scene) {
  const { renderer } = ctx;
  const root = new THREE.Group();
  scene.add(root);

  // ---------- sky (physically based scattering) → background + image-based lighting ----------
  const sky = new Sky();
  sky.scale.setScalar(1000);
  const su = sky.material.uniforms;
  su.turbidity.value = 3.2;
  su.rayleigh.value = 2.4;
  su.mieCoefficient.value = 0.006;
  su.mieDirectionalG.value = 0.86;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(86.8), THREE.MathUtils.degToRad(168));
  su.sunPosition.value.copy(sunDir);
  const skyScene = new THREE.Scene();
  skyScene.add(sky);
  const cubeRT = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType });
  const cubeCam = new THREE.CubeCamera(1, 2000, cubeRT);
  cubeCam.update(renderer, skyScene);
  const skyEnv = new THREE.PMREMGenerator(renderer).fromScene(skyScene, 0, 1, 2000).texture;

  // ---------- light ----------
  const sun = new THREE.DirectionalLight(0xffc58f, 0);
  sun.position.copy(sunDir).multiplyScalar(120);
  sun.target.position.set(0, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 10; sc.far = 260;
  sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04;
  sun.shadow.autoUpdate = false;
  const skyFill = new THREE.HemisphereLight(0x9fb8e0, 0x4a3524, 0);
  root.add(sun, sun.target, skyFill);

  // ---------- ground ----------
  const soil = soilTextures();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ map: soil.map, bumpMap: soil.bump, bumpScale: 2.5, roughness: 0.97 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02;
  ground.receiveShadow = true;
  root.add(ground);
  const gravel = new THREE.Mesh(new THREE.PlaneGeometry(SHELL.x1 - SHELL.x0 + 7, SHELL.z1 - SHELL.z0 + 7), new THREE.MeshStandardMaterial({ map: gravelTex(), roughness: 0.95 }));
  gravel.rotation.x = -Math.PI / 2; gravel.position.set((SHELL.x0 + SHELL.x1) / 2, -0.005, (SHELL.z0 + SHELL.z1) / 2);
  gravel.receiveShadow = true;
  const road = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 300), new THREE.MeshStandardMaterial({ map: roadTex(), roughness: 0.95 }));
  road.rotation.x = -Math.PI / 2; road.position.set(-1.0, 0.0, SHELL.z1 + 150);
  road.receiveShadow = true;
  root.add(gravel, road);

  // ---------- the lab building ----------
  const bld = new THREE.Group();
  const W = SHELL.x1 - SHELL.x0, D = SHELL.z1 - SHELL.z0, cx = (SHELL.x0 + SHELL.x1) / 2, cz = (SHELL.z0 + SHELL.z1) / 2;
  const wallT = panelWallTex();
  const wallMat = (rep) => { const m = new THREE.MeshStandardMaterial({ map: wallT.clone(), roughness: 0.55, metalness: 0.1 }); m.map.repeat.set(rep, 1); m.map.needsUpdate = true; return m; };
  const shell = new THREE.Mesh(new THREE.BoxGeometry(W, SHELL.h, D), [wallMat(D / 4), wallMat(D / 4), new THREE.MeshStandardMaterial({ map: roofTex(), roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: 0x777777 }), wallMat(W / 4), wallMat(W / 4)]);
  shell.position.set(cx, SHELL.h / 2, cz);
  shell.castShadow = true; shell.receiveShadow = true;
  bld.add(shell);
  // parapet + flashing
  const trim = new THREE.MeshStandardMaterial({ color: 0xd5dadc, roughness: 0.4, metalness: 0.5 });
  for (const [w, d, x, z] of [[W + 0.2, 0.12, cx, SHELL.z0], [W + 0.2, 0.12, cx, SHELL.z1], [0.12, D, SHELL.x0, cz], [0.12, D, SHELL.x1, cz]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), trim);
    p.position.set(x, SHELL.h + 0.15, z); p.castShadow = true; bld.add(p);
  }
  // rooftop units (kept away from the camera's path at x≈0, z≈2)
  const unitMat = new THREE.MeshStandardMaterial({ color: 0xc4c9cb, roughness: 0.45, metalness: 0.6 });
  const grille = new THREE.MeshStandardMaterial({ color: 0x2b2f31, roughness: 0.6, metalness: 0.4 });
  for (const [x, z, s] of [[-4.4, -2.4, 1], [2.6, -2.8, 0.8]]) {
    const u = new THREE.Mesh(new THREE.BoxGeometry(1.6 * s, 0.9 * s, 1.1 * s), unitMat);
    u.position.set(x, SHELL.h + 0.45 * s, z); u.castShadow = true;
    const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * s, 0.36 * s, 0.04, 24), grille);
    fan.position.set(x, SHELL.h + 0.91 * s, z);
    bld.add(u, fan);
  }
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.7, 16), unitMat);
  vent.position.set(-1.6, SHELL.h + 0.35, -3.2); vent.castShadow = true; bld.add(vent);
  // the sign over the front
  const sign = makeSign(4.2, 0.7, (g, w, h) => {
    g.fillStyle = '#0c2328'; g.fillRect(0, 0, w, h);
    txt(g, 'ORGAN FARMS', w * 0.42, h * 0.52, h * 0.55, { color: '#f4fbff', glow: null, font: FONT });
    g.fillStyle = '#29c5b5'; g.beginPath(); g.arc(w * 0.86, h * 0.5, h * 0.28, 0, 7); g.fill();
    txt(g, 'LAB 03', w * 0.86, h * 0.52, h * 0.2, { color: '#06262a', glow: null });
  }, { px: 1024, glow: 1.0, fog: true, depthWrite: true });
  sign.mat.transparent = false;
  sign.mesh.position.set(-1.0, 2.75, SHELL.z1 + 0.02);
  bld.add(sign.mesh);
  // side door at the end of the corridor + a lamp above it
  const doorMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), new THREE.MeshStandardMaterial({ color: 0x5b666c, roughness: 0.4, metalness: 0.7 }));
  doorMesh.position.set(SHELL.x0 - 0.01, 1.1, 1.6); doorMesh.rotation.y = -Math.PI / 2;
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.35), new THREE.MeshStandardMaterial({ color: 0xffe2b0, emissive: 0xffd08a, emissiveIntensity: 3 }));
  lamp.position.set(SHELL.x0 - 0.06, 2.5, 1.6);
  bld.add(doorMesh, lamp);
  root.add(bld);

  // a farm pickup by the door (the farmer's)
  {
    const truck = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({ color: 0x8e1b16, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1, metalness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.8 });
    const glassM = new THREE.MeshPhysicalMaterial({ color: 0x223038, roughness: 0.05, metalness: 0.2 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.75, 1.9), paint); body.position.y = 0.85;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.75, 1.78), paint); cab.position.set(0.55, 1.6, 0);
    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.55, 1.6), glassM); wind.position.set(1.42, 1.62, 0); wind.rotation.z = -0.35;
    const bedIn = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 1.7), dark); bedIn.position.set(-1.25, 1.2, 0);
    truck.add(body, cab, wind, bedIn);
    for (const [x, z] of [[1.55, 0.9], [1.55, -0.9], [-1.55, 0.9], [-1.55, -0.9]]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 24), dark);
      wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.42, z); truck.add(wh);
    }
    // a hay bale in the back
    const hay = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.45, 0.6), new THREE.MeshStandardMaterial({ color: 0xc8a75a, roughness: 1 }));
    hay.position.set(-1.3, 1.45, 0.2); truck.add(hay);
    truck.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    truck.position.set(SHELL.x0 - 3.2, 0, 3.6); truck.rotation.y = 0.25;
    root.add(truck);
  }

  // ---------- the crops: beating organs on stalks ----------
  const r = rng(42);
  const organs = [makeHeart({ seed: 7, seg: 14 }), makeKidney({ seed: 8, seg: 12 }), makeLung({ seed: 9, seg: 12 })];
  // use each organ's main body (its sphere-based mesh), not the decorative tubes/rings around it
  const organMeshes = organs.map((o) => { let m; o.traverse((x) => { if (x.isMesh && x.geometry.type === 'SphereGeometry' && (!m || x.geometry.attributes.position.count > m.geometry.attributes.position.count)) m = x; }); return m; });
  const plants = [];
  const clear = (x, z) => (x > SHELL.x0 - 7.5 && x < SHELL.x1 + 4 && z > SHELL.z0 - 4 && z < SHELL.z1 + 5) || (Math.abs(x + 1) < 3.2 && z > SHELL.z1);
  for (let x = -46; x <= 46; x += 1.5) {
    for (let z = -110; z <= 48; z += 1.3) {
      const px = x + (r() - 0.5) * 0.25, pz = z + (r() - 0.5) * 0.3;
      if (clear(px, pz)) continue;
      plants.push({ x: px, z: pz, type: Math.floor(r() * 3), h: 0.95 + r() * 0.4, ph: r(), s: 0.85 + r() * 0.3 });
    }
  }
  const stalkGeo = new THREE.CylinderGeometry(0.018, 0.032, 1, 5); stalkGeo.translate(0, 0.5, 0);
  const stalkMat = new THREE.MeshStandardMaterial({ color: 0x5f7f2a, roughness: 0.75 });
  const stalks = new THREE.InstancedMesh(stalkGeo, stalkMat, plants.length);
  const leafGeo = new THREE.PlaneGeometry(0.09, 0.5); leafGeo.translate(0, 0.25, 0);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x7c9a34, roughness: 0.7, side: THREE.DoubleSide });
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, plants.length * 2);
  const byType = [0, 1, 2].map((ti) => plants.filter((p) => p.type === ti));
  const organInst = byType.map((list, ti) => {
    const m = new THREE.InstancedMesh(organMeshes[ti].geometry, organMeshes[ti].material, list.length);
    m.castShadow = true;
    root.add(m);
    return m;
  });
  stalks.castShadow = true; leaves.castShadow = true;
  stalks.receiveShadow = true; leaves.receiveShadow = true;
  root.add(stalks, leaves);
  for (const m of [stalks, leaves, ...organInst]) m.frustumCulled = false;

  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const counters = [0, 0, 0];
  function updateCrops(t, wind) {
    counters.fill(0);
    const amp = 0.04 + 0.06 * wind;
    for (let i = 0; i < plants.length; i++) {
      const p = plants[i];
      const sway = Math.sin(t * 1.2 + p.x * 0.18 + p.z * 0.07) * amp + Math.sin(t * 2.3 + p.ph * 6) * 0.02;
      E.set(sway * 0.4, 0, sway); Q.setFromEuler(E);
      P.set(p.x, 0, p.z); S.set(1, p.h, 1);
      M.compose(P, Q, S); stalks.setMatrixAt(i, M);
      S.set(1, 1, 1);
      E.set(sway * 0.4, p.ph * 6, sway + 0.7); Q.setFromEuler(E); P.y = 0.25 * p.h; M.compose(P, Q, S); leaves.setMatrixAt(i * 2, M);
      E.set(sway * 0.4, p.ph * 6 + 2.6, sway - 0.6); Q.setFromEuler(E); P.y = 0.45 * p.h; M.compose(P, Q, S); leaves.setMatrixAt(i * 2 + 1, M);
      const topX = -Math.sin(sway) * p.h, topY = Math.cos(sway) * p.h, topZ = Math.sin(sway * 0.4) * p.h;
      const beat = p.type === 0 ? lubdub(((t / 0.86) + p.ph) % 1) : 0.5 + 0.5 * Math.sin(t * 2 + p.ph * 6);
      const s = 0.34 * p.s * (1 + (p.type === 0 ? 0.09 : 0.03) * beat);
      P.set(p.x + topX, topY + 0.2, p.z + topZ);
      E.set(sway * 0.4, p.ph * 6, sway); Q.setFromEuler(E);
      S.set(s, s, s);
      M.compose(P, Q, S);
      organInst[p.type].setMatrixAt(counters[p.type]++, M);
    }
    stalks.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
    for (const m of organInst) m.instanceMatrix.needsUpdate = true;
  }
  updateCrops(0, 0);

  // ---------- birds circling far off ----------
  const birds = new THREE.Group();
  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0, 0, 0.15, 0.5, 0, 0], 3));
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x1a1410, side: THREE.DoubleSide });
  const birdList = [];
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(birdGeo, birdMat); b.userData.ph = i * 0.7; birds.add(b); birdList.push(b); }
  birds.position.set(12, 0, -60);
  root.add(birds);

  // ---------- inside/outside switching ----------
  const state = { wind: 0, outside: false, lastBeat: 0 };
  root.visible = false; // nothing outdoors is drawn while the camera is inside the lab

  function setOutside(on) {
    if (state.outside === on) return;
    state.outside = on;
    root.visible = on;
    sun.intensity = on ? 3.4 : 0;
    sun.shadow.autoUpdate = on;
    sun.shadow.needsUpdate = on;
    skyFill.intensity = on ? 0.35 : 0;
  }

  function update(dt, t, camera) {
    if (!state.outside) return;
    if ((state.frame = (state.frame || 0) + 1) % (state.slow ? 6 : 3) === 0) updateCrops(t, state.wind);
    birdList.forEach((b, i) => {
      const a = t * 0.18 + b.userData.ph;
      b.position.set(Math.cos(a) * (14 + i), 28 + Math.sin(a * 2 + i) * 2, Math.sin(a) * (10 + i));
      b.rotation.y = -a;
      b.scale.set(1, 1 + Math.sin(t * 9 + i) * 0.6, 1);
    });
    ctx.audio.setWind(state.wind);
    const ph = ((t / 0.86) % 1);
    if (state.wind > 0.5 && ph < state.lastBeat) ctx.audio.heartbeat(0.2);
    state.lastBeat = ph;
    void camera;
  }

  return { root, state, update, setOutside, background: cubeRT.texture, env: skyEnv, sun, SHELL };
}
