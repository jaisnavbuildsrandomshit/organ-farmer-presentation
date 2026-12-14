import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { tileTextures, ceilingTexture } from '../lib/textures.js';
import { steel, emissive } from '../lib/materials.js';
import { lubdub } from '../lib/organs.js';
import {
  box, makeEnclosure, makeIV, makeShelfFrame, SHELF, ENC, makeCounter, makeBiosafetyCabinet,
  makeFridge, makeECGMonitor, makeDoor, makeAlarmButton, makeSiren,
} from '../lib/props.js';

// The lab. Room: x -4..4, z -4 (back wall, shelf) .. 5, height 3.2.
const ROOM = { w: 8, d: 9, h: 3.2, back: -4, front: 5 };
const LIGHT_COLOR = 0xe8f1f5;

const LAYOUT = [
  ['kidney', 'lung', 'heart', 'ear', 'liver'],
  ['ear', 'kidney', 'heart', 'lung', 'kidney'],
  ['heart', 'liver', 'ear', 'kidney', 'heart'],
];
const CODES = { heart: 'CARDIAC', kidney: 'RENAL', lung: 'PULMO', liver: 'HEPAT', ear: 'AURICLE' };

export const CAM_START = { pos: [0, 1.5, 1.9], target: [0, 1.22, -3.6] };

export function createLab(ctx) {
  const { renderer, audio } = ctx;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xcfdde4, 0.006);
  scene.background = new THREE.Color(0xdfe9ee);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.28;

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.01, 60);
  const cam = { pos: new THREE.Vector3(), target: new THREE.Vector3(), drift: 1 };

  // ---------- Room ----------
  const { map: tileMap, rough: tileRough } = tileTextures();
  const wallMat = (rx, ry) => {
    const m = tileMap.clone(); m.wrapS = m.wrapT = THREE.RepeatWrapping; m.repeat.set(rx, ry); m.needsUpdate = true;
    const r = tileRough.clone(); r.wrapS = r.wrapT = THREE.RepeatWrapping; r.repeat.set(rx, ry); r.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({ map: m, roughnessMap: r, roughness: 1, clearcoat: 0.3, clearcoatRoughness: 0.2 });
  };
  const tilesPerM = 1 / 2.4;
  const wall = (w, h, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; };

  const back = wall(ROOM.w, ROOM.h, wallMat(ROOM.w * tilesPerM, ROOM.h * tilesPerM));
  back.position.set(0, ROOM.h / 2, ROOM.back);
  const front = wall(ROOM.w, ROOM.h, wallMat(ROOM.w * tilesPerM, ROOM.h * tilesPerM));
  front.position.set(0, ROOM.h / 2, ROOM.front); front.rotation.y = Math.PI;
  const left = wall(ROOM.d, ROOM.h, wallMat(ROOM.d * tilesPerM, ROOM.h * tilesPerM));
  left.position.set(-ROOM.w / 2, ROOM.h / 2, (ROOM.back + ROOM.front) / 2); left.rotation.y = Math.PI / 2;
  const right = wall(ROOM.d, ROOM.h, wallMat(ROOM.d * tilesPerM, ROOM.h * tilesPerM));
  right.position.set(ROOM.w / 2, ROOM.h / 2, (ROOM.back + ROOM.front) / 2); right.rotation.y = -Math.PI / 2;
  const ceilTex = ceilingTexture(); ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping; ceilTex.repeat.set(ROOM.w / 0.6, ROOM.d / 0.6);
  const ceiling = wall(ROOM.w, ROOM.d, new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.9 }));
  ceiling.position.set(0, ROOM.h, (ROOM.back + ROOM.front) / 2); ceiling.rotation.x = Math.PI / 2;
  scene.add(back, front, left, right, ceiling);

  // Glossy epoxy floor: a real mirror under a semi-transparent floor.
  const mirror = new Reflector(new THREE.PlaneGeometry(ROOM.w, ROOM.d), {
    clipBias: 0.003, textureWidth: 1024, textureHeight: 1024, color: 0x8a9499,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.set(0, 0, (ROOM.back + ROOM.front) / 2);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), new THREE.MeshPhysicalMaterial({
    color: 0xb9c3c8, roughness: 0.25, transparent: true, opacity: 0.8, clearcoat: 1, clearcoatRoughness: 0.05,
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.002, (ROOM.back + ROOM.front) / 2);
  floor.receiveShadow = true;
  scene.add(mirror, floor);

  // steel baseboard
  for (const [w, x, z, ry] of [[ROOM.w, 0, ROOM.back + 0.01, 0], [ROOM.d, -ROOM.w / 2 + 0.01, 0.5, Math.PI / 2], [ROOM.d, ROOM.w / 2 - 0.01, 0.5, -Math.PI / 2]]) {
    const b = box(w, 0.12, 0.02, steel(), { cast: false });
    b.position.set(x, 0.06, z); b.rotation.y = ry;
    scene.add(b);
  }

  // ---------- Ceiling lights ----------
  const panels = [];
  const panelMat = () => emissive(LIGHT_COLOR, 4);
  for (const x of [-2.2, 0, 2.2]) for (const z of [-2.4, 0.6, 3.4]) {
    const housing = box(1.24, 0.05, 0.64, steel(), { cast: false });
    housing.position.set(x, ROOM.h - 0.02, z);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), panelMat());
    glow.rotation.x = Math.PI / 2;
    glow.position.set(x, ROOM.h - 0.046, z);
    const light = new THREE.RectAreaLight(LIGHT_COLOR, 4.2, 1.2, 0.6);
    light.position.set(x, ROOM.h - 0.05, z);
    light.lookAt(x, 0, z);
    scene.add(housing, glow, light);
    panels.push({ glow, light, base: 4.2 });
  }
  const flickerPanel = panels.find((p) => p.light.position.x === -2.2 && p.light.position.z === -2.4);

  // key light on the shelf, casts the shadows
  const key = new THREE.SpotLight(0xf2f8fb, 30, 9, 0.75, 0.7, 1.4);
  key.position.set(0.4, ROOM.h - 0.1, -1.2);
  key.target.position.set(0, 1.1, ROOM.back);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.01;
  scene.add(key, key.target);
  const hemi = new THREE.HemisphereLight(0xeaf4f8, 0x6a757b, 0.3);
  scene.add(hemi);

  // ---------- Shelf + specimens ----------
  const shelf = new THREE.Group();
  shelf.position.set(0, 0, ROOM.back + SHELF.depth / 2 + 0.05);
  shelf.add(makeShelfFrame());
  const enclosures = [];
  let hero = null;
  LAYOUT.forEach((row, ri) => row.forEach((kind, ci) => {
    const isHero = ri === 1 && ci === 2;
    const n = ri * 5 + ci + 1;
    const label = isHero ? 'CARDIAC-03' : `${CODES[kind]}-${String(n + 10).padStart(2, '0')}`;
    const enc = makeEnclosure({ kind, label, seed: 100 + n * 7, hero: isHero });
    const x = (ci - 2) * SHELF.pitch;
    enc.position.set(x, SHELF.levels[ri], 0.0);
    shelf.add(enc);
    enclosures.push(enc);
    if (isHero) hero = enc;
    // IV bag hangs under the shelf above
    const shelfAbove = ri < 2 ? SHELF.levels[ri + 1] : SHELF.top;
    const from = new THREE.Vector3(x + 0.17, shelfAbove - 0.1, 0.08);
    const to = new THREE.Vector3(x, SHELF.levels[ri] + ENC.h, 0.02);
    shelf.add(makeIV(from, to, n));
  }));
  scene.add(shelf);

  // ---------- Props ----------
  const counterL = makeCounter(2.6, { sink: true });
  counterL.position.set(-ROOM.w / 2 + 0.32, 0, -2.4); counterL.rotation.y = Math.PI / 2;
  const bsc = makeBiosafetyCabinet();
  bsc.position.set(ROOM.w / 2 - 0.42, 0, -2.6); bsc.rotation.y = -Math.PI / 2;
  const fridge = makeFridge();
  fridge.position.set(ROOM.w / 2 - 0.37, 0, -1.2); fridge.rotation.y = -Math.PI / 2;
  const counterR = makeCounter(2.0);
  counterR.position.set(ROOM.w / 2 - 0.32, 0, 0.6); counterR.rotation.y = -Math.PI / 2;
  const { group: ecgMon, ecg } = makeECGMonitor();
  ecgMon.position.set(ROOM.w / 2 - 0.35, 1.55, 0.4); ecgMon.rotation.y = -Math.PI / 2 + 0.25;
  const door = makeDoor();
  door.position.set(-ROOM.w / 2 + 0.06, 0, 1.6); door.rotation.y = Math.PI / 2;
  const button = makeAlarmButton();
  button.position.set(-ROOM.w / 2 + 0.03, 1.3, 0.45); button.rotation.y = Math.PI / 2;
  const siren = makeSiren();
  siren.position.set(-1.8, ROOM.h - 0.02, 1.6);
  scene.add(counterL, bsc, fridge, counterR, ecgMon, door, button, siren);

  // ---------- Hero organ position (for close-ups) ----------
  scene.updateMatrixWorld(true);
  const heroPos = new THREE.Vector3();
  hero.userData.organ.getWorldPosition(heroPos);
  heroPos.y += 0.06;

  // ---------- State ----------
  const state = {};
  function reset() {
    cam.pos.set(...CAM_START.pos);
    cam.target.set(...CAM_START.target);
    cam.drift = 1;
    state.flickerRate = 1;
    state.flickerOn = 1;
    state.nextFlicker = 2;
    state.flickerUntil = 0;
    state.heartVol = 0.35;
    state.lastPhase = 0;
    door.userData.setOpen(0);
  }

  function updateFlicker(t) {
    if (t > state.nextFlicker) {
      state.flickerUntil = t + 0.15 + Math.random() * 0.6;
      state.nextFlicker = state.flickerUntil + (2 + Math.random() * 6) / state.flickerRate;
    }
    let on = 1;
    if (t < state.flickerUntil) on = Math.random() < 0.45 ? 0.05 : 0.6 + Math.random() * 0.4;
    state.flickerOn = on;
    flickerPanel.light.intensity = flickerPanel.base * on;
    flickerPanel.glow.material.emissiveIntensity = 4 * on;
    audio.setBuzz(on < 0.99 ? 1 : 0.15);
  }

  function update(dt, t) {
    for (const e of enclosures) e.userData.update(t, dt);
    updateFlicker(t);

    // heartbeat sound + ECG follow the hero heart
    const heart = hero.userData.organ;
    const ph = heart.userData.phaseAt(t);
    if (ph < state.lastPhase) { audio.heartbeat(state.heartVol); audio.beep(0.8); }
    state.lastPhase = ph;
    ecg.draw(lubdub(ph) * 0.9 - 0.08 * Math.exp(-(((ph - 0.12) / 0.03) ** 2)), 70);

    // camera with a little handheld drift
    const d = cam.drift;
    camera.position.copy(cam.pos).add(new THREE.Vector3(
      Math.sin(t * 0.37) * 0.012 * d, Math.sin(t * 0.53 + 1) * 0.008 * d, Math.sin(t * 0.29 + 2) * 0.006 * d,
    ));
    camera.lookAt(cam.target.x + Math.sin(t * 0.21) * 0.01 * d, cam.target.y + Math.sin(t * 0.31) * 0.006 * d, cam.target.z);
  }

  function resize(w, h) { camera.aspect = w / h; camera.updateProjectionMatrix(); }

  reset();
  return { scene, camera, cam, update, reset, resize, heroPos, state, door, button, siren };
}
