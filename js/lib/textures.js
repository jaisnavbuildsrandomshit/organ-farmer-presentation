import * as THREE from 'three';
import { rng } from './noise.js';

// Every texture is drawn on a <canvas>. No image files.

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function toTex(c, { srgb = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

const cache = new Map();
const cached = (key, fn) => { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); };

// White wall tiles with grout. One texture = 8 x 8 tiles.
export function tileTextures() {
  return cached('tiles', () => {
    const N = 1024, n = 8, s = N / n, r = rng(7);
    const [c, g] = canvas(N);
    const [rc, rg] = canvas(N);
    g.fillStyle = '#c3cbd0'; g.fillRect(0, 0, N, N);
    rg.fillStyle = '#d0d0d0'; rg.fillRect(0, 0, N, N); // grout = rough
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const v = 236 + Math.floor(r() * 10);
      g.fillStyle = `rgb(${v - 4},${v},${v + 3})`;
      g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
      const grad = g.createLinearGradient(i * s, j * s, i * s + s, j * s + s);
      grad.addColorStop(0, 'rgba(255,255,255,0.10)'); grad.addColorStop(1, 'rgba(0,0,0,0.04)');
      g.fillStyle = grad; g.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
      const rv = 40 + Math.floor(r() * 40);
      rg.fillStyle = `rgb(${rv},${rv},${rv})`;
      rg.fillRect(i * s + 3, j * s + 3, s - 6, s - 6);
    }
    return { map: toTex(c), rough: toTex(rc, { srgb: false }) };
  });
}

export function ceilingTexture() {
  return cached('ceiling', () => {
    const N = 512, [c, g] = canvas(N), r = rng(3);
    g.fillStyle = '#d9dee1'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.05})`; g.fillRect(r() * N, r() * N, 2, 2); }
    g.strokeStyle = '#b9c1c6'; g.lineWidth = 6;
    g.strokeRect(0, 0, N, N);
    return toTex(c);
  });
}

// Perforated steel for the shelf back panel.
export function perforatedTexture() {
  return cached('perf', () => {
    const N = 256, [c, g] = canvas(N);
    g.fillStyle = '#9aa3a8'; g.fillRect(0, 0, N, N);
    g.fillStyle = '#2a2f33';
    for (let y = 8; y < N; y += 16) for (let x = (y / 16) % 2 ? 16 : 8; x < N; x += 16) {
      g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI * 2); g.fill();
    }
    return toTex(c);
  });
}

// Brushed metal streaks (used as a roughness map).
export function brushedTexture() {
  return cached('brushed', () => {
    const N = 512, [c, g] = canvas(N), r = rng(11);
    g.fillStyle = '#6a6a6a'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 1600; i++) {
      const v = 60 + r() * 90;
      g.fillStyle = `rgba(${v},${v},${v},0.35)`;
      g.fillRect(0, r() * N, N, 1 + r() * 1.5);
    }
    return toTex(c, { srgb: false });
  });
}

// Wet organ surface: mottled base colour, branching veins. Returns colour + bump map.
export function organTextures(base, vein, seed = 1) {
  return cached(`organ-${base}-${vein}-${seed}`, () => {
    const N = 1024, r = rng(seed);
    const [c, g] = canvas(N);
    const [bc, bg] = canvas(N);
    g.fillStyle = base; g.fillRect(0, 0, N, N);
    bg.fillStyle = '#808080'; bg.fillRect(0, 0, N, N);

    // mottling
    for (let i = 0; i < 260; i++) {
      const x = r() * N, y = r() * N, rad = 20 + r() * 120;
      const light = r() < 0.5;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, light ? 'rgba(255,190,190,0.10)' : 'rgba(30,0,10,0.16)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      const bgrad = bg.createRadialGradient(x, y, 0, x, y, rad);
      bgrad.addColorStop(0, light ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.10)');
      bgrad.addColorStop(1, 'rgba(0,0,0,0)');
      bg.fillStyle = bgrad; bg.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // fine wet speckle
    for (let i = 0; i < 9000; i++) {
      const x = r() * N, y = r() * N;
      bg.fillStyle = `rgba(255,255,255,${r() * 0.12})`; bg.fillRect(x, y, 2, 2);
    }

    // veins
    const branch = (x, y, a, len, w, depth) => {
      if (depth <= 0 || w < 0.6) return;
      const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
      const mx = (x + ex) / 2 + (r() - 0.5) * len * 0.5, my = (y + ey) / 2 + (r() - 0.5) * len * 0.5;
      for (const [ctx2, style, ww] of [[g, vein, w], [g, 'rgba(255,160,170,0.18)', w * 0.35], [bg, 'rgba(255,255,255,0.75)', w * 1.3]]) {
        ctx2.strokeStyle = style; ctx2.lineWidth = ww; ctx2.lineCap = 'round';
        ctx2.beginPath(); ctx2.moveTo(x, y); ctx2.quadraticCurveTo(mx, my, ex, ey); ctx2.stroke();
      }
      const kids = r() < 0.75 ? 2 : 1;
      for (let k = 0; k < kids; k++) {
        branch(ex, ey, a + (r() - 0.5) * 1.4, len * (0.62 + r() * 0.2), w * 0.68, depth - 1);
      }
    };
    g.globalAlpha = 0.65;
    for (let i = 0; i < 9; i++) branch(r() * N, r() * N, r() * Math.PI * 2, 90 + r() * 90, 7 + r() * 5, 7);
    g.globalAlpha = 1;

    const map = toTex(c), bump = toTex(bc, { srgb: false });
    return { map, bump };
  });
}

// Wood-shaving bedding, with a blood stain around the middle.
export function beddingTexture(seed = 1, stain = true) {
  return cached(`bed-${seed}-${stain}`, () => {
    const N = 512, [c, g] = canvas(N), r = rng(seed);
    g.fillStyle = '#e6d9bb'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 2200; i++) {
      const v = r();
      g.fillStyle = v < 0.5 ? `rgba(200,170,120,${0.3 + r() * 0.4})` : `rgba(255,248,230,${0.3 + r() * 0.5})`;
      g.save(); g.translate(r() * N, r() * N); g.rotate(r() * Math.PI);
      g.beginPath(); g.ellipse(0, 0, 3 + r() * 9, 1.2 + r() * 2.5, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    if (stain) {
      for (let i = 0; i < 7; i++) {
        const x = N / 2 + (r() - 0.5) * 140, y = N / 2 + (r() - 0.5) * 140, rad = 20 + r() * 60;
        const grad = g.createRadialGradient(x, y, 0, x, y, rad);
        grad.addColorStop(0, 'rgba(110,8,12,0.55)'); grad.addColorStop(0.6, 'rgba(120,20,15,0.25)'); grad.addColorStop(1, 'rgba(120,20,15,0)');
        g.fillStyle = grad; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    }
    return toTex(c);
  });
}

// Engraved specimen label plate.
export function labelTexture(text, sub = 'GROWTH: ACTIVE') {
  return cached(`label-${text}`, () => {
    const [c, g] = canvas(512, 128);
    g.fillStyle = '#e9edef'; g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#c1121f'; g.fillRect(0, 0, 14, 128);
    g.fillStyle = '#111'; g.font = 'bold 62px monospace'; g.textBaseline = 'middle';
    g.fillText(text, 34, 50);
    g.fillStyle = '#555'; g.font = '24px monospace';
    g.fillText(sub, 36, 103);
    return toTex(c);
  });
}

// Glossy blood pool, irregular edge (alpha).
export function bloodTexture(seed = 1) {
  return cached(`blood-${seed}`, () => {
    const N = 256, [c, g] = canvas(N), r = rng(seed);
    g.clearRect(0, 0, N, N);
    for (let i = 0; i < 14; i++) {
      const a = r() * Math.PI * 2, d = r() * 60;
      const x = N / 2 + Math.cos(a) * d, y = N / 2 + Math.sin(a) * d, rad = 28 + r() * 40;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, 'rgba(70,2,6,0.95)'); grad.addColorStop(0.7, 'rgba(90,4,8,0.85)'); grad.addColorStop(1, 'rgba(90,4,8,0)');
      g.fillStyle = grad; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
    return toTex(c);
  });
}

// Live ECG trace for the wall monitor. Call draw(value) every frame.
export function ecgScreen() {
  const W = 512, H = 256, [c, g] = canvas(W, H);
  g.fillStyle = '#020a06'; g.fillRect(0, 0, W, H);
  const tex = toTex(c);
  let x = 0, lastY = H * 0.6;
  return {
    tex,
    draw(v, bpm) {
      const y = H * 0.62 - v * H * 0.45;
      g.fillStyle = '#020a06'; g.fillRect(x + 1, 0, 14, H);
      g.strokeStyle = '#38ff7a'; g.lineWidth = 3; g.shadowColor = '#38ff7a'; g.shadowBlur = 8;
      g.beginPath(); g.moveTo(x - 2, lastY); g.lineTo(x + 2, y); g.stroke();
      g.shadowBlur = 0;
      g.fillStyle = '#020a06'; g.fillRect(W - 130, 4, 126, 52);
      g.fillStyle = '#38ff7a'; g.font = 'bold 40px monospace'; g.fillText(String(bpm), W - 120, 46);
      g.font = '16px monospace'; g.fillText('HR', W - 160, 22);
      lastY = y; x = (x + 4) % W;
      tex.needsUpdate = true;
    },
  };
}

// Red/black plaid flannel.
export function plaidTexture(a = '#a3161c', b = '#1b1b1f', c = '#e8d9b0') {
  return cached(`plaid-${a}`, () => {
    const N = 256, [cv, g] = canvas(N);
    g.fillStyle = a; g.fillRect(0, 0, N, N);
    g.globalAlpha = 0.55; g.fillStyle = b;
    for (let i = 0; i < N; i += 64) { g.fillRect(i, 0, 28, N); g.fillRect(0, i, N, 28); }
    g.globalAlpha = 0.6; g.fillStyle = c;
    for (let i = 44; i < N; i += 64) { g.fillRect(i, 0, 3, N); g.fillRect(0, i, N, 3); }
    g.globalAlpha = 0.08;
    for (let y = 0; y < N; y += 2) { g.fillStyle = y % 4 ? '#fff' : '#000'; g.fillRect(0, y, N, 1); }
    g.globalAlpha = 1;
    return toTex(cv, { repeat: [3, 3] });
  });
}

// Denim twill.
export function denimTexture() {
  return cached('denim', () => {
    const N = 256, [cv, g] = canvas(N), r = rng(21);
    g.fillStyle = '#2e4a73'; g.fillRect(0, 0, N, N);
    for (let i = -N; i < N; i += 3) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '200,215,235' : '10,20,40'},${0.12 + r() * 0.12})`;
      g.lineWidth = 1; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + N, N); g.stroke();
    }
    for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.08})`; g.fillRect(r() * N, r() * N, 2, 1); }
    return toTex(cv, { repeat: [3, 3] });
  });
}

// Woven straw.
export function strawTexture() {
  return cached('straw', () => {
    const N = 256, [cv, g] = canvas(N), r = rng(5);
    g.fillStyle = '#d9b45c'; g.fillRect(0, 0, N, N);
    for (let y = 0; y < N; y += 8) for (let x = 0; x < N; x += 8) {
      const v = (x / 8 + y / 8) % 2;
      g.fillStyle = v ? 'rgba(150,105,30,0.35)' : 'rgba(255,235,160,0.35)';
      g.fillRect(x, y, v ? 8 : 7, v ? 7 : 8);
    }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(120,80,20,${r() * 0.3})`; g.fillRect(r() * N, r() * N, 6, 1); }
    return toTex(cv, { repeat: [4, 2] });
  });
}

// The scientist's desktop as seen on the monitor in the lab (generic OS look, no brand).
export function desktopScreenTexture() {
  return cached('desktop-screen', () => {
    const W = 1024, H = 640, [cv, g] = canvas(W, H);
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0b2a33'); bg.addColorStop(0.55, '#0f4c55'); bg.addColorStop(1, '#0a1e2a');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // faint helix on the wallpaper
    g.strokeStyle = 'rgba(122,215,255,0.18)'; g.lineWidth = 3;
    for (const ph of [0, Math.PI]) {
      g.beginPath();
      for (let x = 0; x <= W; x += 8) { const y = H * 0.5 + Math.sin(x / 70 + ph) * 90; x ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
    }
    for (let x = 0; x < W; x += 35) {
      g.strokeStyle = 'rgba(122,215,255,0.10)';
      g.beginPath(); g.moveTo(x, H * 0.5 + Math.sin(x / 70) * 90); g.lineTo(x, H * 0.5 + Math.sin(x / 70 + Math.PI) * 90); g.stroke();
    }
    // desktop icons
    g.font = '15px sans-serif'; g.textAlign = 'center';
    ['Specimens', 'Orders', 'Research', 'Waitlist'].forEach((name, i) => {
      const x = 50, y = 40 + i * 95;
      g.fillStyle = '#e8c35a'; g.fillRect(x - 26, y, 52, 38); g.fillRect(x - 26, y - 6, 22, 8);
      g.fillStyle = '#f4fbff'; g.fillText(name, x, y + 60);
    });
    // a window
    g.fillStyle = 'rgba(244,251,255,0.95)'; g.fillRect(250, 90, 560, 360);
    g.fillStyle = '#dfe7eb'; g.fillRect(250, 90, 560, 34);
    g.fillStyle = '#334'; g.textAlign = 'left'; g.font = '15px sans-serif'; g.fillText('Transplant Waiting List — USA', 266, 112);
    for (const [i, c] of ['#ff5f57', '#febc2e', '#28c840'].entries()) { g.fillStyle = c; g.beginPath(); g.arc(780 - i * 22, 107, 7, 0, 7); g.fill(); }
    g.fillStyle = '#0b1f2a'; g.fillRect(262, 134, 536, 304);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(41,197,181,${0.3 + Math.random() * 0.6})`; g.fillRect(270 + Math.random() * 520, 150 + Math.random() * 280, 2, 3); }
    g.fillStyle = '#f4fbff'; g.font = 'bold 34px sans-serif'; g.fillText('100,000+', 600, 180);
    // taskbar
    g.fillStyle = 'rgba(8,16,22,0.85)'; g.fillRect(0, H - 40, W, 40);
    g.fillStyle = '#f4fbff'; g.font = '15px sans-serif'; g.textAlign = 'right'; g.fillText('09:41', W - 20, H - 14);
    for (let i = 0; i < 5; i++) { g.fillStyle = i === 0 ? '#29c5b5' : 'rgba(244,251,255,0.5)'; g.fillRect(20 + i * 44, H - 32, 28, 24); }
    return toTex(cv);
  });
}
