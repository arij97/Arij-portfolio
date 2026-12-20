import type * as T from "three";
import { LENS, lensOutline, LOWER, UPPER } from "./glasses-path";

/** Room around each picture for its blur to spread into */
const PAD = 0.75;
const SAMPLES = 44;

const f = (n: number) => n.toFixed(4); // a number the shader reads as a decimal

/** Is this point of the room seen through a lens? Follows the sight line back to the glasses. */
const THROUGH_LENS = `
uniform mat4 uGlasses;
float smax(float a, float b) { float h = max(${f(LENS.soft)} - abs(a - b), 0.) / ${f(LENS.soft)}; return max(a, b) + h * h * ${f(LENS.soft)} * .25; }
float throughLens(vec3 world) {
  vec3 from = (uGlasses * vec4(cameraPosition, 1.)).xyz;
  vec3 dir = (uGlasses * vec4(world, 1.)).xyz - from;
  float t = -from.z / dir.z;
  if (t <= 0. || t >= 1.) return 0.;
  vec2 p = from.xy + dir.xy * t;
  p.x = abs(abs(p.x) - ${f(LENS.cx)});
  vec2 q = vec2(p.x, p.y - ${f(LENS.low)}), lower = vec2(${f(LOWER.x)}, ${f(LOWER.y)});
  float bottom = (lower.x * q.y - lower.y * q.x > 0. ? dot(q, lower) : length(q)) - ${f(LENS.r)};
  float side = dot(vec2(p.x - ${f(LENS.tip)}, p.y), vec2(${f(UPPER.x)}, ${f(UPPER.y)}));
  float edge = smax(smax(bottom, side), p.y - ${f(LENS.top)});
  return 1. - smoothstep(-.012, .012, edge);
}`;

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
${THROUGH_LENS}
vec4 tap(vec2 p, float lod, float soft) {
  vec2 a = uSize * .5 - abs(p);
  return textureLod(uMap, clamp(p / uSize + .5, 0., 1.), lod) * smoothstep(-soft, soft, a.x) * smoothstep(-soft, soft, a.y);
}
void main() {
  float px = fwidth(vP.x) + 1e-5;
  float blur = uBlur * (1. - throughLens(vW));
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
${THROUGH_LENS}
void main() {
  float blur = uBlur * (1. - throughLens(vW));
  vec2 g = .55 - abs(fract(vW.xz / 1.1) - .5) * 1.1;
  vec2 thin = fwidth(vW.xz) * .9, wide = thin + blur * .5;
  vec2 l = (1. - smoothstep(vec2(0.), wide, g)) * (thin / wide);
  float line = max(l.x, l.y) * .2 * (1. - smoothstep(5., 20., length(vW.xz)));
  float shadow = .22 * (1. - smoothstep(.1, 1.7 + blur * 2., length((vW.xz - vec2(0., .1)) * vec2(1., 1.7))));
  gl_FragColor = vec4(0., 0., 0., max(line, shadow));
}`;

type Three = typeof T;
/** The glasses' place, inverted: shared by everything seen through them */
type Through = { value: T.Matrix4 };
const FLAT = { transparent: true, depthWrite: false, depthTest: false };

/** A picture standing in the room, `w` wide; `uBlur` is how far out of focus it is outside the lenses */
export function makePicture(
  THREE: Three,
  map: T.Texture,
  pxW: number,
  pxH: number,
  w: number,
  uGlasses: Through,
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
      uGlasses,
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

export function makeFloor(THREE: Three, uGlasses: Through) {
  const material = new THREE.ShaderMaterial({
    ...FLAT,
    uniforms: { uBlur: { value: 0 }, uGlasses },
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

type Point = [number, number, number];

/** Fine wire frames in a neutral metal, after Arij's own pair. The arms come towards you: these are yours to put on. */
export function makeGlasses(THREE: Three) {
  const group = new THREE.Group();
  const wire = new THREE.MeshStandardMaterial({
    color: 0x7d7772, // a warm grey
    metalness: 1,
    roughness: 0.28,
    transparent: true,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.03,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const tube = (points: Point[], closed = false) =>
    new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          points.map((p) => new THREE.Vector3(...p)),
          closed,
        ),
        closed ? 220 : 48,
        0.017,
        12,
        closed,
      ),
      wire,
    );

  const edge = lensOutline(96);
  const glassGeometry = new THREE.ShapeGeometry(
    new THREE.Shape(edge.map((p) => new THREE.Vector2(p.x, p.y))),
  );
  const tip = LENS.cx + edge[0]!.x; // the outer point of each lens
  const inner = LENS.cx - edge[0]!.x;
  const arms = [-1, 1].map((side) => {
    const rim = tube(
      edge.map((p) => [p.x, p.y, 0]),
      true,
    );
    const lens = new THREE.Mesh(glassGeometry, glass);
    rim.position.x = lens.position.x = side * LENS.cx;
    const arm = tube([
      [side * tip, 0, 0],
      [side * (tip + 0.05), 0.02, 0.15],
      [side * (tip + 0.18), 0.1, 1.6],
      [side * (tip + 0.36), 0.15, 3.4],
      [side * (tip + 0.56), 0.15, 5],
    ]);
    group.add(rim, lens, arm);
    return arm;
  });
  // The bridge: short and straight, from point to point
  group.add(
    tube([
      [-inner, 0, 0],
      [inner, 0, 0],
    ]),
  );
  group.traverse((o) => {
    o.renderOrder = 100; // always in front of the room
  });

  return {
    group,
    set(scale: number, opacity: number) {
      group.scale.setScalar(scale);
      for (const a of arms) a.scale.z = 1 / scale; // on a phone too, long enough to pass you
      wire.opacity = opacity;
      glass.opacity = 0.07 * opacity;
      group.visible = opacity > 0.002;
    },
  };
}
