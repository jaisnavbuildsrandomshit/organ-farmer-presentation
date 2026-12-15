import * as THREE from 'three';
import { rng } from '../lib/noise.js';

// Clicks 16–19: four windows in a 2 x 2 grid. Earlier ones stay, dimmed.
export const GRID = [[3, 3, 46, 40], [51, 3, 46, 40], [3, 45.5, 46, 40], [51, 45.5, 46, 40]];

function blockLabel(text, bg, fg = '#111') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 256, 128);
  g.fillStyle = fg; g.font = 'bold 54px "Bahnschrift","Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function person(color) {
  const g = new THREE.Group();
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.6, emissive: color, emissiveIntensity: 0.25 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.5, 6, 16), m); body.position.y = 0.45;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), m); head.position.y = 1.0;
  g.add(body, head);
  return g;
}

// ---------- 1. Access: the queue dissolves into one "ORDER" button ----------
export function openAccess(c) {
  const desk = c.sets.desktop;
  const mini = desk.miniScene(0x081a22);
  const queue = [];
  for (let i = 0; i < 14; i++) {
    const p = person(0x29c5b5);
    p.position.set(-2.6 + i * 0.42, 0, 1.2 - i * 0.55);
    mini.scene.add(p); queue.push(p);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: 0x0b2430, roughness: 0.6 }));
  floor.rotation.x = -Math.PI / 2; mini.scene.add(floor);
  mini.camera.position.set(-1.2, 3.4, 6.5); mini.camera.lookAt(0.6, 0.4, -2);
  const st = { k: 0 };
  mini.update = (dt, t) => {
    queue.forEach((p, i) => {
      const local = Math.min(1, Math.max(0, st.k * 14 - i * 0.8) / 2);
      p.scale.setScalar(1 - local);
      p.position.y = local * 1.5 + Math.sin(t * 3 + i) * 0.02;
      p.visible = local < 0.99;
    });
  };
  const w = desk.open({
    id: 'access', title: 'Order an organ', rect: GRID[0], mini,
    html: `<div class="label" style="left:4%;top:6%;font-size:1.6vw">1 · Access</div>
           <div class="tag" style="left:4%;top:17%">no more waiting list</div>
           <div class="order-btn">ORDER ORGAN</div>
           <div class="cursor" style="left:92%;top:92%"></div>`,
  });
  const btn = w.$('.order-btn'), cur = w.$('.cursor');
  c.tweenValue(st, 'k', 1, 2.2, { delay: 0.7, ease: c.ease.linear });
  c.tweens.wait(2.6, () => { btn.classList.add('show'); c.audio.pop(); });
  c.tweens.wait(3.0, () => { cur.style.left = '56%'; cur.style.top = '57%'; });
  c.tweens.wait(4.2, () => { btn.classList.add('press'); c.audio.chime([660, 990]); });
  c.tweens.wait(4.45, () => btn.classList.remove('press'));
  return w;
}

// ---------- 2. Your own cells: patient DNA + organ DNA lock together ----------
export function openOwnCells(c) {
  const desk = c.sets.desktop;
  const mini = desk.miniScene(0x081a22);
  const make = (color) => {
    const g = new THREE.Group();
    const m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, emissive: color, emissiveIntensity: 0.3 });
    const geo = new THREE.SphereGeometry(0.09, 12, 8);
    for (let i = 0; i < 26; i++) {
      const y = -2 + i * 0.16, a = y * 2.2;
      for (const s of [1, -1]) { const b = new THREE.Mesh(geo, m); b.position.set(Math.cos(a) * 0.45 * s, y, Math.sin(a) * 0.45 * s); g.add(b); }
    }
    return g;
  };
  const left = make(0x29c5b5), right = make(0x7ad7ff);
  const rungMat = new THREE.MeshBasicMaterial({ color: 0x334455, toneMapped: false });
  const rungs = new THREE.Group();
  for (let i = 0; i < 26; i += 2) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.035, 0.035), rungMat); r.position.y = -2 + i * 0.16; rungs.add(r); }
  mini.scene.add(left, right, rungs);
  mini.camera.position.set(0, 0, 6.2); mini.camera.lookAt(0, 0, 0);
  const st = { k: 0, lock: 0 };
  mini.update = (dt, t) => {
    left.position.x = -2.2 * (1 - st.k) - 0.0; right.position.x = 2.2 * (1 - st.k);
    left.rotation.y = t * 0.8; right.rotation.y = t * 0.8 + Math.PI / 2 * (1 - st.k);
    rungs.rotation.y = t * 0.8; rungs.visible = st.k > 0.95;
    rungMat.color.setRGB(0.2 + 0.0 * st.lock, 0.3 + 0.6 * st.lock, 0.3 + 0.1 * st.lock);
  };
  const w = desk.open({
    id: 'cells', title: 'Rejection test', rect: GRID[1], mini,
    html: `<div class="label" style="left:4%;top:6%;font-size:1.6vw">2 · Your own cells</div>
           <div class="label" style="left:8%;bottom:8%;color:#29c5b5">patient</div>
           <div class="label" style="right:8%;bottom:8%;color:#7ad7ff">organ</div>
           <div class="cross show" style="right:5%;top:7%">✕ rejection risk</div>
           <div class="check hide" style="left:4%;top:30%">✓ MATCH</div>`,
  });
  c.tweenValue(st, 'k', 1, 1.8, { delay: 0.5 });
  c.tweenValue(st, 'lock', 1, 0.5, { delay: 2.3, done: () => { c.audio.chime([880, 1320]); w.$('.check').classList.add('show'); const x = w.$('.cross'); x.classList.remove('show'); x.classList.add('hide'); } });
  return w;
}

// ---------- 3. Cost: dialysis years vs one organ, on a balance scale ----------
export function openCost(c) {
  const desk = c.sets.desktop;
  const mini = desk.miniScene(0x0b1a20, { env: 0.8 });
  const { scene, camera } = mini;
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc9a24a, metalness: 1, roughness: 0.3 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.6, 16), brass); post.position.y = 1.3;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.15, 32), brass); foot.position.y = 0.07;
  const beam = new THREE.Group(); beam.position.y = 2.6;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 0.12), brass); beam.add(bar);
  scene.add(post, foot, beam);
  const pans = [-1, 1].map((s) => {
    const g = new THREE.Group();
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 0.08, 32), brass); pan.position.y = -1.3;
    g.add(pan);
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * Math.PI * 2;
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.3, 4), brass);
      str.position.set(Math.cos(a) * 0.35, -0.65, Math.sin(a) * 0.35); str.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
      g.add(str);
    }
    scene.add(g);
    return { g, s };
  });
  const organBlock = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), [
    ...Array(4).fill(new THREE.MeshPhysicalMaterial({ color: 0xffd36a, metalness: 1, roughness: 0.25 })),
    new THREE.MeshPhysicalMaterial({ map: blockLabel('$1M', '#ffd36a'), metalness: 0.6, roughness: 0.3 }),
    new THREE.MeshPhysicalMaterial({ color: 0xffd36a, metalness: 1, roughness: 0.25 }),
  ]);
  organBlock.position.y = -1.3 + 0.49;
  pans[1].g.add(organBlock);
  const blockMat = [
    ...Array(4).fill(new THREE.MeshStandardMaterial({ color: 0x9aa6ad, roughness: 0.5 })),
    new THREE.MeshStandardMaterial({ map: blockLabel('$94k', '#c8d2d7'), roughness: 0.5 }),
    new THREE.MeshStandardMaterial({ color: 0x9aa6ad, roughness: 0.5 }),
  ];
  const blocks = [];
  for (let i = 0; i < 12; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.42), blockMat);
    b.visible = false; pans[0].g.add(b); blocks.push(b);
  }
  camera.position.set(0, 2.0, 7.2); camera.lookAt(0, 1.4, 0);
  const st = { n: 0, angle: -0.3, shown: 0 };
  let $year;
  mini.update = (dt) => {
    const n = Math.floor(st.n);
    const money = n * 94;
    const target = money >= 1000 ? 0.24 : -0.3 + 0.22 * (money / 1000);
    st.angle += (target - st.angle) * Math.min(1, dt * 5);
    beam.rotation.z = st.angle;
    for (const p of pans) {
      const x = p.s * 2.0;
      p.g.position.set(beam.position.x + Math.cos(st.angle) * x, beam.position.y + Math.sin(st.angle) * x, 0);
    }
    blocks.forEach((b, i) => {
      b.visible = i < n;
      const fall = Math.min(1, Math.max(0, (st.n - i) * 3));
      b.position.set(((i % 2) - 0.5) * 0.12, -1.3 + 0.14 + i * 0.205 + (1 - fall) * 1.5, 0);
    });
    if (n !== st.shown) { st.shown = n; if (n > 0) c.audio.tick(1.2); if ($year) $year.textContent = `Year ${n}`; if (money >= 1000 && n === 11) c.audio.chime([523, 784]); }
  };
  const w = desk.open({
    id: 'cost', title: 'Cost model', rect: GRID[2], mini,
    html: `<div class="label" style="left:4%;top:6%;font-size:1.6vw">3 · Cheaper long-term</div>
           <div class="big-num yr" style="left:4%;top:17%;font-size:2.6vw">Year 0</div>
           <div class="tag" style="left:4%;bottom:6%">dialysis ≈ $94k / year</div>
           <div class="tag" style="right:4%;bottom:6%">farmed organ ≈ $1M <i style="opacity:.65">(reported)</i></div>`,
  });
  $year = w.$('.yr');
  c.tweenValue(st, 'n', 11.99, 6.6, { delay: 0.6, ease: c.ease.linear });
  return w;
}

// ---------- 4. Black market: a shady alley, lit up by a legal delivery pod ----------
export function openBlackMarket(c) {
  const desk = c.sets.desktop;
  const mini = desk.miniScene(0x030405, { env: 0.08 });
  const { scene, camera } = mini;
  scene.fog = new THREE.FogExp2(0x050608, 0.12);
  const r = rng(77);
  const brick = new THREE.MeshStandardMaterial({ color: 0x2a1c18, roughness: 0.9 });
  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 14), brick); wallL.position.set(-1.8, 2.5, -4);
  const wallR = wallL.clone(); wallR.position.x = 1.8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4, 14), new THREE.MeshPhysicalMaterial({ color: 0x0a0b0d, roughness: 0.15, clearcoat: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = -4;
  scene.add(wallL, wallR, ground);
  for (let i = 0; i < 6; i++) { const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.5), new THREE.MeshStandardMaterial({ color: 0x3a3020, roughness: 0.9 })); box.position.set(-1.3 + r() * 0.3, 0.2 + (i % 2) * 0.4, -2 - i * 1.2); scene.add(box); }
  const cooler = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0xc9d1d4, roughness: 0.5 }));
  cooler.position.set(0.3, 0.2, -1.6); cooler.rotation.y = 0.4;
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.42), new THREE.MeshStandardMaterial({ color: 0xc1121f, roughness: 0.4 }));
  lid.position.set(0.3, 0.43, -1.6); lid.rotation.y = 0.4;
  scene.add(cooler, lid);
  const lamp = new THREE.PointLight(0xff9a3c, 3, 8, 1.5); lamp.position.set(1.2, 3.2, -1.5);
  scene.add(lamp, new THREE.AmbientLight(0x101820, 0.6));
  // the clean delivery pod
  const pod = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.4, 8, 20), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.15, clearcoat: 1, emissive: 0x9ff7ee, emissiveIntensity: 0.4 }));
  shell.rotation.z = Math.PI / 2;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 8, 32), new THREE.MeshBasicMaterial({ color: 0x5ff6e8, toneMapped: false }));
  band.rotation.y = Math.PI / 2;
  const podLight = new THREE.PointLight(0xdffcff, 0, 12, 1.2);
  pod.add(shell, band, podLight);
  pod.position.set(0, 5, -1.2);
  scene.add(pod);
  camera.position.set(0, 1.5, 3.2); camera.lookAt(0, 1.0, -2);
  const st = { pod: 0 };
  mini.update = (dt, t) => {
    lamp.intensity = (Math.random() < 0.06 ? 0.3 : 3) * (1 - st.pod * 0.7);
    pod.position.y = 5 - st.pod * 3.4 + Math.sin(t * 2) * 0.05 * st.pod;
    pod.rotation.y = t * 0.6;
    podLight.intensity = st.pod * 9;
  };
  const w = desk.open({
    id: 'black', title: 'Black market', rect: GRID[3], mini,
    html: `<div class="label" style="left:4%;top:6%;font-size:1.6vw">4 · Ends the black market</div>
           <div class="tag" style="left:4%;bottom:6%;border-color:#ff5f57">5–10% of kidney transplants involve trafficking <i style="opacity:.65">(WHO est.)</i></div>`,
  });
  c.tweenValue(st, 'pod', 1, 2.2, { delay: 1.4, ease: c.ease.out, done: () => c.audio.chime([784, 1175]) });
  c.tweens.wait(5.5, () => desk.close('black'));
  return w;
}
