import * as THREE from 'three';
import { holoCard, holoCanvas, text, icon, HOLO } from '../lib/holo.js';
import { makeHeart } from '../lib/organs.js';
import { labelTexture } from '../lib/textures.js';

// Act 3 props in the lab: hologram job badge, task/skill/job cards, and the
// DRUG vs HUMAN ORGAN pedestals. Everything starts hidden.

const CENTER = new THREE.Vector3(0, 0, 0.2);

function badgeFront(g, w, h) {
  // logo: pitchfork + DNA
  g.lineWidth = 7;
  g.beginPath(); g.moveTo(w / 2, h * 0.12); g.lineTo(w / 2, h * 0.45); g.stroke();
  for (const dx of [-36, -12, 12, 36]) { g.beginPath(); g.moveTo(w / 2 + dx, h * 0.12); g.lineTo(w / 2 + dx, h * 0.24); g.stroke(); }
  g.beginPath(); g.moveTo(w / 2 - 36, h * 0.24); g.lineTo(w / 2 + 36, h * 0.24); g.stroke();
  icon(g, 'dna', w / 2 + 110, h * 0.29, 110);
  text(g, 'ORGAN FARMER', w / 2, h * 0.62, 92);
  text(g, 'est. 2040s', w / 2, h * 0.82, 46, '600');
}

function listCard(title, rows) {
  return (g, w, h) => {
    text(g, title, w / 2, 70, 58);
    rows.forEach((r, i) => text(g, r, w / 2, 170 + i * 70, 40, '600'));
  };
}

function iconCard(name, label) {
  return (g, w, h) => {
    icon(g, name, w / 2, h * 0.4, h * 0.42);
    text(g, label, w / 2, h * 0.82, 40, 'bold');
  };
}

export function createAct3(scene) {
  const root = new THREE.Group();
  root.position.copy(CENTER);
  scene.add(root);

  // floor projector + light cone
  const projector = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.06, 48), new THREE.MeshStandardMaterial({ color: 0x2a3136, metalness: 0.8, roughness: 0.3 }));
  disc.position.y = 0.03;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.02, 8, 64), new THREE.MeshBasicMaterial({ color: HOLO, toneMapped: false }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.065;
  const coneMat = new THREE.MeshBasicMaterial({ color: HOLO, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.45, 1.4, 48, 1, true), coneMat);
  cone.position.y = 0.75;
  const light = new THREE.PointLight(0x5ff6e8, 0, 6);
  light.position.y = 1.4;
  projector.add(disc, ring, cone, light);
  root.add(projector);

  // badge: front + back (back swaps between Tasks / Skills / Education)
  const badge = new THREE.Group();
  badge.position.y = 1.7;
  const front = holoCard(1.7, 1.06, badgeFront, 768);
  front.material.side = THREE.FrontSide;
  const backTex = {
    tasks: holoCanvas(768, 480, listCard('DAILY TASKS', ['monitor organ growth', 'keep it sterile', 'care for the animals', 'hospital orders'])),
    skills: holoCanvas(768, 480, listCard('SKILLS', ['biology · genetics / CRISPR', 'veterinary care', 'data + AI', 'ethics'])),
    edu: holoCanvas(768, 480, listCard('EDUCATION', ['biotech or vet-science degree', '+ lab certification'])),
  };
  const back = holoCard(1.7, 1.06, () => {}, 768);
  back.material.map = backTex.tasks;
  back.material.side = THREE.FrontSide;
  back.rotation.y = Math.PI;
  badge.add(front, back);
  root.add(badge);

  // task icons (beat 23)
  const tasks = [['pulse', 'growth'], ['shield', 'sterile'], ['pig', 'animals'], ['clipboard', 'orders']].map(([n, l], i) => {
    const card = holoCard(0.62, 0.62, iconCard(n, l), 384);
    const a = [-1.5, -0.9, 0.9, 1.5][i];
    card.userData.home = new THREE.Vector3(a, [1.15, 2.3, 2.3, 1.15][i], 0.15);
    root.add(card);
    return card;
  });
  // skill icons orbiting (beat 24)
  const orbit = new THREE.Group(); orbit.position.y = 1.7; root.add(orbit);
  const skills = [['leaf', 'biology'], ['dna', 'CRISPR'], ['paw', 'vet care'], ['chip', 'data + AI'], ['scale', 'ethics']].map(([n, l], i) => {
    const card = holoCard(0.55, 0.55, iconCard(n, l), 384);
    const a = (i / 5) * Math.PI * 2;
    card.position.set(Math.cos(a) * 1.55, Math.sin(i * 1.7) * 0.35, Math.sin(a) * 1.55);
    orbit.add(card);
    return card;
  });
  // job cards (beat 25)
  const jobs = [['Animal Technician', '~$45–51k / year'], ['Research Veterinarian', 'pig-organ facility'], ['Barrier Technician', 'clean-room animal care']].map(([a, b], i) => {
    const card = holoCard(1.05, 0.5, (g, w, h) => { text(g, 'CLOSEST JOB TODAY', w / 2, 46, 26, '600'); text(g, a, w / 2, h * 0.5, 44); text(g, b, w / 2, h * 0.78, 32, '600'); }, 512);
    card.userData.home = new THREE.Vector3((i - 1) * 1.15, 0.75, 0.35);
    root.add(card);
    return card;
  });
  const cap = holoCard(0.5, 0.5, iconCard('cap', 'degree'), 384);
  cap.position.set(1.25, 2.3, 0.1);
  root.add(cap);

  // pedestals (beat 26)
  const pedestals = [['DRUG', 0x29c5b5, 'FDA: BIOLOGIC'], ['HUMAN ORGAN', 0xd0141f, 'NOTA 1984']].map(([label, color, sub], i) => {
    const g = new THREE.Group();
    const stone = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.1, 1.0), new THREE.MeshPhysicalMaterial({ color: 0xe9ecee, roughness: 0.35, clearcoat: 0.6 }));
    stone.position.y = 0.55; stone.castShadow = true;
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.08, 1.1), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4 }));
    top.position.y = 1.14;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.24), new THREE.MeshBasicMaterial({ map: labelTexture(label, sub), toneMapped: false }));
    plate.position.set(0, 0.7, 0.505);
    const glow = new THREE.PointLight(color, 0, 3);
    glow.position.y = 1.6;
    g.add(stone, top, plate, glow);
    g.position.set(i ? 1.4 : -1.4, -1.25, 0);
    g.userData.glow = glow;
    root.add(g);
    return g;
  });
  const heart = makeHeart({ seed: 21, seg: 64 });
  heart.scale.setScalar(0.22);
  root.add(heart);

  const st = {};
  function reset() {
    st.badge = 0; st.flip = 0; st.tasks = 0; st.skills = 0; st.jobs = 0; st.ped = 0; st.heart = 0; st.wobble = 0;
    back.material.map = backTex.tasks;
  }

  function update(dt, t) {
    const on = st.badge;
    root.visible = on > 0.001 || st.ped > 0.001;
    projector.visible = on > 0.001;
    ring.material.opacity = on; coneMat.opacity = 0.09 * on * (0.85 + 0.15 * Math.sin(t * 9));
    light.intensity = 3 * on;
    badge.position.y = 1.2 + 0.5 * on + Math.sin(t * 1.6) * 0.03;
    badge.scale.setScalar(Math.max(0.001, on));
    badge.rotation.y = st.flip * Math.PI + Math.sin(t * 0.7) * 0.08;
    const flick = 0.85 + 0.15 * Math.sin(t * 31) * Math.sin(t * 7);
    front.userData.setOpacity(on * flick); back.userData.setOpacity(on * flick);
    tasks.forEach((card, i) => {
      const k = Math.min(1, Math.max(0, st.tasks * 4 - i * 0.6));
      card.position.lerpVectors(new THREE.Vector3(0, 1.7, 0), card.userData.home, k);
      card.position.y += Math.sin(t * 1.5 + i) * 0.03;
      card.userData.setOpacity(k * flick);
    });
    orbit.rotation.y = t * 0.45;
    skills.forEach((card) => { card.userData.setOpacity(st.skills * flick); card.lookAt(card.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 1))); });
    orbit.scale.setScalar(Math.max(0.001, st.skills));
    jobs.forEach((card, i) => {
      const k = Math.min(1, Math.max(0, st.jobs * 3 - i * 0.5));
      card.position.lerpVectors(new THREE.Vector3(0, 1.7, 0), card.userData.home, k);
      card.userData.setOpacity(k * flick);
    });
    cap.userData.setOpacity(st.jobs * flick);
    pedestals.forEach((p, i) => {
      p.position.y = -1.25 + 1.25 * st.ped;
      p.userData.glow.intensity = 4 * st.ped;
      p.visible = st.ped > 0.001;
    });
    heart.visible = st.heart > 0.001;
    heart.scale.setScalar(0.22 * st.heart);
    heart.position.set(Math.sin(t * 1.3) * 0.75 * st.wobble, 1.75 + Math.sin(t * 2.1) * 0.06, 0);
    heart.rotation.y = t * 0.6;
    heart.userData.update(t);
  }

  reset();
  return { st, update, reset, back, backTex, CENTER };
}
