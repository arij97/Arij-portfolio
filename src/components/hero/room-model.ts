/** The room: pictures standing in it, and its floor. Drawn sharp, once (room-scene.ts). */
import type * as T from "three";

/** Room around each picture for its blur to spread into */
const PAD = 0.75;
const SAMPLES = 44;

const PICTURE_VERT = `varying vec2 vP; varying vec3 vW; uniform vec2 uSize;
void main() {
  vP = position.xy * (uSize + ${(2 * PAD).toFixed(2)});
  vec4 w = modelMatrix * vec4(vP, 0., 1.);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// Each picture blurs itself: the average of a disc of samples as wide as it is out of focus
const PICTURE_FRAG = `varying vec2 vP; varying vec3 vW;
uniform sampler2D uMap; uniform vec2 uSize; uniform float uTexel, uBlur, uOpacity;
vec4 tap(vec2 p, float lod, float soft) {
  vec2 a = uSize * .5 - abs(p);
  return textureLod(uMap, clamp(p / uSize + .5, 0., 1.), lod) * smoothstep(-soft, soft, a.x) * smoothstep(-soft, soft, a.y);
}
void main() {
  float px = fwidth(vP.x) + 1e-5;
  float blur = uBlur;
  vec4 c = vec4(0.);
  if (blur < px * .75) c = tap(vP, max(0., log2(px / uTexel) - .4), px * .6);
  else {
    float lod = max(0., log2(blur * .42 / uTexel));
    for (int i = 0; i < ${SAMPLES}; i++) {
      float r = sqrt((float(i) + .5) / ${SAMPLES}.) * blur, a = float(i) * 2.39996;
      c += tap(vP + vec2(cos(a), sin(a)) * r, lod, blur * .22);
    }
    c /= ${SAMPLES}.;
  }
  gl_FragColor = c * uOpacity;
}`;

const FLOOR_VERT = `varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

// The site's grid on the floor, and Arij's shadow
const FLOOR_FRAG = `varying vec3 vW; uniform float uBlur;
void main() {
  float blur = uBlur;
  vec2 g = .55 - abs(fract(vW.xz / 1.1) - .5) * 1.1;
  vec2 thin = fwidth(vW.xz) * .9, wide = thin + blur * .5;
  vec2 l = (1. - smoothstep(vec2(0.), wide, g)) * (thin / wide);
  float line = max(l.x, l.y) * .2 * (1. - smoothstep(5., 20., length(vW.xz)));
  float shadow = .22 * (1. - smoothstep(.1, 1.7 + blur * 2., length((vW.xz - vec2(0., .1)) * vec2(1., 1.7))));
  gl_FragColor = vec4(0., 0., 0., shadow); // the grid is the page's now (hero-grid.tsx)
}`;

type Three = typeof T;
const FLAT = { transparent: true, depthWrite: false, depthTest: false };

/** A picture standing in the room, `w` wide; `uBlur` is how far out of focus it is (0: sharp, as it is now) */
export function makePicture(
  THREE: Three,
  map: T.Texture,
  pxW: number,
  pxH: number,
  w: number,
) {
  const material = new THREE.ShaderMaterial({
    ...FLAT,
    premultipliedAlpha: true,
    uniforms: {
      uMap: { value: map },
      uSize: { value: new THREE.Vector2(w, (w * pxH) / pxW) },
      uTexel: { value: w / pxW },
      uBlur: { value: 0 },
      uOpacity: { value: 1 },
    },
    vertexShader: PICTURE_VERT,
    fragmentShader: PICTURE_FRAG,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  mesh.frustumCulled = false; // the shader makes it bigger than its geometry
  return {
    mesh,
    set(blur: number, opacity: number) {
      material.uniforms.uBlur!.value = blur;
      material.uniforms.uOpacity!.value = opacity;
    },
  };
}

export function makeFloor(THREE: Three) {
  const material = new THREE.ShaderMaterial({
    ...FLAT,
    uniforms: { uBlur: { value: 0 } },
    vertexShader: FLOOR_VERT,
    fragmentShader: FLOOR_FRAG,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -1.48;
  mesh.renderOrder = -50;
  return {
    mesh,
    set(blur: number) {
      material.uniforms.uBlur!.value = blur;
    },
  };
}
