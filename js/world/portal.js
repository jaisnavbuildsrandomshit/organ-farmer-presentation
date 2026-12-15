import * as THREE from 'three';

// A see-through doorway between two scenes (the lab monitor <-> the data world).
// The portal surface samples a render of the OTHER scene, taken by a virtual camera that
// mirrors the real camera through the doorway. Because it is sampled in screen space, it
// is a true window: when the camera reaches the screen, the frame is already the other
// world, so switching scenes at that moment is invisible. One continuous shot.

const VS = /* glsl */`
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const FS = /* glsl */`
  uniform sampler2D tPortal, tDesk;
  uniform vec2 uRes;
  uniform float uMix, uDesk, uTime;
  varying vec2 vUv;
  float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec3 world = texture2D(tPortal, gl_FragCoord.xy / uRes).rgb;
    vec3 desk = texture2D(tDesk, vUv).rgb * uDesk;
    // the desktop breaks into pixels that flip over to reveal the world behind it
    vec2 cell = floor(vUv * vec2(48.0, 28.0));
    float n = h(cell);
    float edge = uMix * 1.3 - 0.15;
    float m = step(n, edge);
    float rim = step(n, edge + 0.07) - m;
    vec3 col = mix(desk, world, m) + rim * vec3(0.5, 2.2, 2.0) * (1.0 - m);
    // faint scanline shimmer while the screen is still a screen
    col += (1.0 - m) * 0.03 * sin(vUv.y * 900.0 + uTime * 30.0);
    gl_FragColor = vec4(col, 1.0);
  }`;

export function createPortal(renderer, deskTex = null) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  const uniforms = {
    tPortal: { value: rt.texture },
    tDesk: { value: deskTex || black },
    uRes: { value: new THREE.Vector2(4, 4) },
    uMix: { value: deskTex ? 0 : 1 },
    uDesk: { value: 1.25 },
    uTime: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: FS });
  const cam = new THREE.PerspectiveCamera();
  cam.matrixAutoUpdate = false;

  const size = new THREE.Vector2();
  const N = new THREE.Vector3(), P = new THREE.Vector3(), C = new THREE.Vector3();
  const plane = new THREE.Plane(), v4 = new THREE.Vector4(), q = new THREE.Vector4();

  return {
    material, uniforms, rt,
    active: false,
    // scene: what is behind the doorway. viewCam: the real camera.
    // T: matrix taking the viewer's world into the other world.
    // gate: matrix of the doorway in the other world (its -Z points into the visible side).
    render(scene, viewCam, T, gate, t = 0) {
      renderer.getDrawingBufferSize(size);
      if (rt.width !== size.x || rt.height !== size.y) rt.setSize(size.x, size.y);
      uniforms.uRes.value.copy(size);
      uniforms.uTime.value = t;
      viewCam.updateMatrixWorld();
      cam.matrix.multiplyMatrices(T, viewCam.matrixWorld);
      cam.matrixWorld.copy(cam.matrix);
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      cam.near = viewCam.near; cam.far = viewCam.far;
      cam.projectionMatrix.copy(viewCam.projectionMatrix);
      // oblique near plane = the doorway, so nothing between the virtual camera and the door shows
      P.setFromMatrixPosition(gate);
      N.set(0, 0, -1).transformDirection(gate);
      C.setFromMatrixPosition(cam.matrixWorld);
      if (N.dot(C.clone().sub(P)) < -0.015) {
        plane.setFromNormalAndCoplanarPoint(N, P).applyMatrix4(cam.matrixWorldInverse);
        v4.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
        const e = cam.projectionMatrix.elements;
        q.x = (Math.sign(v4.x) + e[8]) / e[0];
        q.y = (Math.sign(v4.y) + e[9]) / e[5];
        q.z = -1.0;
        q.w = (1.0 + e[10]) / e[14];
        v4.multiplyScalar(2.0 / v4.dot(q));
        e[2] = v4.x; e[6] = v4.y; e[10] = v4.z + 1.0 - 0.002; e[14] = v4.w;
      }
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const prev = renderer.getRenderTarget();
      renderer.setRenderTarget(rt);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.setRenderTarget(prev);
    },
  };
}
