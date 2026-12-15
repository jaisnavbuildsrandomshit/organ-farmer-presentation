import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makePig } from '../lib/animals.js';
import { makeHeart } from '../lib/organs.js';

// Clicks 20–21: the business as a conveyor belt with 7 stations,
// then a drone flies the organ to a hospital and coins fly back to the farm.

export const STATIONS = ['Hospital order', 'Patient cells', 'Stem cells', 'Empty slot (CRISPR)', 'Inject', 'Grow', 'Harvest + pack'];
const SPACING = 1.6;
const X0 = -((STATIONS.length - 1) * SPACING) / 2;

function screenTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#f4fbff'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = '#0f4c55'; g.font = 'bold 26px Arial'; g.fillText('ORDER #4471', 16, 40);
  g.fillStyle = '#333'; g.font = '18px Arial'; g.fillText('Kidney · patient cells', 16, 75);
  g.fillStyle = '#c1121f'; g.fillRect(16, 100, 110, 36); g.fillStyle = '#fff'; g.font = 'bold 20px Arial'; g.fillText('URGENT', 26, 126);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function crossTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#d0141f'; g.fillRect(48, 16, 32, 96); g.fillRect(16, 48, 96, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function openPipeline(c) {
  const desk = c.sets.desktop;
  const mini = desk.miniScene(0x0a1a22, { env: 0.9, fov: 30 });
  const { scene, camera } = mini;
  const glow = (hex) => new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 1.2 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transmission: 0.9, thickness: 0.05 });
  const steelM = new THREE.MeshStandardMaterial({ color: 0xaab4ba, metalness: 0.9, roughness: 0.3 });

  // belt with moving stripes
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 8;
  const sg = sc.getContext('2d'); sg.fillStyle = '#1d2328'; sg.fillRect(0, 0, 64, 8); sg.fillStyle = '#323a40'; sg.fillRect(0, 0, 8, 8);
  const stripe = new THREE.CanvasTexture(sc); stripe.wrapS = THREE.RepeatWrapping; stripe.repeat.set(30, 1);
  const belt = new THREE.Mesh(new THREE.BoxGeometry(SPACING * STATIONS.length + 1.5, 0.12, 0.8), [steelM, steelM, new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.7 }), steelM, steelM, steelM]);
  belt.position.y = 0.5;
  scene.add(belt);
  for (let x = X0 - 0.8; x <= -X0 + 0.8; x += 1.2) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.7), steelM); leg.position.set(x, 0.22, 0); scene.add(leg); }

  // stations: a ring that lights up + a prop
  const rings = [], props = [];
  STATIONS.forEach((_, i) => {
    const x = X0 + i * SPACING;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 40), new THREE.MeshStandardMaterial({ color: 0x29c5b5, emissive: 0x29c5b5, emissiveIntensity: 0.05 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, 0.57, 0);
    scene.add(ring); rings.push(ring);
    const g = new THREE.Group(); g.position.set(x, 0.56, 0); scene.add(g); props.push(g);
  });
  // 1 tablet with an order
  { const tab = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.36, 0.03, 3, 0.02), [steelM, steelM, steelM, steelM, new THREE.MeshBasicMaterial({ map: screenTex(), toneMapped: false }), steelM]); tab.position.y = 0.4; tab.rotation.x = -0.35; props[0].add(tab); }
  // 2 blood vial
  { const v = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 16), new THREE.MeshPhysicalMaterial({ color: 0xa3121c, roughness: 0.1, clearcoat: 1 })); v.position.y = 0.2; const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 16), glow(0x7ad7ff)); cap.position.y = 0.38; props[1].add(v, cap); }
  // 3 flask of glowing stem cells
  { const f = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), glass); f.position.y = 0.25; const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 12), glass); neck.position.y = 0.52; props[2].add(f, neck); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), glow(0x5ff6e8)); s.position.set(Math.sin(i * 2.1) * 0.12, 0.2 + Math.cos(i * 1.3) * 0.08, Math.cos(i * 2.1) * 0.12); props[2].add(s); } }
  // 4 embryo with an empty slot + CRISPR scissors
  const slotEmbryo = new THREE.Mesh(new THREE.SphereGeometry(0.25, 32, 24, 0, Math.PI * 1.6), new THREE.MeshPhysicalMaterial({ color: 0xf2b9b0, roughness: 0.4, side: THREE.DoubleSide }));
  slotEmbryo.position.y = 0.3; slotEmbryo.rotation.y = 1.2; props[3].add(slotEmbryo);
  const scissors = new THREE.Group();
  for (const s of [-1, 1]) { const blade = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.03, 0.02), glow(0xff5f57)); blade.rotation.z = s * 0.35; blade.position.x = 0.15; scissors.add(blade); }
  scissors.position.set(0, 0.7, 0.1); props[3].add(scissors);
  // 5 inject: pipette + filled embryo
  const fullEmbryo = new THREE.Mesh(new THREE.SphereGeometry(0.25, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xf2b9b0, roughness: 0.4 }));
  fullEmbryo.position.y = 0.3; props[4].add(fullEmbryo);
  const fill = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 16, 0, Math.PI * 0.42), glow(0x29e5d0)); fill.position.y = 0.3; fill.rotation.y = 1.2 + Math.PI * 1.6 - Math.PI * 0.02; props[4].add(fill);
  const pip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.005, 0.7, 8), glass); pip.position.set(0.35, 0.55, 0); pip.rotation.z = 0.9; props[4].add(pip);
  // 6 grow: pig in a pen + progress ring
  const pig = makePig(4); pig.scale.setScalar(0.42); pig.rotation.y = 0.8; props[5].add(pig);
  const progress = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 64, 0.001), glow(0x5ff6e8)); progress.position.y = 0.95; props[5].add(progress);
  // 7 the delivery pod with an organ inside
  const pod = new THREE.Group();
  const podBody = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.32, 0.42, 4, 0.08), new THREE.MeshPhysicalMaterial({ color: 0xf4f7f8, roughness: 0.2, clearcoat: 1 }));
  podBody.position.y = 0.16;
  const podLid = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass); podLid.position.y = 0.32;
  const heart = makeHeart({ seed: 3, seg: 40 }); heart.scale.setScalar(0.11); heart.position.y = 0.42;
  const podScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), glow(0x5ff6e8)); podScreen.position.set(0, 0.16, 0.215);
  pod.add(podBody, podLid, heart, podScreen);
  props[6].add(pod);

  // the item travelling along the belt
  const item = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), glow(0xffd36a));
  scene.add(item);

  // hospital + farm bank for click 21
  const hospital = new THREE.Group();
  const hb = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 1.2), new THREE.MeshPhysicalMaterial({ color: 0xeef3f5, roughness: 0.4 }));
  hb.position.y = 1.1;
  const cross = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: crossTex(), toneMapped: false }));
  cross.position.set(0, 1.6, 0.61);
  hospital.add(hb, cross);
  hospital.position.set(-X0 + 2.8, 0, -1.2);
  hospital.visible = false;
  scene.add(hospital);
  const bank = makePig(9, { color: 0xffc94a });
  bank.scale.setScalar(0.8); bank.position.set(X0 - 2.4, 0, -0.6); bank.rotation.y = 0.7;
  bank.visible = false;
  scene.add(bank);
  const drone = new THREE.Group();
  const dBody = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.12, 0.5, 3, 0.04), new THREE.MeshStandardMaterial({ color: 0x23282c, roughness: 0.4 }));
  drone.add(dBody);
  const rotors = [];
  for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
    const rt = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.01, 16), new THREE.MeshBasicMaterial({ color: 0x9fb6c0, transparent: true, opacity: 0.4 }));
    rt.position.set(x, 0.08, z); drone.add(rt); rotors.push(rt);
  }
  drone.visible = false;
  scene.add(drone);
  const coins = [];
  for (let i = 0; i < 10; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 24), new THREE.MeshPhysicalMaterial({ color: 0xffd36a, metalness: 1, roughness: 0.25 }));
    coin.rotation.x = Math.PI / 2; coin.visible = false; scene.add(coin); coins.push(coin);
  }

  const st = { p: 0, deliver: 0, coins: 0, lastStation: -1, cam: 0 };
  const podHome = new THREE.Vector3(X0 + 6 * SPACING, 0.56, 0);
  const H = new THREE.Vector3(-X0 + 2.8, 2.6, -1.2);
  const B = new THREE.Vector3(X0 - 2.4, 0.9, -0.6);
  let $st = null;

  mini.update = (dt, t) => {
    stripe.offset.x = -t * 0.6;
    // item position along the belt (p = 0..6 = station index)
    const x = X0 + st.p * SPACING;
    item.position.set(x, 0.66 + Math.abs(Math.sin(st.p * Math.PI)) * 0.15, 0);
    item.visible = st.p < 5.98 && st.deliver === 0;
    const at = Math.round(st.p);
    rings.forEach((r, i) => { r.material.emissiveIntensity = i <= at && st.p > 0 ? (i === at ? 2.2 : 0.6) : 0.05; });
    if ($st) $st.forEach((d, i) => d.classList.toggle('on', st.p > 0 && i <= at));
    if (at !== st.lastStation && st.p > 0) { st.lastStation = at; c.audio.tick(1.2); }
    scissors.rotation.z = Math.sin(t * 8) * 0.2;
    scissors.visible = st.p > 2.6;
    fill.visible = st.p > 3.7;
    const arc = Math.round(Math.max(0.001, Math.min(1, (st.p - 4.6) / 1.0)) * 120) / 120;
    if (arc !== st.arc) { st.arc = arc; progress.geometry.dispose(); progress.geometry = new THREE.TorusGeometry(0.5, 0.03, 8, 64, Math.max(0.001, arc) * Math.PI * 2); }
    pig.userData.update(t); heart.userData.update(t); bank.userData.update(t);
    pod.visible = st.p > 5.6;
    // delivery: the drone picks up the pod and flies to the hospital
    const d = st.deliver;
    hospital.visible = bank.visible = drone.visible = d > 0;
    if (d > 0) {
      const k1 = Math.min(1, d / 0.25), k2 = Math.min(1, Math.max(0, (d - 0.25) / 0.75));
      const lift = podHome.clone().add(new THREE.Vector3(0, 1.3 * k1, 0));
      const pos = lift.lerp(H, k2);
      drone.position.copy(pos).add(new THREE.Vector3(0, 0.45, 0));
      props[6].position.copy(pos);
      rotors.forEach((r) => { r.rotation.y = t * 40; });
    } else props[6].position.copy(podHome);
    // coins: a stream from the hospital back to the farm bank
    coins.forEach((coin, i) => {
      const k = st.coins > 0 ? ((t * 0.35 + i / coins.length) % 1) : 0;
      coin.visible = st.coins > 0;
      coin.position.lerpVectors(H, B, k); coin.position.y += Math.sin(k * Math.PI) * 1.4;
      coin.rotation.z = t * 6 + i;
    });
    if (st.coins > 0 && Math.floor(t * 0.35 * coins.length) !== st.lastCoin) { st.lastCoin = Math.floor(t * 0.35 * coins.length); c.audio.coin(); }
    // camera: belt view, widening for the delivery
    const wide = st.cam;
    camera.position.set(0.3 + wide * 0.3, 3.2 + wide * 1.2, 9.2 + wide * 3.5);
    camera.lookAt(0, 0.6 + wide * 0.5, 0);
  };

  const w = desk.open({
    id: 'pipeline', title: 'Order #4471 — Pipeline', rect: [3, 6, 94, 74], mini,
    html: `<div class="stations">${STATIONS.map((s, i) => `<div>${i + 1}. ${s}</div>`).join('')}</div>
           <div class="tag paid hide" style="left:3%;top:6%;font-size:1.4vw;border-color:#ffd36a">hospital pays the farm</div>`,
  });
  w.body.style.bottom = '18%';
  $st = [...w.el.querySelectorAll('.stations div')];

  return {
    w, st,
    run() { c.tweenValue(st, 'p', 6, 16, { delay: 0.6, ease: c.ease.linear }); },
    deliver() {
      st.p = 6;
      c.tweenValue(st, 'cam', 1, 1.5);
      c.tweenValue(st, 'deliver', 1, 4.2, { delay: 0.3, ease: c.ease.inOut, done: () => { st.coins = 1; w.$('.paid').classList.add('show'); } });
    },
  };
}
