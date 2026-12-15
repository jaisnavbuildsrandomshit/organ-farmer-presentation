import * as THREE from 'three';
import { rng } from '../lib/noise.js';

// Clicks 9–10: 100,000 glowing figures pour into the window; then new ones keep
// arriving and some go dark ("13 / day", sped up).

const N = 100000;
const NEW = 240;

function crowdMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uPour: { value: 0 }, uLive: { value: 0 }, uSize: { value: 1 }, uPx: { value: 1 } },
    vertexShader: /* glsl */`
      attribute vec3 target; attribute float delay; attribute float dieAt; attribute float tint;
      uniform float uPour, uLive, uSize, uPx;
      varying float vDead; varying float vTint; varying float vAlpha;
      void main() {
        float k = clamp((uPour - delay) / 0.9, 0.0, 1.0);
        k = 1.0 - pow(1.0 - k, 3.0);
        vec3 p = target;
        p.y = mix(target.y + 14.0 + delay * 3.0, target.y, k);
        vAlpha = step(0.001, k);
        vDead = clamp((uLive - dieAt) / 1.2, 0.0, 1.0);
        vTint = tint;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * uPx * (300.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying float vDead; varying float vTint; varying float vAlpha;
      void main() {
        vec2 q = gl_PointCoord;
        float head = length(q - vec2(0.5, 0.25)) - 0.15;
        vec2 b = abs(q - vec2(0.5, 0.68)) - vec2(0.17, 0.25);
        float body = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - 0.06;
        float d = min(head, body);
        if (d > 0.0 || vAlpha < 0.5) discard;
        vec3 alive = mix(vec3(0.16, 0.77, 0.71), vec3(0.48, 0.84, 1.0), vTint);
        vec3 dead = vec3(0.13, 0.15, 0.17);
        gl_FragColor = vec4(mix(alive, dead, vDead), 1.0);
      }`,
  });
}

export function openWaitlist(c) {
  const desk = c.sets.desktop;
  const mini = desk.miniScene(0x06131b);
  const r = rng(99);

  // the crowd
  const geo = new THREE.BufferGeometry();
  const target = new Float32Array(N * 3), delay = new Float32Array(N), dieAt = new Float32Array(N), tint = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 16;
    target[i * 3] = Math.cos(a) * d * 1.5;
    target[i * 3 + 1] = 0;
    target[i * 3 + 2] = Math.sin(a) * d;
    delay[i] = (d / 16) * 1.6 + r() * 0.5;
    dieAt[i] = 1e9;
    tint[i] = r() < 0.25 ? 1 : r() * 0.3;
  }
  // people who die while we watch: near the front, so they are visible
  const dying = [];
  for (let i = 0; i < N && dying.length < 60; i++) if (target[i * 3 + 2] > 2 && Math.abs(target[i * 3]) < 12) dying.push(i);
  dying.forEach((i, k) => { dieAt[i] = 1.5 + k * (6 / 13); });
  geo.setAttribute('position', new THREE.BufferAttribute(target, 3));
  geo.setAttribute('target', new THREE.BufferAttribute(target, 3));
  geo.setAttribute('delay', new THREE.BufferAttribute(delay, 1));
  geo.setAttribute('dieAt', new THREE.BufferAttribute(dieAt, 1));
  geo.setAttribute('tint', new THREE.BufferAttribute(tint, 1));
  const mat = crowdMaterial();
  mat.uniforms.uSize.value = 0.22;
  const crowd = new THREE.Points(geo, mat);
  crowd.frustumCulled = false;
  mini.scene.add(crowd);

  // new arrivals (click 10): drop in one every ~1.5 s
  const ng = new THREE.BufferGeometry();
  const nt = new Float32Array(NEW * 3), nd = new Float32Array(NEW), ndie = new Float32Array(NEW).fill(1e9), ntint = new Float32Array(NEW).fill(1);
  for (let i = 0; i < NEW; i++) {
    const a = r() * Math.PI * 2, d = 3 + r() * 9;
    nt[i * 3] = Math.cos(a) * d * 1.4; nt[i * 3 + 2] = Math.sin(a) * d * 0.8 + 3;
    nd[i] = 1e9;
  }
  ng.setAttribute('position', new THREE.BufferAttribute(nt, 3));
  ng.setAttribute('target', new THREE.BufferAttribute(nt, 3));
  ng.setAttribute('delay', new THREE.BufferAttribute(nd, 1));
  ng.setAttribute('dieAt', new THREE.BufferAttribute(ndie, 1));
  ng.setAttribute('tint', new THREE.BufferAttribute(ntint, 1));
  const nmat = crowdMaterial();
  nmat.uniforms.uSize.value = 0.4;
  const arrivals = new THREE.Points(ng, nmat);
  arrivals.frustumCulled = false;
  mini.scene.add(arrivals);
  // a soft glow under the crowd
  const glow = new THREE.Mesh(new THREE.CircleGeometry(26, 48), new THREE.MeshBasicMaterial({ color: 0x0f4c55, transparent: true, opacity: 0.35 }));
  glow.rotation.x = -Math.PI / 2; glow.scale.set(1.5, 1, 1); glow.position.y = -0.05;
  mini.scene.add(glow);

  const state = { pour: 0, count: 0, live: false, clock: 0, pull: 0, nextArrival: 0, arrived: 0, deaths: 0 };
  const cam = mini.camera;

  const w = desk.open({
    id: 'waitlist', title: 'Transplant Waiting List — USA', rect: [9, 5, 82, 76], mini,
    html: `
      <div class="big-num" style="left:3%;top:5%"><span class="count">0</span></div>
      <div class="label" style="left:3.3%;top:22%;opacity:.8">people waiting for an organ</div>
      <div class="tag live hide" style="right:3%;top:5%">+1 every 8–10 min <i style="opacity:.6">(sped up)</i></div>
      <div class="big-num deaths hide" style="right:3%;top:13%;font-size:3.4vw;color:#ff8a8a"><span class="dn">0</span> / day</div>
      <div class="label deaths-l hide" style="right:3.2%;top:24%;opacity:.8;color:#ffb3b3">die while waiting</div>`,
  });
  const $count = w.$('.count'), $dn = w.$('.dn');

  mini.update = (dt) => {
    mat.uniforms.uPour.value = state.pour * 3.2;
    mat.uniforms.uPx.value = nmat.uniforms.uPx.value = c.renderer.getPixelRatio();
    if (state.live) {
      state.clock += dt;
      mat.uniforms.uLive.value = state.clock;
      // arrivals
      if (state.clock > state.nextArrival && state.arrived < NEW) {
        nd[state.arrived] = state.clock; state.arrived++;
        ng.attributes.delay.needsUpdate = true;
        state.nextArrival = state.clock + 1.5;
        c.audio.tick(0.8);
      }
      nmat.uniforms.uPour.value = state.clock;
      // deaths counter: 13 per "day", then it starts again
      const died = dying.filter((i) => dieAt[i] <= state.clock).length;
      if (died !== state.deaths) { state.deaths = died; $dn.textContent = ((died - 1) % 13) + 1; }
    }
    const pull = state.pour * 0.6 + Math.min(state.clock / 30, 0.4);
    cam.position.set(Math.sin(state.clock * 0.03) * 2, 9 + pull * 9, 18 + pull * 12);
    cam.lookAt(0, -1, 0);
    $count.textContent = Math.round(state.count).toLocaleString('en-US') + (state.count >= 100000 ? '+' : '');
  };

  return {
    w, state,
    pourIn() {
      c.tweenValue(state, 'pour', 1, 3.6, { ease: c.ease.linear });
      c.tweenValue(state, 'count', 100000, 3.4, { ease: c.ease.out, delay: 0.2 });
    },
    goLive() {
      state.live = true; state.clock = 0;
      for (const s of ['.live', '.deaths', '.deaths-l']) w.$(s).classList.add('show');
    },
  };
}
