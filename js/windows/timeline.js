import * as THREE from 'three';
import { makeRat, makePig } from '../lib/animals.js';
import { makeEar, makeKidney } from '../lib/organs.js';
import { rng } from '../lib/noise.js';

// Clicks 11–15: a DNA-helix timeline. Each rung is a milestone with a small 3D scene;
// the right half of the window is a "Photos" panel that shows the real photo from assets/photos/.

const GAP = 4.5;
// the single-file build embeds the photos in window.__PHOTOS; the dev version loads them from assets/photos/
export const photoURL = (name) => (window.__PHOTOS && window.__PHOTOS[name]) || `assets/photos/${name}`;
export const MILESTONES = [
  { year: '1997', what: 'The “ear mouse”', facts: ['ear-shaped cartilage', 'not a real ear'], photos: [['1997-ear-mouse.jpg', 'The real “ear mouse” — cartilage grown in an ear-shaped mold under its skin']], credit: 'Vacanti et al. (1997)' },
  { year: '2017', what: 'Mouse pancreas grown inside a rat', facts: ['370 days', 'blood sugar controlled in diabetic mice'], photos: [['2017-chimera-mouse.jpg', 'Real chimeric lab mouse — cells from two embryos mixed, the same trick used in 2017']], credit: 'Yamaguchi et al., Nature (2017)' },
  { year: '2023', what: 'Human-cell kidneys in pig embryos', facts: ['early-stage kidneys', 'Guangzhou, China'], photos: [['2023-pig.jpg', 'A domestic pig and her piglet — research moved from rats to pigs, which are big enough for human organs']], credit: 'Wang et al., Cell Stem Cell (2023)' },
  { year: '2025', what: 'Tim Andrews: gene-edited pig kidney', facts: ['<span class="days">0</span> days', '<span class="mavs"><span class="sw"></span>MAVS gene</span>'], photos: [['2025-mini-pig.jpg', 'A young miniature pig — gene-edited pigs like this are bred to supply kidneys for transplant']], credit: 'Mass General Brigham (2025) · UT Southwestern, Cell (2025)' },
  { year: 'TODAY', what: 'Ultra-clean pig farm, Virginia', facts: ['$75–100M', '~125 organs / year', 'FDA trials underway'], photos: [['today-pig-farm.jpg', 'A modern pig farm — organ farms raise pigs at a much larger, ultra-clean scale'], ['today-united-therapeutics.jpg', 'United Therapeutics — the company building organ pig farms']], credit: 'United Therapeutics · AP (2024)' },
];

function yearSprite(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.font = 'bold 120px "Bahnschrift","Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#5ff6e8'; g.shadowBlur = 24; g.fillStyle = '#e9fffd'; g.fillText(text, 256, 84);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
  s.scale.set(2.4, 0.75, 1);
  return s;
}

function plinth() {
  const g = new THREE.Group();
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.14, 48), new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, roughness: 0.05, transmission: 0.6, thickness: 0.2, metalness: 0 }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.025, 8, 64), new THREE.MeshBasicMaterial({ color: 0x5ff6e8, toneMapped: false }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.07;
  g.add(disk, ring);
  return g;
}

// A ball of embryo cells. Returns {group, setHuman(f)} where f = fraction of teal (human) cells.
function embryo(n = 160, radius = 0.6, seed = 3) {
  const r = rng(seed);
  const geo = new THREE.SphereGeometry(0.11, 12, 8);
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.3, transmission: 0.3, thickness: 0.2 });
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  const M = new THREE.Matrix4(), order = [];
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(radius * (0.75 + r() * 0.25));
    M.makeTranslation(v.x, v.y, v.z);
    mesh.setMatrixAt(i, M);
    order.push(i);
  }
  order.sort(() => r() - 0.5);
  const pink = new THREE.Color(0xf2b9b0), teal = new THREE.Color(0x29e5d0);
  const setHuman = (f) => { order.forEach((idx, k) => mesh.setColorAt(idx, k < f * n ? teal : pink)); mesh.instanceColor.needsUpdate = true; };
  setHuman(0);
  const g = new THREE.Group(); g.add(mesh);
  return { group: g, setHuman };
}

export function openTimeline(c) {
  const desk = c.sets.desktop;
  const mini = desk.miniScene(0x06131b, { fov: 38, env: 0.9 });
  const { scene, camera } = mini;
  const r = rng(12);

  // ---------- helix ----------
  const helix = new THREE.Group();
  const top = GAP * 4 + 3, bottom = -3;
  const ballGeo = new THREE.SphereGeometry(0.13, 16, 12);
  const strandMat = [new THREE.MeshPhysicalMaterial({ color: 0x29c5b5, roughness: 0.25, clearcoat: 1, emissive: 0x0b4a44 }), new THREE.MeshPhysicalMaterial({ color: 0x7ad7ff, roughness: 0.25, clearcoat: 1, emissive: 0x0b3048 })];
  const steps = 140;
  const strands = strandMat.map((m) => new THREE.InstancedMesh(ballGeo, m, steps));
  const rungGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 8);
  const rungs = new THREE.InstancedMesh(rungGeo, new THREE.MeshStandardMaterial({ color: 0xc8f4ff, roughness: 0.4, transparent: true, opacity: 0.55 }), steps / 2);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  for (let i = 0; i < steps; i++) {
    const y = bottom + (top - bottom) * (i / (steps - 1));
    const a = y * 0.9;
    const p1 = new THREE.Vector3(Math.cos(a) * 1.3, y, Math.sin(a) * 1.3);
    const p2 = new THREE.Vector3(-p1.x, y, -p1.z);
    strands[0].setMatrixAt(i, M.makeTranslation(p1.x, p1.y, p1.z));
    strands[1].setMatrixAt(i, M.makeTranslation(p2.x, p2.y, p2.z));
    if (i % 2 === 0) {
      Q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
      M.compose(new THREE.Vector3(0, y, 0), Q, new THREE.Vector3(1, 2.6, 1));
      rungs.setMatrixAt(i / 2, M);
    }
  }
  helix.add(...strands, rungs);
  // milestone rungs: gold bars + year labels
  const marks = MILESTONES.map((m, i) => {
    const y = i * GAP;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.8, 12), new THREE.MeshStandardMaterial({ color: 0xffd36a, emissive: 0xffa020, emissiveIntensity: 0.3, roughness: 0.3, metalness: 0.6 }));
    bar.rotation.z = Math.PI / 2; bar.rotation.y = -y * 0.9;
    bar.position.y = y;
    helix.add(bar);
    const label = yearSprite(m.year);
    label.position.set(-0.1, y + 0.95, 0.9);
    scene.add(label);
    return { bar, label };
  });
  scene.add(helix);

  // ---------- dioramas (x = 3.2, beside the helix) ----------
  const dio = MILESTONES.map((_, i) => {
    const g = new THREE.Group();
    g.position.set(3.2, i * GAP - 0.9, 0);
    g.add(plinth());
    scene.add(g);
    return g;
  });
  const updaters = [];

  // 1997: mouse with an ear on its back
  {
    const mouse = makeRat(3); mouse.scale.setScalar(5.2); mouse.position.y = 0.07; mouse.rotation.y = 0.9;
    const ear = makeEar({ seed: 4 }); ear.scale.setScalar(0.055); ear.position.copy(mouse.userData.back);
    mouse.add(ear);
    dio[0].add(mouse);
    updaters.push((t, dt) => { mouse.userData.update(t, dt); ear.userData.update(t); });
  }
  // 2017: rat with a glowing pancreas; islet cells fly to a diabetic mouse
  let islets;
  {
    const rat = makeRat(8); rat.scale.setScalar(6.5); rat.position.set(-0.35, 0.07, 0.1); rat.rotation.y = 0.6;
    const pan = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.32, 6, 16), new THREE.MeshStandardMaterial({ color: 0xffe2a0, emissive: 0xffb040, emissiveIntensity: 1.6 }));
    pan.rotation.z = Math.PI / 2; pan.position.set(-0.35, 0.95, 0.1);
    const mouse = makeRat(11); mouse.scale.setScalar(3.6); mouse.position.set(0.75, 0.07, 0.3); mouse.rotation.y = -1.4;
    dio[1].add(rat, pan, mouse);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.35, 1.0, 0.1), new THREE.Vector3(0.3, 1.9, 0.2), new THREE.Vector3(0.75, 0.5, 0.3));
    const n = 40, pts = new Float32Array(n * 3);
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    islets = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xffd080, size: 0.07, transparent: true, opacity: 0, toneMapped: false }));
    dio[1].add(islets);
    const P = new THREE.Vector3();
    updaters.push((t, dt) => {
      rat.userData.update(t, dt); mouse.userData.update(t, dt);
      for (let i = 0; i < n; i++) { curve.getPoint(((t * 0.35) + i / n) % 1, P); pts.set([P.x, P.y, P.z], i * 3); }
      pg.attributes.position.needsUpdate = true;
      pan.material.emissiveIntensity = 1.3 + 0.5 * Math.sin(t * 3);
    });
  }
  // 2023: pig embryo with a teal kidney bud; a rat turns into a pig
  let morph;
  {
    const emb = embryo(170, 0.55, 5); emb.group.position.set(-0.45, 0.85, 0.2); emb.setHuman(0);
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshStandardMaterial({ color: 0x29e5d0, emissive: 0x29e5d0, emissiveIntensity: 1.2 }));
    bud.scale.set(0.8, 1.2, 0.7); bud.position.set(-0.45, 0.85, 0.2);
    const rat = makeRat(14); rat.scale.setScalar(5.5); rat.position.set(0.55, 0.07, 0.25); rat.rotation.y = -0.7;
    const pig = makePig(2); pig.scale.setScalar(0); pig.position.set(0.55, 0.07, 0.25); pig.rotation.y = -0.7;
    const puffGeo = new THREE.BufferGeometry(); const pp = new Float32Array(120 * 3); const pv = [];
    for (let i = 0; i < 120; i++) { pv.push(new THREE.Vector3(r() - 0.5, r() * 0.8, r() - 0.5).normalize()); }
    puffGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    const puff = new THREE.Points(puffGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0 }));
    puff.position.set(0.55, 0.3, 0.25);
    dio[2].add(emb.group, bud, rat, pig, puff);
    morph = { rat, pig, puff, k: 0 };
    updaters.push((t, dt) => {
      rat.userData.update(t, dt); pig.userData.update(t);
      emb.group.rotation.y = t * 0.3;
      bud.material.emissiveIntensity = 1 + 0.4 * Math.sin(t * 2.5);
      const k = morph.k;
      rat.scale.setScalar(5.5 * Math.max(0, 1 - k * 2));
      pig.scale.setScalar(0.85 * Math.min(1, Math.max(0, (k - 0.35) / 0.65)) * (1 + 0.15 * Math.sin(Math.min(1, Math.max(0, (k - 0.35) / 0.65)) * Math.PI)));
      puff.material.opacity = k > 0 && k < 0.8 ? 0.9 * Math.sin(k / 0.8 * Math.PI) : 0;
      for (let i = 0; i < pv.length; i++) { const d = k * 1.2; pp.set([pv[i].x * d, pv[i].y * d, pv[i].z * d], i * 3); }
      puffGeo.attributes.position.needsUpdate = true;
    });
  }
  // 2025: patient with a glowing pig kidney; MAVS embryo
  let mavs;
  {
    const ghost = new THREE.MeshPhysicalMaterial({ color: 0x7ad7ff, transparent: true, opacity: 0.35, roughness: 0.2, emissive: 0x1a5a80, emissiveIntensity: 0.6, depthWrite: false });
    const body = new THREE.Group();
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.7, 8, 16), ghost); torso.rotation.z = Math.PI / 2;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 14), ghost); head.position.x = -0.68;
    const legs = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.7, 8, 16), ghost); legs.rotation.z = Math.PI / 2; legs.position.x = 0.85;
    body.add(torso, head, legs);
    body.position.set(-0.15, 0.55, -0.25); body.scale.setScalar(0.85);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.6), new THREE.MeshStandardMaterial({ color: 0xc9d6dc, metalness: 0.6, roughness: 0.3 }));
    slab.position.set(-0.1, 0.32, -0.25);
    const kid = makeKidney({ seed: 6, seg: 36 }); kid.scale.setScalar(0.17); kid.position.set(0.0, 0.5, -0.2);
    const kidGlow = new THREE.PointLight(0xff4060, 2, 1.5); kidGlow.position.set(0, 0.8, 0);
    const emb = embryo(150, 0.4, 9); emb.group.position.set(0.7, 0.75, 0.55);
    dio[3].add(slab, body, kid, kidGlow, emb.group);
    mavs = { emb, f: 0, days: 0 };
    updaters.push((t) => { kid.userData.update(t); kidGlow.intensity = 1.5 + Math.sin(t * 2.4); emb.group.rotation.y = t * 0.4; });
  }
  // today: the clean pig farm
  {
    const bld = new THREE.Group();
    const white = new THREE.MeshPhysicalMaterial({ color: 0xf4f7f8, roughness: 0.35 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 1.5), new THREE.MeshStandardMaterial({ color: 0xd8e2e6, roughness: 0.4 }));
    floor.position.y = 0.1;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 0.06), white); back.position.set(0, 0.5, -0.72);
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 1.5), white); sideL.position.set(-1.02, 0.5, 0);
    const sideR = sideL.clone(); sideR.position.x = 1.02;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.8), white); roof.position.set(0, 0.92, -0.4);
    bld.add(floor, back, sideL, sideR, roof);
    for (const x of [-0.35, 0.35]) { const wall = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 1.3), white); wall.position.set(x, 0.24, 0); bld.add(wall); }
    const pigs = [];
    for (let i = 0; i < 6; i++) {
      const p = makePig(20 + i); p.scale.setScalar(0.3); p.position.set(-0.7 + (i % 3) * 0.7, 0.13, -0.3 + Math.floor(i / 3) * 0.6); p.rotation.y = (i * 1.7) % 6;
      bld.add(p); pigs.push(p);
    }
    bld.position.y = 0.0;
    dio[4].add(bld);
    updaters.push((t) => pigs.forEach((p) => p.userData.update(t)));
  }

  const state = { level: 0, camY: 0 };
  const w = desk.open({
    id: 'timeline', title: 'Research — Timeline', rect: [4, 4, 92, 80], mini,
    html: `<div class="photo-panel"><div class="year"></div><div class="what"></div><div class="frame"></div><div class="facts"></div><div class="credit"></div></div>`,
  });
  w.body.style.right = '54%';
  const panel = w.$('.photo-panel');

  function showPanel(i) {
    const m = MILESTONES[i];
    panel.querySelector('.year').textContent = m.year;
    panel.querySelector('.what').textContent = m.what;
    panel.querySelector('.facts').innerHTML = m.facts.map((f) => `<span class="fact">${f}</span>`).join('');
    panel.querySelector('.credit').textContent = 'Source: ' + m.credit;
    const frame = panel.querySelector('.frame');
    frame.innerHTML = '';
    const token = (showPanel.token = (showPanel.token || 0) + 1);
    clearInterval(showPanel.timer);
    // try every photo for this milestone; show the ones that exist, cycling like a slideshow
    const loaded = [];
    let shown = -1, failed = 0;
    const showSlide = (k) => {
      if (!panel.isConnected) { clearInterval(showPanel.timer); return; }
      if (showPanel.token !== token || !loaded.length) return;
      shown = k % loaded.length;
      const [img, cap] = loaded[shown];
      const slide = document.createElement('div'); slide.className = 'slide';
      const blur = document.createElement('div'); blur.className = 'blur'; blur.style.backgroundImage = `url("${img.src}")`;
      const pic = img.cloneNode(); pic.alt = cap;
      slide.append(blur, pic);
      slide.insertAdjacentHTML('beforeend', `<div class="real">REAL PHOTO</div><div class="fname">${cap}</div>`);
      frame.querySelectorAll('.slide').forEach((o) => { o.classList.add('out'); setTimeout(() => o.remove(), 700); });
      frame.querySelector('.nophoto')?.remove();
      frame.appendChild(slide);
      c.audio.tick?.(0.6);
    };
    // the scientist "opens" the photo: a file icon appears, his cursor double-clicks it, the photo pops open
    function openFile(file, then) {
      const ic = document.createElement('div'); ic.className = 'file-icon';
      ic.innerHTML = `<div class="doc"><span>JPG</span></div><div class="nm">${file}</div>`;
      const cur = document.createElement('div'); cur.className = 'cursor'; cur.style.left = '88%'; cur.style.top = '90%';
      frame.append(ic, cur);
      requestAnimationFrame(() => requestAnimationFrame(() => { cur.style.left = '51%'; cur.style.top = '50%'; }));
      setTimeout(() => { if (showPanel.token !== token) return; ic.classList.add('sel'); c.audio.tick?.(0.8); }, 1050);
      setTimeout(() => { if (showPanel.token !== token) return; c.audio.tick?.(0.8); }, 1250);
      setTimeout(() => {
        if (showPanel.token !== token) return;
        ic.remove(); cur.remove(); then();
      }, 1450);
    }
    m.photos.forEach(([file, cap]) => {
      const img = new Image();
      img.onload = () => {
        if (showPanel.token !== token) return;
        loaded.push([img, cap]);
        if (loaded.length === 1) openFile(file, () => showSlide(0));
        if (loaded.length === 2) showPanel.timer = setInterval(() => { if (shown >= 0) showSlide(shown + 1); }, 4500);
      };
      img.onerror = () => {
        if (showPanel.token !== token) return;
        if (++failed === m.photos.length) frame.innerHTML = `<div class="nophoto">add photo:<br>assets/photos/${m.photos[0][0]}</div>`;
      };
      img.src = photoURL(file);
    });
    panel.animate([{ opacity: 0, transform: 'translateX(20px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' });
  }

  mini.update = (dt, t) => {
    helix.rotation.y = t * 0.25;
    for (const f of updaters) f(t, dt);
    dio.forEach((d, i) => { d.rotation.y = Math.sin(t * 0.3 + i) * 0.35; });
    marks.forEach((m, i) => { m.bar.material.emissiveIntensity = i === state.level ? 1.2 + 0.5 * Math.sin(t * 4) : 0.25; });
    islets.material.opacity = state.level === 1 ? 1 : 0;
    camera.position.set(2.0, state.camY + 1.2, 11.5);
    camera.lookAt(2.0, state.camY - 0.1, 0);
    if (mavs.lastF !== mavs.f) { mavs.emb.setHuman(mavs.f); mavs.lastF = mavs.f; }
    const days = w.$('.days');
    if (days) days.textContent = Math.round(mavs.days);
  };

  return {
    w,
    go(i) {
      state.level = i;
      c.tweenValue(state, 'camY', i * GAP, i === 0 ? 0.01 : 1.3, { ch: 'tl-cam' });
      c.audio.whoosh(0.5);
      showPanel(i);
      if (i === 2) c.tweenValue(morph, 'k', 1, 1.6, { delay: 2.2, ease: c.ease.inOut, done: () => c.audio.pop() });
      if (i === 3) {
        c.tweenValue(mavs, 'days', 271, 3.0, { ease: c.ease.out, delay: 0.4 });
        c.tweens.wait(3.8, () => {
          w.$('.mavs')?.classList.add('off');
          c.audio.tick(1.5);
          c.tweenValue(mavs, 'f', 0.85, 2.2);
        });
      }
    },
    mavs, morph,
  };
}
