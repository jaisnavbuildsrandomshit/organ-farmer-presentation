import * as THREE from 'three';

// Holographic cards: canvas text on an additive, glowing plane.
export const HOLO = '#5ff6e8';

export function holoCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  // frame
  g.strokeStyle = HOLO; g.lineWidth = 6; g.globalAlpha = 0.9;
  g.strokeRect(8, 8, w - 16, h - 16);
  g.globalAlpha = 0.12; g.fillStyle = HOLO; g.fillRect(8, 8, w - 16, h - 16);
  // scanlines
  g.globalAlpha = 0.08;
  for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2);
  g.globalAlpha = 1;
  g.fillStyle = '#e9fffd'; g.strokeStyle = HOLO;
  g.shadowColor = HOLO; g.shadowBlur = 18;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function holoCard(width, height, draw, px = 512) {
  const tex = holoCanvas(px, Math.round(px * height / width), draw);
  const mat = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  m.renderOrder = 5;
  m.userData.setOpacity = (o) => { mat.opacity = o; m.visible = o > 0.01; };
  return m;
}

// Centered text helper for card drawing.
export function text(g, str, x, y, size, weight = 'bold', align = 'center') {
  g.font = `${weight} ${size}px "Bahnschrift","Arial Narrow",Arial,sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle';
  g.fillText(str, x, y);
}

// Simple line icons drawn on a canvas, centred at (x, y), size s.
export function icon(g, name, x, y, s) {
  g.save(); g.translate(x, y); g.lineWidth = s * 0.07; g.lineCap = 'round'; g.lineJoin = 'round';
  const P = (pts) => { g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a * s, b * s) : g.moveTo(a * s, b * s))); g.stroke(); };
  const C = (cx, cy, r) => { g.beginPath(); g.arc(cx * s, cy * s, r * s, 0, Math.PI * 2); g.stroke(); };
  switch (name) {
    case 'pulse': P([[-0.5, 0], [-0.2, 0], [-0.1, -0.3], [0.05, 0.35], [0.15, -0.1], [0.2, 0], [0.5, 0]]); break;
    case 'shield': P([[0, -0.45], [0.38, -0.3], [0.32, 0.15], [0, 0.45], [-0.32, 0.15], [-0.38, -0.3], [0, -0.45]]); P([[-0.15, 0], [-0.03, 0.12], [0.18, -0.12]]); break;
    case 'pig': C(0, 0.02, 0.36); C(0, 0.12, 0.14); P([[-0.28, -0.25], [-0.36, -0.46], [-0.12, -0.34]]); P([[0.28, -0.25], [0.36, -0.46], [0.12, -0.34]]); break;
    case 'clipboard': P([[-0.3, -0.38], [0.3, -0.38], [0.3, 0.45], [-0.3, 0.45], [-0.3, -0.38]]); P([[-0.12, -0.46], [0.12, -0.46]]); P([[-0.18, -0.12], [0.18, -0.12]]); P([[-0.18, 0.06], [0.18, 0.06]]); P([[-0.18, 0.24], [0.08, 0.24]]); break;
    case 'dna': for (let i = 0; i <= 8; i++) { const yy = -0.45 + i * 0.1125, xx = Math.sin(i * 0.8) * 0.28; P([[xx, yy], [-xx, yy]]); } break;
    case 'leaf': P([[-0.35, 0.35], [0.35, -0.35]]); g.beginPath(); g.ellipse(0.02 * s, -0.02 * s, 0.42 * s, 0.2 * s, -Math.PI / 4, 0, Math.PI * 2); g.stroke(); break;
    case 'chip': P([[-0.3, -0.3], [0.3, -0.3], [0.3, 0.3], [-0.3, 0.3], [-0.3, -0.3]]); for (const v of [-0.15, 0, 0.15]) { P([[v, -0.3], [v, -0.45]]); P([[v, 0.3], [v, 0.45]]); P([[-0.3, v], [-0.45, v]]); P([[0.3, v], [0.45, v]]); } break;
    case 'scale': P([[0, -0.4], [0, 0.4]]); P([[-0.4, -0.25], [0.4, -0.25]]); P([[-0.4, -0.25], [-0.5, 0.05], [-0.3, 0.05], [-0.4, -0.25]]); P([[0.4, -0.25], [0.3, 0.05], [0.5, 0.05], [0.4, -0.25]]); P([[-0.2, 0.4], [0.2, 0.4]]); break;
    case 'cap': P([[-0.5, -0.1], [0, -0.32], [0.5, -0.1], [0, 0.12], [-0.5, -0.1]]); P([[-0.28, 0.0], [-0.28, 0.25], [0.28, 0.25], [0.28, 0.0]]); P([[0.45, -0.08], [0.45, 0.3]]); break;
    case 'paw': C(0, 0.12, 0.2); C(-0.25, -0.18, 0.08); C(-0.08, -0.3, 0.08); C(0.08, -0.3, 0.08); C(0.25, -0.18, 0.08); break;
    default: C(0, 0, 0.4);
  }
  g.restore();
}
