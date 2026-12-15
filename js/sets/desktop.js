import * as THREE from 'three';

// The scientist's computer. The desktop and window frames are HTML (crisp text);
// each window's content area is transparent, and its 3D mini-scene is drawn into
// exactly that rectangle of the WebGL canvas underneath (viewport + scissor).
// Windows never overlap, so HTML never hides another window's 3D.

export function createDesktop(ctx) {
  const root = document.getElementById('desktop');
  const layer = root.querySelector('.windows');
  const taskbarApps = root.querySelector('.tb-apps');
  const clock = root.querySelector('.tb-clock');
  const wins = new Map();

  // rect in % of the screen: [left, top, width, height]
  function open({ id, title, rect, mini = null, html = '', cls = '' }) {
    close(id, true);
    const el = document.createElement('div');
    el.className = `win ${cls}`;
    Object.assign(el.style, { left: rect[0] + '%', top: rect[1] + '%', width: rect[2] + '%', height: rect[3] + '%' });
    el.innerHTML = `
      <div class="win-bar"><span class="dots"><i></i><i></i><i></i></span><span class="win-title">${title}</span></div>
      <div class="win-body"><div class="win-3d"></div><div class="win-html">${html}</div></div>`;
    layer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('open'));
    const tb = document.createElement('div');
    tb.className = 'tb-app';
    tb.textContent = title.split(' — ')[0];
    taskbarApps.appendChild(tb);
    const w = { id, el, tb, mini, body: el.querySelector('.win-3d'), html: el.querySelector('.win-html'), $: (sel) => el.querySelector(sel) };
    wins.set(id, w);
    ctx.audio.whoosh(0.6);
    return w;
  }

  function close(id, silent = false) {
    const w = wins.get(id);
    if (!w) return;
    wins.delete(id);
    w.tb.remove();
    if (silent) { w.el.remove(); return; }
    w.el.classList.remove('open');
    w.el.classList.add('closing');
    setTimeout(() => w.el.remove(), 400);
  }

  const get = (id) => wins.get(id);
  function closeAll() { for (const id of [...wins.keys()]) close(id, true); }

  function dim(ids, on) { for (const id of ids) wins.get(id)?.el.classList.toggle('dimmed', on); }

  // Mini-scene helper: scene with soft studio light + shared environment.
  function miniScene(bg = 0x0b1f2a, { fov = 40, env = 0.6 } = {}) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(bg);
    scene.environment = ctx.env;
    scene.environmentIntensity = env;
    const camera = new THREE.PerspectiveCamera(fov, 1, 0.01, 400);
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(3, 6, 5);
    scene.add(key, new THREE.HemisphereLight(0xcfefff, 0x203040, 0.6));
    return { scene, camera, update: null };
  }

  function update(dt, t) {
    const now = new Date();
    clock.textContent = '09:' + String(41 + Math.floor(t / 60) % 18).padStart(2, '0');
    void now;
    for (const w of wins.values()) w.mini?.update?.(dt, t, w);
  }

  // Custom render: clear to transparent (CSS wallpaper shows), then draw each window's 3D.
  function render(renderer) {
    const H = window.innerHeight;
    renderer.setScissorTest(false);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    for (const w of wins.values()) {
      if (!w.mini) continue;
      const r = w.body.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      const cam = w.mini.camera;
      const aspect = r.width / r.height;
      if (Math.abs(cam.aspect - aspect) > 1e-3) { cam.aspect = aspect; cam.updateProjectionMatrix(); }
      renderer.setViewport(r.left, H - r.bottom, r.width, r.height);
      renderer.setScissor(r.left, H - r.bottom, r.width, r.height);
      renderer.setScissorTest(true);
      renderer.render(w.mini.scene, cam);
    }
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, window.innerWidth, H);
  }

  function reset() { closeAll(); }

  return {
    scene: null, camera: null, isDesktop: true,
    open, close, get, closeAll, dim, miniScene, update, render, reset,
    show(on) { root.classList.toggle('hidden', !on); document.body.classList.toggle('on-desktop', on); if (on) ctx.audio.setHum(0.3); },
  };
}
