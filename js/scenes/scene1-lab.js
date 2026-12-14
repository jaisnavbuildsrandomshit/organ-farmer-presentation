// Scene 1: "The Lab". Front view of a wall-mounted 3-shelf stainless unit holding
// acrylic enclosures; each lab rat carries an oversized, wet, pulsing organ. No humans, no text.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

// ---------- small utilities ----------
function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rand = mulberry32(1997); // fixed seed: the scene looks identical every run
const rr = (a, b) => a + (b - a) * rand();

function hash3(x, y, z) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (v) => v * v * (3 - 2 * v), fx = s(x - xi), fy = s(y - yi), fz = s(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), fx), L(c(0, 1, 0), c(1, 1, 0), fx), fy),
           L(L(c(0, 0, 1), c(1, 0, 1), fx), L(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
const fbm = (x, y, z) => noise3(x, y, z) * 0.55 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.3 + noise3(x * 4.3, y * 4.3, z * 4.3) * 0.15;

// Push vertices along their normals by fbm noise (organic lumps).
function displace(geo, amp, freq, seed = 0) {
  geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const d = (fbm(v.x * freq + seed, v.y * freq, v.z * freq) - 0.5) * 2 * amp;
    p.setXYZ(i, v.x + n.getX(i) * d, v.y + n.getY(i) * d, v.z + n.getZ(i) * d);
  }
  geo.computeVertexNormals();
  return geo;
}
// Reshape a geometry with f(v) applied to every vertex.
function warp(geo, f) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  return geo;
}
// Tube whose radius shrinks along its length (tails, vessels).
function taperTube(points, r0, r1, seg = 40, radial = 10) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, seg, 1, radial, false);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const c = curve.getPointAt(i / seg), r = r0 + (r1 - r0) * (i / seg);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c);
      p.setXYZ(k, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- procedural textures ----------
// Branching vein network: a color map and a matching bump map (veins raised).
function veinTextures(base, vein, seed) {
  const r = mulberry32(seed), S = 512;
  const col = document.createElement('canvas'), bmp = document.createElement('canvas');
  col.width = col.height = bmp.width = bmp.height = S;
  const g = col.getContext('2d'), b = bmp.getContext('2d');
  g.fillStyle = base; g.fillRect(0, 0, S, S);
  b.fillStyle = '#777'; b.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) { // mottling
    const x = r() * S, y = r() * S, rad = 10 + r() * 60, light = r() < 0.5;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, light ? 'rgba(255,150,150,0.10)' : 'rgba(30,0,10,0.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    const gb = b.createRadialGradient(x, y, 0, x, y, rad);
    gb.addColorStop(0, light ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'); gb.addColorStop(1, 'rgba(0,0,0,0)');
    b.fillStyle = gb; b.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const branch = (x, y, ang, w, depth) => {
    const len = 8 + r() * 18;
    for (let s = 0; s < 6 && w > 0.4; s++) {
      ang += (r() - 0.5) * 0.7;
      const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
      for (const [ctx2, style] of [[g, vein], [b, '#fff']]) {
        ctx2.strokeStyle = style; ctx2.lineWidth = w; ctx2.lineCap = 'round';
        ctx2.globalAlpha = ctx2 === g ? 0.75 : 0.9;
        ctx2.beginPath(); ctx2.moveTo(x, y); ctx2.lineTo(nx, ny); ctx2.stroke();
        ctx2.globalAlpha = 1;
      }
      x = nx; y = ny; w *= 0.9;
      if (depth < 5 && r() < 0.35) branch(x, y, ang + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.6), w * 0.7, depth + 1);
    }
  };
  for (let i = 0; i < 14; i++) branch(r() * S, r() * S, r() * Math.PI * 2, 2.5 + r() * 3, 0);
  // shortcut: the texture does not tile seamlessly; the U seam is hidden by lumps. Upgrade to a periodic noise if a seam shows in close-up.
  const map = new THREE.CanvasTexture(col); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(bmp);
  return { map, bump };
}

function bloodTexture(seed) {
  const r = mulberry32(seed);
  return canvasTex(256, 256, (g, W) => {
    const c = W / 2;
    for (let i = 0; i < 26; i++) { // irregular pool
      const a = r() * Math.PI * 2, d = r() * 55, x = c + Math.cos(a) * d, y = c + Math.sin(a) * d, rad = 18 + r() * 34;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(70,0,6,0.95)'); gr.addColorStop(0.6, 'rgba(95,4,12,0.75)'); gr.addColorStop(1, 'rgba(110,8,14,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(80,2,10,0.85)'; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { // a few thin seepage runs down the fur
      const a = r() * Math.PI * 2, d0 = 55, d1 = 80 + r() * 30, bend = (r() - 0.5) * 0.5;
      g.lineWidth = 2 + r() * 2;
      g.beginPath(); g.moveTo(c + Math.cos(a) * d0, c + Math.sin(a) * d0);
      g.quadraticCurveTo(c + Math.cos(a + bend) * (d0 + d1) / 2, c + Math.sin(a + bend) * (d0 + d1) / 2, c + Math.cos(a) * d1, c + Math.sin(a) * d1); g.stroke();
    }
  });
}

function beddingTexture(stains) {
  return canvasTex(256, 256, (g, W, H) => {
    g.fillStyle = '#d9ccb0'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 1400; i++) { // paper/wood shavings
      const v = 175 + rand() * 70;
      g.fillStyle = `rgba(${v},${v * 0.93},${v * 0.8},0.85)`;
      g.save(); g.translate(rand() * W, rand() * H); g.rotate(rand() * Math.PI);
      g.fillRect(-4 - rand() * 5, -1.2, 8 + rand() * 10, 2.4); g.restore();
    }
    for (const [u, v, s] of stains) { // red-stained patches under the organ
      for (let i = 0; i < 9; i++) {
        const x = u * W + (rand() - 0.5) * 40 * s, y = v * H + (rand() - 0.5) * 40 * s, rad = (10 + rand() * 18) * s;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, 'rgba(90,6,12,0.8)'); gr.addColorStop(0.7, 'rgba(120,30,25,0.45)'); gr.addColorStop(1, 'rgba(120,40,30,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
      }
    }
  });
}

function labelTexture(name, line2) {
  return canvasTex(256, 64, (g, W, H) => {
    g.fillStyle = '#f2f4f5'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#c0161f'; g.fillRect(0, 0, 8, H);
    g.fillStyle = '#111'; g.font = 'bold 22px monospace'; g.fillText(name, 16, 26);
    g.fillStyle = '#444'; g.font = '14px monospace'; g.fillText(line2, 16, 48);
    for (let x = 190; x < 246; x += 2) if (rand() < 0.6) g.fillRect(x, 34, rand() < 0.3 ? 2 : 1, 22); // barcode
  });
}

// ---------- create ----------
export function create({ renderer, audio }) {
  RectAreaLightUniformsLib.init();
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdfe8ec);
  scene.fog = new THREE.FogExp2(0xdfe8ec, 0.012);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  scene.environment = envTex;
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.02, 60);
  const updaters = [];

  // Room: 7 m wide, 2.9 m high; back wall (with the shelf) at z = -3.
  const RW = 7, RH = 2.9, ZB = -3, ZF = 6;
  const room = new THREE.Group(); scene.add(room);

  const tileMap = canvasTex(512, 512, (g, W) => {
    const n = 4, s = W / n; g.fillStyle = '#b9c1c4'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = rand() < 0.22 ? 222 + rand() * 6 : 238 + rand() * 10;
      const gr = g.createLinearGradient(i * s, j * s, i * s + s, j * s + s);
      gr.addColorStop(0, `rgb(${v + 3},${v + 5},${v + 6})`); gr.addColorStop(1, `rgb(${v - 4},${v - 1},${v})`);
      g.fillStyle = gr; g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
    }
  });
  const tileRough = canvasTex(512, 512, (g, W) => {
    const n = 4, s = W / n; g.fillStyle = '#fff'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 40 + rand() * 50; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6); }
  }, false);
  const wallMat = (w, h) => {
    const m = new THREE.MeshStandardMaterial({ map: tileMap.clone(), roughnessMap: tileRough.clone(), roughness: 1 });
    for (const t of [m.map, m.roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w / 1.2, h / 1.2); t.needsUpdate = true; }
    return m;
  };
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(RW, RH), wallMat(RW, RH));
  backWall.position.set(0, RH / 2, ZB); backWall.receiveShadow = true; room.add(backWall);
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ZF - ZB, RH), wallMat(ZF - ZB, RH));
    w.rotation.y = -s * Math.PI / 2; w.position.set(s * RW / 2, RH / 2, (ZB + ZF) / 2); w.receiveShadow = true; room.add(w);
  }
  // Polished epoxy floor: a real mirror (Reflector) under a glossy, slightly transparent epoxy layer.
  // shortcut: the Reflector re-renders the scene at half resolution; drop it if a school laptop stutters.
  const floorGeo = new THREE.PlaneGeometry(RW, ZF - ZB);
  const mirror = new Reflector(floorGeo, { color: 0x9aa4a8, textureWidth: innerWidth * 0.5, textureHeight: innerHeight * 0.5, multisample: 0 });
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, 0, (ZB + ZF) / 2); room.add(mirror);
  const floorMap = canvasTex(512, 512, (g, W) => {
    g.fillStyle = '#cfd6d9'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 300; i++) { const v = 190 + rand() * 40; g.fillStyle = `rgba(${v},${v + 6},${v + 9},0.25)`; g.beginPath(); g.arc(rand() * W, rand() * W, 4 + rand() * 30, 0, 7); g.fill(); }
  });
  floorMap.wrapS = floorMap.wrapT = THREE.RepeatWrapping; floorMap.repeat.set(3, 4);
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshPhysicalMaterial({ map: floorMap, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.002, (ZB + ZF) / 2); floor.receiveShadow = true; room.add(floor);
  // Ceiling with 0.6 m acoustic grid.
  const ceilMap = canvasTex(256, 256, (g, W) => { g.fillStyle = '#e9eef0'; g.fillRect(0, 0, W, W); g.strokeStyle = '#b8c0c4'; g.lineWidth = 6; g.strokeRect(0, 0, W, W); });
  ceilMap.wrapS = ceilMap.wrapT = THREE.RepeatWrapping; ceilMap.repeat.set(RW / 0.6, (ZF - ZB) / 0.6);
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(RW, ZF - ZB), new THREE.MeshStandardMaterial({ map: ceilMap, roughness: 0.9 }));
  ceiling.rotation.x = Math.PI / 2; ceiling.position.set(0, RH, (ZB + ZF) / 2); room.add(ceiling);
  // Skirting (coved base) to seat the walls on the floor.
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0xaab3b7, roughness: 0.4 });
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(RW, 0.1, 0.02), skirtMat); skirt.position.set(0, 0.05, ZB + 0.01); room.add(skirt);

  // ---------- lighting ----------
  const COLD = 0xe8f1f5;
  const panelMat = () => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: COLD, emissiveIntensity: 4 });
  const panels = [];
  for (const z of [-2.1, 0.5, 3.0]) for (const x of [-1.6, 1.6]) {
    const mat = panelMat();
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), mat);
    mesh.rotation.x = Math.PI / 2; mesh.position.set(x, RH - 0.005, z); room.add(mesh);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.02, 0.68), skirtMat); trim.position.set(x, RH - 0.002, z); room.add(trim);
    const light = new THREE.RectAreaLight(COLD, 5, 1.2, 0.6);
    light.position.set(x, RH - 0.01, z); light.lookAt(x, 0, z); scene.add(light);
    panels.push({ mat, light });
  }
  const flicker = panels[0]; // front-left panel above the shelf
  const key = new THREE.SpotLight(0xf2f8fb, 60, 12, 0.55, 0.85, 2);
  key.position.set(0.4, 2.8, 1.2); key.target.position.set(0, 1.2, ZB);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x9aa4a8, 0.2));

  // ---------- materials ----------
  const brushed = canvasTex(512, 512, (g, W) => {
    g.fillStyle = '#888'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 2500; i++) { const v = 100 + rand() * 90; g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.fillRect(rand() * W, rand() * W, 30 + rand() * 160, 1); }
  }, false);
  brushed.wrapS = brushed.wrapT = THREE.RepeatWrapping;
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xd4d8db, metalness: 1, roughness: 0.3, roughnessMap: brushed, anisotropy: 0.5, envMap: envTex, envMapIntensity: 1.0 });
  const whitePlastic = new THREE.MeshPhysicalMaterial({ color: 0xeef1f2, roughness: 0.45, clearcoat: 0.4 });
  const acrylic = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.01, roughness: 0.04, ior: 1.49, clearcoat: 1, clearcoatRoughness: 0.03, envMap: envTex, envMapIntensity: 0.6 });
  const darkGlass = new THREE.MeshPhysicalMaterial({ color: 0xd9eef2, transmission: 0.95, roughness: 0.05, thickness: 0.02, envMap: envTex, envMapIntensity: 0.8 });
  const fur = new THREE.MeshPhysicalMaterial({
    color: 0xe6ddd7, roughness: 0.82, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xffffff),
    bumpMap: canvasTex(256, 256, (g, W) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, W, W);
      for (let i = 0; i < 6000; i++) { const v = rand() * 255; g.strokeStyle = `rgba(${v},${v},${v},0.5)`; const x = rand() * W, y = rand() * W; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand() * 2 - 1, y + 4 + rand() * 6); g.stroke(); }
    }, false), bumpScale: 2,
  });
  const skin = new THREE.MeshPhysicalMaterial({ color: 0xeda3a3, roughness: 0.5, sheen: 0.6, sheenColor: new THREE.Color(0xffd0d0) });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: 0x3a0007, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0 });
  const organMat = (base, vein, seed, extra = {}) => {
    const { map, bump } = veinTextures(base, vein, seed);
    return new THREE.MeshPhysicalMaterial({ map, bumpMap: bump, bumpScale: 3, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.4, sheenColor: new THREE.Color(0xff5050), emissive: 0x2a0004, ...extra });
  };
  const M = {
    heart: organMat('#8e1420', '#3a0828', 11),
    vessel: organMat('#9a3442', '#5a0c1c', 12, { side: THREE.DoubleSide }),
    atrium: organMat('#5a0f22', '#2a0418', 13),
    kidney: organMat('#5c1018', '#2a0412', 14),
    ear: organMat('#e7b8a6', '#b0606a', 15, { emissive: 0x200806, clearcoat: 0.7, roughness: 0.38 }),
    liver: organMat('#4a1410', '#1e0406', 16),
    lung: organMat('#d07c86', '#8a2a40', 17, { roughness: 0.5, clearcoat: 0.6, bumpScale: 6 }),
    tissue: organMat('#a8323e', '#5a0a1c', 18),
    tube: new THREE.MeshPhysicalMaterial({ color: 0x7a0a12, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 }),
  };

  // ---------- organ builders (rat units: body length ~1.1, organ base at y = 0) ----------
  function buildHeart() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const geo = warp(new THREE.SphereGeometry(0.22, 56, 40), (v) => {
      const t = 1 - (v.y / 0.22 + 1) / 2;                      // 0 at the base (vessels), 1 at the apex
      const w = 0.32 + 0.68 * Math.sin(Math.min(1, (1 - t) * 1.35) * Math.PI / 2);
      v.x *= w * 1.1; v.z *= w * 0.85; v.x += t * t * 0.07; v.y *= -1.3;   // apex points up
      v.x += 0.02 * Math.sin(v.z * 20) * (1 - t);              // left/right ventricle groove
    });
    displace(geo, 0.018, 7, 3);
    const h = new THREE.Mesh(geo, M.heart); h.position.y = 0.26; body.add(h);
    for (const [x, z, s] of [[-0.12, 0.05, 1], [0.13, -0.02, 0.85]]) { // atria lumps near the base
      const a = new THREE.Mesh(displace(new THREE.SphereGeometry(0.09 * s, 24, 16), 0.015, 9, x * 10), M.atrium);
      a.position.set(x, 0.1, z); a.scale.set(1, 0.8, 1.1); body.add(a);
    }
    // Great vessels sprout out of the side and arch back down into the tissue ring.
    const vessel = (pts, r0, r1) => body.add(new THREE.Mesh(taperTube(pts.map((p) => new THREE.Vector3(...p)), r0, r1, 32, 12), M.vessel));
    vessel([[0.02, 0.12, 0.05], [0.12, 0.18, 0.12], [0.24, 0.16, 0.08], [0.28, 0.04, 0.0]], 0.055, 0.045); // aorta
    vessel([[-0.04, 0.16, 0.1], [-0.16, 0.22, 0.14], [-0.26, 0.14, 0.12]], 0.045, 0.035);                  // pulmonary trunk
    vessel([[0.1, 0.1, -0.1], [0.2, 0.2, -0.16], [0.3, 0.26, -0.12]], 0.032, 0.025);                       // vena cava (cut end)
    g.userData.update = (t, ph) => { const s = 1 + 0.085 * beat(ph); body.scale.set(s, 1 + 0.06 * beat(ph), s); };
    return g;
  }
  function buildKidney() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const geo = warp(new THREE.SphereGeometry(0.2, 48, 32), (v) => {
      v.y *= 1.45; v.x *= 0.85; v.z *= 0.62;
      if (v.x < 0) v.x += 0.11 * Math.exp(-(v.y * v.y) / 0.012) * (-v.x / 0.17); // hilum indentation
    });
    displace(geo, 0.012, 6, 5);
    const k = new THREE.Mesh(geo, M.kidney); k.position.y = 0.3; k.rotation.z = 0.25; body.add(k);
    for (const [y, r] of [[0.32, 0.03], [0.26, 0.026]]) // renal artery/vein running down into the base
      body.add(new THREE.Mesh(taperTube([new THREE.Vector3(-0.08, y, 0), new THREE.Vector3(-0.17, y - 0.06, 0.03), new THREE.Vector3(-0.15, 0.02, 0.02)], r, r * 0.8, 24, 10), M.vessel));
    g.userData.update = (t) => { const s = 1 + 0.03 * Math.sin(t * 1.6); body.scale.set(s, s, s); };
    return g;
  }
  function buildEar() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const V = (x, y) => new THREE.Vector3(x - 0.16, y, 0);
    const rim = [V(0.07, 0.2), V(0.03, 0.42), V(0.12, 0.56), V(0.26, 0.54), V(0.33, 0.4), V(0.3, 0.22), V(0.22, 0.1), V(0.16, 0.02)];
    body.add(new THREE.Mesh(taperTube(rim, 0.032, 0.045, 60, 12), M.ear)); // helix
    const shape = new THREE.Shape(); // concha: the bowl inside the rim
    shape.moveTo(0.07 - 0.16, 0.18); [[0.06, 0.4], [0.13, 0.52], [0.25, 0.5], [0.3, 0.38], [0.27, 0.2], [0.18, 0.08]].forEach(([x, y]) => shape.lineTo(x - 0.16, y));
    const bowl = warp(new THREE.ExtrudeGeometry(shape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 8 }), (v) => {
      const d = Math.hypot(v.x - 0.02, v.y - 0.3) / 0.22; v.z -= 0.06 * Math.max(0, 1 - d * d);
    });
    bowl.translate(0, 0, -0.02); body.add(new THREE.Mesh(bowl, M.ear));
    body.add(new THREE.Mesh(taperTube([V(0.13, 0.12), V(0.17, 0.28), V(0.2, 0.42), V(0.14, 0.48)], 0.024, 0.015, 30, 10), M.ear)); // antihelix
    const lobe = new THREE.Mesh(displace(new THREE.SphereGeometry(0.07, 20, 16), 0.01, 10, 9), M.ear); lobe.position.copy(V(0.13, 0.05)); lobe.scale.z = 0.6; body.add(lobe);
    const tragus = new THREE.Mesh(new THREE.SphereGeometry(0.035, 16, 12), M.ear); tragus.position.copy(V(0.06, 0.22)).setZ(0.02); body.add(tragus);
    g.userData.update = (t) => { body.rotation.z = 0.02 * Math.sin(t * 0.9); };
    return g;
  }
  function buildLiver() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const geo = warp(new THREE.SphereGeometry(0.2, 48, 32), (v) => {
      v.x *= 1.6; v.z *= 1.05; v.y *= 0.85;
      const e = Math.max(0, v.x / 0.32); v.y *= 1 - 0.75 * e;         // thin sharp lobe edge
      v.y += 0.04 * Math.cos(v.x * 6);
    });
    displace(geo, 0.012, 5, 7);
    const l = new THREE.Mesh(geo, M.liver); l.position.y = 0.13; body.add(l);
    g.userData.update = (t) => { const s = 1 + 0.02 * Math.sin(t * 1.2); body.scale.set(s, s, s); };
    return g;
  }
  function buildLung() {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const geo = warp(new THREE.SphereGeometry(0.2, 48, 32), (v) => {
      const t = (v.y / 0.2 + 1) / 2; const w = 1 - 0.55 * t * t;    // tapers to the apex
      v.x *= w; v.z *= w * 0.75; v.y *= 1.5;
      if (v.x < 0) v.x *= 0.7;                                        // flat medial side
    });
    displace(geo, 0.02, 14, 9);
    const l = new THREE.Mesh(geo, M.lung); l.position.y = 0.27; body.add(l);
    g.userData.update = (t) => { const b = Math.sin(t * Math.PI * 2 / 3.6) * 0.5 + 0.5; body.scale.set(1 + 0.07 * b, 1 + 0.04 * b, 1 + 0.07 * b); };
    return g;
  }
  // 70 bpm "lub-dub" envelope for a phase in [0, 1).
  const beat = (ph) => Math.exp(-((ph - 0.02) ** 2) / 0.0012) + 0.6 * Math.exp(-((ph - 0.2) ** 2) / 0.0012);
  const builders = { heart: buildHeart, kidney: buildKidney, ear: buildEar, liver: buildLiver, lung: buildLung };

  // ---------- rat ----------
  const RAT_SCALE = 0.26;
  function buildRat(type, pose) {
    const rat = new THREE.Group();
    const bodyGeo = warp(new THREE.SphereGeometry(0.5, 40, 28), (v) => {
      v.x *= 0.62; v.y *= 0.52; v.z *= 1.1;
      const f = Math.max(0, v.z / 0.55); v.x *= 1 - 0.3 * f; v.y *= 1 - 0.28 * f; // narrower toward the shoulders
      v.y += 0.04 * Math.max(0, -v.z / 0.55);                                    // high haunches
    });
    const body = new THREE.Mesh(bodyGeo, fur); body.position.y = 0.3; rat.add(body);
    const head = new THREE.Group(); head.position.set(0, 0.36, 0.5); rat.add(head);
    const skull = new THREE.Mesh(warp(new THREE.SphereGeometry(0.2, 32, 24), (v) => {
      v.z *= 1.45; const f = Math.max(0, v.z / 0.29); v.x *= 1 - 0.62 * f; v.y *= 1 - 0.5 * f; v.y -= 0.05 * f;
    }), fur);
    skull.position.z = 0.15; head.add(skull);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), skin); nose.position.set(0, -0.04, 0.44); head.add(nose);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 14, 10), eyeMat); eye.position.set(s * 0.1, 0.05, 0.25); head.add(eye);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), skin); ear.scale.set(0.85, 1, 0.18);
      ear.position.set(s * 0.13, 0.15, 0.1); ear.rotation.set(-0.3, s * 0.5, s * 0.3); head.add(ear);
      for (const z of [0.38, -0.35]) {
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), skin); paw.scale.set(0.8, 0.4, 1.3);
        paw.position.set(s * 0.2, 0.025, z); rat.add(paw);
      }
    }
    const curl = pose.curl;
    const tail = new THREE.Mesh(taperTube([
      new THREE.Vector3(0, 0.2, -0.55), new THREE.Vector3(0.05 * curl, 0.05, -0.85),
      new THREE.Vector3(0.35 * curl, 0.03, -1.1), new THREE.Vector3(0.7 * curl, 0.03, -1.05), new THREE.Vector3(0.9 * curl, 0.03, -0.8),
    ], 0.055, 0.012, 50, 8), skin);
    rat.add(tail);
    // Organ growing out of the back: raw tissue ring + organ + blood seepage decal on the fur.
    const mount = new THREE.Group(); mount.position.set(0, 0.54, -0.08); rat.add(mount);
    const ring = new THREE.Mesh(displace(new THREE.TorusGeometry(0.16, 0.05, 16, 48), 0.025, 9, pose.seed), M.tissue);
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.0; mount.add(ring);
    const organ = builders[type](); organ.position.y = 0.0; mount.add(organ);
    rat.updateMatrixWorld(true);
    const decalGeo = new DecalGeometry(body, new THREE.Vector3(0, 0.54, -0.08), new THREE.Euler(-Math.PI / 2, 0, rand() * 6.28), new THREE.Vector3(0.85, 0.85, 0.5));
    decalGeo.applyMatrix4(body.matrixWorld.clone().invert());
    const blood = new THREE.Mesh(decalGeo, new THREE.MeshPhysicalMaterial({
      // alphaTest, not transparent: transparent objects draw after the acrylic, whose depth would hide them
      map: bloodTexture(pose.seed), alphaTest: 0.3, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.04,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    }));
    body.add(blood);
    rat.traverse((o) => { if (o.isMesh) { o.castShadow = o !== blood; o.receiveShadow = true; } });
    rat.scale.setScalar(RAT_SCALE);
    // Animation: breathing, occasional head twitches.
    let twitchAt = rr(1, 5), twitchEnd = 0, yaw = 0, pitch = 0, tYaw = 0, tPitch = 0;
    rat.userData.update = (t, dt, ph) => {
      const br = Math.sin(t * pose.breath + pose.seed);
      body.scale.set(1 + 0.025 * br, 1 + 0.035 * br, 1);
      if (t > twitchAt) { tYaw = pose.yaw + rr(-0.5, 0.5); tPitch = rr(-0.3, 0.25); twitchEnd = t + rr(0.3, 1.2); twitchAt = t + rr(1.5, 6); }
      if (t > twitchEnd) { tYaw = pose.yaw; tPitch = pose.pitch; }
      const k = 1 - Math.exp(-dt * 18);
      yaw += (tYaw - yaw) * k; pitch += (tPitch - pitch) * k;
      head.rotation.set(pitch + 0.02 * Math.sin(t * 9 + pose.seed), yaw, 0); // nose sniff
      organ.userData.update(t, ph);
    };
    rat.userData.organ = organ;
    return rat;
  }

  // ---------- shelving unit ----------
  const UW = 4.2, UD = 0.56, UZ = ZB + UD / 2 + 0.02;   // unit centre z
  const levels = [0.32, 1.02, 1.72], TOP = 2.42;
  const unit = new THREE.Group(); scene.add(unit);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, TOP + 0.08, 0.045), steel);
    post.position.set(sx * (UW / 2 - 0.022), (TOP + 0.08) / 2, UZ + sz * (UD / 2 - 0.022)); post.castShadow = post.receiveShadow = true; unit.add(post);
  }
  const back = new THREE.Mesh(new THREE.BoxGeometry(UW, TOP + 0.08, 0.012), steel); back.position.set(0, (TOP + 0.08) / 2, ZB + 0.02); back.receiveShadow = true; unit.add(back);
  const stripMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xdff4ff, emissiveIntensity: 1.2 });
  for (const y of [...levels, TOP]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(UW, 0.025, UD), steel); board.position.set(0, y, UZ); board.castShadow = board.receiveShadow = true; unit.add(board);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(UW, 0.06, 0.012), steel); lip.position.set(0, y - 0.018, UZ + UD / 2); lip.castShadow = true; unit.add(lip);
    if (y > levels[0]) { // LED strip under each board lights the shelf below it
      const strip = new THREE.Mesh(new THREE.BoxGeometry(UW - 0.2, 0.008, 0.03), stripMat); strip.position.set(0, y - 0.017, UZ + 0.24); unit.add(strip);
      const l = new THREE.RectAreaLight(0xdff4ff, 1.6, UW - 0.2, 0.05); l.position.set(0, y - 0.022, UZ + 0.22); l.lookAt(0, y - 1, UZ + 0.05); scene.add(l);
    }
  }

  // ---------- enclosures (4–5 per shelf) ----------
  const EW = 0.74, EH = 0.42, ED = 0.46;
  const plan = [ // bottom → top; the hero heart is the middle shelf, centre slot
    ['liver', 'heart', 'ear', 'kidney', 'lung'],
    ['kidney', 'ear', 'heart', 'lung', 'heart'],
    ['heart', 'kidney', 'liver', 'ear'],
  ];
  const codes = { heart: 'CARDIAC', kidney: 'RENAL', ear: 'AURICLE', liver: 'HEPATIC', lung: 'PULMO' };
  const rats = [], leds = [];
  let hero = null, specimen = 1;
  const lidMat = new THREE.MeshStandardMaterial({ color: 0xa9b2b7, roughness: 0.75 });
  const bagMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f8fa, roughness: 0.15, clearcoat: 1, transparent: true, opacity: 0.35, depthWrite: false });
  const fluidMat = new THREE.MeshPhysicalMaterial({ color: 0x6e0710, roughness: 0.1, clearcoat: 1 });
  const hookMat = new THREE.MeshStandardMaterial({ color: 0x999999, metalness: 1, roughness: 0.3 });
  plan.forEach((row, li) => {
    const y0 = levels[li] + 0.0125, n = row.length, gap = (UW - 0.2) / n;
    row.forEach((type, i) => {
      const box = new THREE.Group();
      box.position.set(-UW / 2 + 0.1 + gap * (i + 0.5), y0, UZ + 0.03);
      unit.add(box);
      const shell = new THREE.Mesh(new THREE.BoxGeometry(EW, EH, ED), acrylic); shell.position.y = EH / 2; box.add(shell);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(EW + 0.02, 0.025, ED + 0.02), lidMat); lid.position.y = EH + 0.012; lid.castShadow = true; box.add(lid);
      const filter = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.012, 24), whitePlastic); filter.position.set(0.18, EH + 0.03, 0); box.add(filter);
      // Rat pose: position, facing and personality vary per enclosure.
      const seed = li * 10 + i + 1;
      const pose = { yaw: rr(-0.4, 0.4), pitch: rr(-0.15, 0.1), curl: rand() < 0.5 ? -1 : 1, breath: rr(5, 7.5), seed };
      const isHero = li === 1 && i === 2;
      const facing = isHero ? 0.5 : rr(-1, 1) * 1.1 + (rand() < 0.5 ? 0 : Math.PI) * 0.25;
      const rx = isHero ? 0 : rr(-0.12, 0.12), rz = rr(-0.04, 0.06);
      // Bedding with stains under the organ.
      const bed = new THREE.Mesh(new THREE.BoxGeometry(EW - 0.02, 0.035, ED - 0.02), new THREE.MeshStandardMaterial({ map: beddingTexture([[(rx + EW / 2) / EW, (rz + ED / 2) / ED, 1], [rand(), rand(), 0.6]]), roughness: 0.95 }));
      bed.position.y = 0.018; bed.receiveShadow = true; box.add(bed);
      const rat = buildRat(type, pose);
      rat.position.set(rx, 0.035, rz); rat.rotation.y = facing;
      if (type === 'ear') rat.userData.organ.rotation.y = -facing + rr(-0.3, 0.3); // keep the ear's profile toward the room
      box.add(rat); rats.push(rat);
      if (isHero) hero = { rat, box, type };
      // Drip bag above, hanging from the board above, with IV line into the organ base.
      rat.updateMatrixWorld(true);
      const organBase = new THREE.Vector3(0, 0.56, -0.08).applyMatrix4(rat.matrix);
      const side = organBase.x > 0 ? -1 : 1, bx = organBase.x + side * 0.2; // bag hangs beside the organ, not above it
      organBase.x += side * 0.05; organBase.z -= 0.02;                     // line enters the tissue ring's side
      const bagY = (li < 2 ? levels[li + 1] : TOP) - y0 - 0.15;
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.13, 0.018), bagMat); bag.position.set(bx, bagY, -0.14); box.add(bag);
      const fluid = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.075, 0.012), fluidMat); fluid.position.set(bx, bagY - 0.022, -0.14); box.add(fluid);
      const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.08), hookMat); hook.position.set(bx, bagY + 0.105, -0.14); box.add(hook);
      const tube = new THREE.Mesh(taperTube([
        new THREE.Vector3(bx, bagY - 0.075, -0.14), new THREE.Vector3(bx, EH + 0.02, -0.12),
        new THREE.Vector3((bx + organBase.x) / 2, EH - 0.05, (organBase.z - 0.12) / 2), organBase,
      ], 0.0045, 0.0045, 40, 6), M.tube);
      box.add(tube);
      // Label plate + LEDs on the shelf lip.
      const code = type === 'liver' && specimen % 2 ? 'SPECIMEN K-07' : `${codes[type]}-0${(specimen % 9) + 1}`;
      const label = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.055), new THREE.MeshStandardMaterial({ map: labelTexture(code, `DAY ${20 + Math.floor(rand() * 60)}  37.${Math.floor(rand() * 9)}°C`), roughness: 0.4 }));
      label.position.set(-0.05, -0.03, ED / 2 + 0.006 + (UD / 2 - 0.03 - ED / 2)); box.add(label);
      for (const [k, color] of [[0, 0x30ff60], [1, rand() < 0.4 ? 0xffaa20 : 0x30ff60]]) {
        const m = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: 6 });
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.007, 10, 8), m); led.position.set(0.1 + k * 0.025, -0.03, label.position.z + 0.003); box.add(led);
        leds.push({ m, rate: rr(0.4, 1.6), off: rand() * 6, blink: k === 1 && rand() < 0.6 });
      }
      specimen++;
    });
  });

  // ---------- props at the edges ----------
  const props = new THREE.Group(); scene.add(props);
  const add = (geo, mat, x, y, z, parent = props) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const cabinetWhite = new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.4 });
  const glowWhite = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xeaf6ff, emissiveIntensity: 2.5 });
  // Left: biosafety cabinet against the back wall, stainless counter with sink along the left wall.
  const bsc = new THREE.Group(); bsc.position.set(-RW / 2 + 0.66, 0, ZB + 0.4); props.add(bsc);
  add(new THREE.BoxGeometry(1.1, 0.8, 0.7), cabinetWhite, 0, 0.4, 0, bsc);
  add(new THREE.BoxGeometry(1.14, 0.03, 0.74), steel, 0, 0.815, 0, bsc);
  add(new THREE.BoxGeometry(1.1, 0.55, 0.75), cabinetWhite, 0, 1.78, -0.02, bsc);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.85, 0.7), cabinetWhite, sx * 0.525, 1.25, 0, bsc);
  add(new THREE.BoxGeometry(1.0, 0.03, 0.6), glowWhite, 0, 1.49, -0.05, bsc).castShadow = false;
  const sash = add(new THREE.BoxGeometry(1.0, 0.6, 0.015), darkGlass, 0, 1.25, 0.33, bsc); sash.rotation.x = -0.12; sash.castShadow = false;
  add(new THREE.BoxGeometry(0.5, 0.12, 0.3), whitePlastic, -0.15, 0.89, -0.1, bsc);  // centrifuge-ish box on the work surface
  const left = new THREE.Group(); left.position.set(-RW / 2 + 0.33, 0, -1.0); props.add(left);
  add(new THREE.BoxGeometry(0.62, 0.86, 2.2), cabinetWhite, 0, 0.43, 0, left);
  add(new THREE.BoxGeometry(0.66, 0.04, 2.24), steel, 0, 0.88, 0, left);
  add(new THREE.BoxGeometry(0.42, 0.02, 0.5), new THREE.MeshStandardMaterial({ color: 0x4a5054, metalness: 1, roughness: 0.25 }), 0.02, 0.895, 0.3, left);
  left.add(new THREE.Mesh(taperTube([new THREE.Vector3(-0.22, 0.9, 0.3), new THREE.Vector3(-0.22, 1.2, 0.3), new THREE.Vector3(-0.1, 1.26, 0.3), new THREE.Vector3(-0.02, 1.12, 0.3)], 0.015, 0.012, 20, 8), steel));
  // Right: glass-front fridge against the back wall, counter along the right wall.
  const fridge = new THREE.Group(); fridge.position.set(RW / 2 - 0.5, 0, ZB + 0.38); props.add(fridge);
  add(new THREE.BoxGeometry(0.72, 1.95, 0.7), cabinetWhite, 0, 0.975, 0, fridge);
  add(new THREE.BoxGeometry(0.6, 1.6, 0.02), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xeaf6ff, emissiveIntensity: 0.8 }), 0, 1.0, 0.0, fridge).castShadow = false;
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xbfc7cb, roughness: 0.4 });
  const vialMats = [0x9c1820, 0x6b1a1a, 0xe8d36a, 0x7fb0d6].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.1, clearcoat: 1 }));
  for (let s = 0; s < 4; s++) {
    add(new THREE.BoxGeometry(0.6, 0.015, 0.3), shelfMat, 0, 0.35 + s * 0.38, 0.17, fridge);
    for (let k = 0; k < 7; k++) add(new THREE.CylinderGeometry(0.025, 0.025, rr(0.1, 0.2), 12), vialMats[Math.floor(rand() * 4)], -0.24 + k * 0.08, 0.43 + s * 0.38, 0.2, fridge);
  }
  add(new THREE.BoxGeometry(0.66, 1.7, 0.02), darkGlass, 0, 1.0, 0.36, fridge).castShadow = false;
  add(new THREE.BoxGeometry(0.02, 0.5, 0.03), steel, -0.28, 1.1, 0.39, fridge);
  const right = new THREE.Group(); right.position.set(RW / 2 - 0.33, 0, -1.0); props.add(right);
  add(new THREE.BoxGeometry(0.62, 0.86, 2.2), cabinetWhite, 0, 0.43, 0, right);
  add(new THREE.BoxGeometry(0.66, 0.04, 2.24), steel, 0, 0.88, 0, right);
  // ECG monitor on a wall arm between the unit and the fridge: canvas redrawn every frame, synced to the hero heart.
  const ecgCanvas = document.createElement('canvas'); ecgCanvas.width = 512; ecgCanvas.height = 320;
  const eg = ecgCanvas.getContext('2d'); eg.fillStyle = '#020806'; eg.fillRect(0, 0, 512, 320);
  const ecgTex = new THREE.CanvasTexture(ecgCanvas); ecgTex.colorSpace = THREE.SRGBColorSpace;
  const monitor = new THREE.Group(); monitor.position.set(UW / 2 + 0.36, 2.2, ZB + 0.2); monitor.rotation.y = -0.3; props.add(monitor);
  add(new THREE.BoxGeometry(0.05, 0.05, 0.22), steel, 0, 0, -0.1, monitor);
  add(new THREE.BoxGeometry(0.5, 0.34, 0.04), new THREE.MeshStandardMaterial({ color: 0x1b1e20, roughness: 0.5 }), 0, 0, 0, monitor);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.29), new THREE.MeshBasicMaterial({ map: ecgTex, color: new THREE.Color(1.6, 1.6, 1.6) }));
  screen.position.set(0, 0, 0.021); monitor.add(screen);
  let ecgX = 0;
  const ecgWave = (p) => 0.12 * Math.exp(-((p - 0.12) ** 2) / 0.0006) - 0.12 * Math.exp(-((p - 0.2) ** 2) / 0.00003)
    + 1.0 * Math.exp(-((p - 0.22) ** 2) / 0.00004) - 0.25 * Math.exp(-((p - 0.245) ** 2) / 0.00005) + 0.25 * Math.exp(-((p - 0.45) ** 2) / 0.002);
  function drawEcg(t, dt) {
    const speed = 160, x1 = ecgX + speed * dt, y = (tt) => 170 - 110 * ecgWave(((tt * 70 / 60) % 1 + 1) % 1);
    eg.fillStyle = '#020806'; eg.fillRect(Math.floor(ecgX) + 1, 40, Math.ceil(x1 - ecgX) + 14, 280); // erase ahead of the sweep
    eg.strokeStyle = '#3dff7a'; eg.lineWidth = 3; eg.beginPath(); eg.moveTo(ecgX, y(t - dt)); eg.lineTo(x1, y(t)); eg.stroke();
    ecgX = x1 >= 512 ? 0 : x1;
    eg.fillStyle = '#020806'; eg.fillRect(0, 0, 512, 40);
    eg.fillStyle = '#3dff7a'; eg.font = 'bold 26px monospace'; eg.fillText('HR 70', 14, 30);
    eg.fillStyle = '#5fd6ff'; eg.fillText('SpO2 98%', 180, 30); eg.fillStyle = '#ffd040'; eg.fillText('CARDIAC-03', 345, 30);
    ecgTex.needsUpdate = true;
  }

  // ---------- camera: slow 20 s push-in + handheld drift; beat 1 glides to the hero heart ----------
  camera.position.set(0, 1.45, 4.0);
  const look = new THREE.Vector3(0, 1.35, ZB);
  const shot = { from: null, start: 0, glide: false };
  hero.rat.updateMatrixWorld(true);
  const heroHeart = new THREE.Vector3(); hero.rat.userData.organ.getWorldPosition(heroHeart); heroHeart.y += 0.06;
  const closePos = heroHeart.clone().add(new THREE.Vector3(0.04, 0.06, 0.55));
  const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
  let time = 0;

  // ---------- audio ----------
  let disposed = false, hum = null, buzz = null, lastPh = 0;
  audio.ready((a) => { if (disposed) return; hum = a.hum(0.05); buzz = a.buzz(); });

  // ---------- flicker state ----------
  let flickNext = 3.5, flickEnd = 0;

  function update(dt, t) {
    time = t;
    const ph = (t * 70 / 60) % 1; // hero heart phase
    // Camera
    if (!shot.glide) {
      const k = ease(t / 20);
      camPos.set(0, 1.45 - 0.05 * k, 4.0 - 1.8 * k); camLook.copy(look);
    } else {
      const k = ease((t - shot.start) / 3.5);
      camPos.lerpVectors(shot.from.pos, closePos, k); camLook.lerpVectors(shot.from.look, heroHeart, k);
    }
    const drift = shot.glide ? 0.4 : 1;
    camera.position.copy(camPos).add(new THREE.Vector3(Math.sin(t * 0.63) * 0.012 + Math.sin(t * 1.7) * 0.003, Math.sin(t * 0.91 + 1) * 0.008, 0).multiplyScalar(drift));
    camera.lookAt(camLook.x + Math.sin(t * 0.47) * 0.01 * drift, camLook.y + Math.sin(t * 0.71) * 0.008 * drift, camLook.z);
    // Rats + organs (each rat's heart has its own phase offset; the hero is exactly on `ph`).
    rats.forEach((r, i) => r.userData.update(t, dt, r === hero.rat ? ph : (ph + i * 0.137) % 1));
    // LEDs
    for (const l of leds) l.m.emissiveIntensity = l.blink ? (Math.sin(t * l.rate * 6 + l.off) > 0.2 ? 6 : 0.3) : 6;
    // Flickering ceiling panel: steady, then an irregular burst of on/off.
    if (t > flickNext) { flickEnd = t + rr(0.4, 1.6); flickNext = flickEnd + rr(3, 9); }
    let f = 1;
    if (t < flickEnd) f = hash3(Math.floor(t * 17), 3, 1) > 0.45 ? (hash3(Math.floor(t * 31), 7, 2) > 0.7 ? 0.5 : 1) : 0.04;
    flicker.mat.emissiveIntensity = 4 * f; flicker.light.intensity = 5 * f;
    if (buzz) buzz.set(t < flickEnd ? (f > 0.5 ? 0.22 : 0.06) : 0.012);
    // Heartbeat thump synced to the hero heart (lub at 0.02, dub at 0.2).
    if (audio.ctx && !disposed) {
      const vol = shot.glide ? 1 : 0.45;
      if (lastPh < 0.02 && ph >= 0.02 || (lastPh > ph && ph >= 0.02)) audio.thump(vol);
      if (lastPh < 0.2 && ph >= 0.2) audio.thump(vol * 0.65);
    }
    lastPh = ph;
    drawEcg(t, dt);
  }

  function next() {
    if (shot.glide) return false;
    shot.glide = true; shot.start = time;
    shot.from = { pos: camPos.clone(), look: camLook.clone() };
    return true;
  }

  function dispose() {
    disposed = true;
    hum?.stop(); buzz?.stop();
    scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.isReflector) o.dispose();
      for (const m of [].concat(o.material || [])) {
        for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
        m.dispose();
      }
    });
    envTex.dispose();
  }

  return { scene, camera, update, next, dispose };
}
