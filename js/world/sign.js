import * as THREE from 'three';

// In-world text: canvas-painted signs (LED panels, plaques, labels) that live in the 3D world.
export const FONT = '"Bahnschrift","Segoe UI","Arial Narrow",Arial,sans-serif';
export const TEAL = '#5ff6e8';

// makeSign(width, height, draw) → { mesh, redraw(...args), setOpacity(o) }
// draw(g, W, H, ...args) paints the canvas. glow > 1 pushes it into HDR so the bloom catches it.
export function makeSign(w, h, draw, { px = 1024, glow = 1.4, double = false, fog = false, depthWrite = false } = {}) {
  const W = px, H = Math.max(8, Math.round(px * h / w));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite, fog, side: double ? THREE.DoubleSide : THREE.FrontSide });
  mat.color.setScalar(glow);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.renderOrder = 10;
  const sign = {
    mesh, g, W, H, mat,
    redraw(...args) { g.clearRect(0, 0, W, H); draw(g, W, H, ...args); tex.needsUpdate = true; },
    setOpacity(o) { mat.opacity = o; mesh.visible = o > 0.004; },
  };
  sign.redraw();
  return sign;
}

export function txt(g, s, x, y, size, { weight = 'bold', align = 'center', color = '#eafffd', glow = TEAL, blur = 18, base = 'middle', font = FONT } = {}) {
  g.save();
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align; g.textBaseline = base;
  g.fillStyle = color;
  if (glow) { g.shadowColor = glow; g.shadowBlur = blur; }
  g.fillText(s, x, y);
  g.restore();
}

// rounded rectangle path
export function rrect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}

// a dark glass panel with a thin glowing edge (the backing for most signs)
export function panel(g, W, H, { edge = TEAL, fill = 'rgba(6,22,28,0.78)', r = 24, line = 4 } = {}) {
  rrect(g, line, line, W - line * 2, H - line * 2, r);
  g.fillStyle = fill; g.fill();
  g.save(); g.strokeStyle = edge; g.lineWidth = line; g.shadowColor = edge; g.shadowBlur = 16; g.globalAlpha = 0.9; g.stroke(); g.restore();
}

// a pill-shaped tag with text; returns its width
export function chip(g, s, x, y, size, { bg = '#0f4c55', fg = '#f4fbff', align = 'left' } = {}) {
  g.save();
  g.font = `bold ${size}px ${FONT}`;
  const w = g.measureText(s).width + size * 0.9, h = size * 1.45;
  const x0 = align === 'center' ? x - w / 2 : x;
  rrect(g, x0, y - h / 2, w, h, size * 0.3);
  g.fillStyle = bg; g.fill();
  g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText(s, x0 + size * 0.45, y + size * 0.04);
  g.restore();
  return w;
}

// Keep a sign turned toward a camera (yaw only), like a billboard on a pole.
export function faceYaw(obj, camPos) {
  const p = obj.getWorldPosition(new THREE.Vector3());
  obj.rotation.y = Math.atan2(camPos.x - p.x, camPos.z - p.z);
}
