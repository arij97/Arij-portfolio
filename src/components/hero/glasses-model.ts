import type * as T from "three";
import { PINK } from "@/lib/brand";
import { LENS } from "./glasses-path";

/** Room around each picture for its blur to spread into */
const PAD = 0.75;
const SAMPLES = 44;

/** Is this point of the room seen through a lens? Follows the sight line back to the glasses. */
const THROUGH_LENS = `
uniform mat4 uGlasses;
float throughLens(vec3 world) {
  vec3 from = (uGlasses * vec4(cameraPosition, 1.)).xyz;
  vec3 dir = (uGlasses * vec4(world, 1.)).xyz - from;
  float t = -from.z / dir.z;
  if (t <= 0. || t >= 1.) return 0.;
  vec2 p = from.xy + dir.xy * t;
  p.x = abs(p.x) - ${LENS.cx.toFixed(3)};
  vec2 q = abs(p) - vec2(${LENS.hw.toFixed(3)}, ${LENS.hh.toFixed(3)}) + ${LENS.r.toFixed(3)};
  float edge = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - ${LENS.r.toFixed(3)};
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

/** A lens-shaped outline, grown by `by` */
function outline<P extends T.Path>(path: P, by: number): P {
  const hw = LENS.hw + by;
  const hh = LENS.hh + by;
  const r = LENS.r + by;
  path.moveTo(-hw + r, -hh);
  path.lineTo(hw - r, -hh);
  path.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
  path.lineTo(hw, hh - r);
  path.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
  path.lineTo(-hw + r, hh);
  path.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(-hw, -hh + r);
  path.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

type Point = [number, number, number];

/** Black frames with a pink square at each hinge. The arms come towards you: these are yours to put on. */
export function makeGlasses(THREE: Three) {
  const group = new THREE.Group();
  const frame = new THREE.MeshPhysicalMaterial({
    color: 0x0b0b0b,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    transparent: true,
  });
  const pink = new THREE.MeshBasicMaterial({
    color: PINK,
    transparent: true,
    toneMapped: false,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.03,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const tube = (points: Point[], radius: number) =>
    new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))),
        48,
        radius,
        14,
      ),
      frame,
    );

  const rim = outline(new THREE.Shape(), 0.105);
  rim.holes.push(outline(new THREE.Path(), 0.02));
  const rimGeometry = new THREE.ExtrudeGeometry(rim, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.022,
    bevelThickness: 0.028,
    bevelSegments: 5,
    curveSegments: 40,
  });
  const glassGeometry = new THREE.ShapeGeometry(
    outline(new THREE.Shape(), 0.02),
    32,
  );
  const arms = [-1, 1].map((side) => {
    const ring = new THREE.Mesh(rimGeometry, frame);
    ring.position.set(side * LENS.cx, 0, -0.05);
    const lens = new THREE.Mesh(glassGeometry, glass);
    lens.position.x = side * LENS.cx;
    const hinge = new THREE.Mesh(
      new THREE.BoxGeometry(0.075, 0.075, 0.03),
      pink,
    );
    hinge.position.set(side * 1.335, 0.3, 0.085);
    const arm = tube(
      [
        [side * 1.43, 0.2, 0],
        [side * 1.5, 0.2, 0.25],
        [side * 1.62, 0.2, 1.6],
        [side * 1.8, 0.2, 3.4],
        [side * 2, 0.2, 5],
      ],
      0.055,
    );
    group.add(ring, lens, hinge, arm);
    return arm;
  });
  group.add(
    tube(
      [
        [-0.16, 0.12, 0],
        [-0.07, 0.2, 0.02],
        [0.07, 0.2, 0.02],
        [0.16, 0.12, 0],
      ],
      0.062,
    ),
  );
  group.traverse((o) => {
    o.renderOrder = 100; // always in front of the room
  });

  return {
    group,
    set(scale: number, opacity: number) {
      group.scale.setScalar(scale);
      for (const a of arms) a.scale.z = 1 / scale; // on a phone too, long enough to pass you
      frame.opacity = pink.opacity = opacity;
      glass.opacity = 0.07 * opacity;
      group.visible = opacity > 0.002;
    },
  };
}
