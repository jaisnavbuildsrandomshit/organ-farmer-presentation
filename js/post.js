import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// Film look + glitch + fade + desaturate, all in one pass (runs in linear HDR, before tone mapping).
const FilmShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGlitch: { value: 0 },
    uFade: { value: 0 },
    uDesat: { value: 0 },
    uGrain: { value: 0.09 },
    uCA: { value: 0.0025 },
    uVig: { value: 0.55 },
    uTint: { value: new THREE.Color(1, 1, 1) },
  },
  vertexShader: /* glsl */`
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse;
    uniform float uTime, uGlitch, uFade, uDesat, uGrain, uCA, uVig;
    uniform vec3 uTint;
    varying vec2 vUv;
    float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 uv = vUv;
      float tick = floor(uTime * 24.0);
      if (uGlitch > 0.0) {
        float row = floor(uv.y * 28.0);
        float r = h(vec2(row, tick));
        if (r < uGlitch * 0.55) uv.x += (h(vec2(row * 1.7, tick + 3.0)) - 0.5) * 0.18 * uGlitch;
        float block = h(floor(uv * vec2(8.0, 14.0)) + tick);
        if (block > 1.0 - uGlitch * 0.12) uv = fract(uv + vec2(h(vec2(tick)) * 0.2, 0.0));
      }
      vec2 d = uv - 0.5;
      float ca = uCA + uGlitch * 0.025;
      vec3 c;
      c.r = texture2D(tDiffuse, uv + d * ca).r;
      c.g = texture2D(tDiffuse, uv).g;
      c.b = texture2D(tDiffuse, uv - d * ca).b;
      if (uGlitch > 0.0 && h(vec2(tick, 9.0)) < uGlitch * 0.25) c = c.gbr * 1.4;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(c, vec3(l), uDesat) * uTint;
      c *= mix(1.0, smoothstep(0.95, 0.2, length(d * vec2(1.0, 0.8))), uVig);
      c *= 1.0 + (h(uv * vec2(1931.0, 1087.0) + fract(uTime * 7.31)) - 0.5) * uGrain;
      gl_FragColor = vec4(c * uFade, 1.0);
    }`,
};

export function createPost(renderer, { samples = 0 } = {}) {
  const size = renderer.getSize(new THREE.Vector2());
  const px = renderer.getPixelRatio();
  const composer = samples
    ? new EffectComposer(renderer, new THREE.WebGLRenderTarget(size.x * px, size.y * px, { type: THREE.HalfFloatType, samples }))
    : new EffectComposer(renderer);
  const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.32, 0.45, 0.9);
  const film = new ShaderPass(FilmShader);
  composer.addPass(renderPass);
  composer.addPass(bloom);
  composer.addPass(film);
  composer.addPass(new OutputPass());
  const u = film.uniforms;

  return {
    composer, bloom, u,
    setScene(scene, camera) { renderPass.scene = scene; renderPass.camera = camera; },
    setSize(w, h) { composer.setSize(w, h); },
    reset() { u.uFade.value = 0; u.uGlitch.value = 0; u.uDesat.value = 0; u.uTint.value.set(1, 1, 1); },
    render(dt, t) { u.uTime.value = t; composer.render(dt); },
  };
}
