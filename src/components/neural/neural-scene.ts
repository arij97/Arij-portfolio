// The three.js side of the hero's neural network (neural-layer.tsx loads this file only in the
// browser, after the page is up). One particle system whose particles each know four places (a wide
// cloud, a sphere, a network, a cube: neural-math.ts); the shader blends between them, so the
// transformations are real particle motion, not video. A mirrored copy fades into the floor (the
// reflection), the network's branches are drawn as faint lines, and particles near the pointer are
// pushed aside while the nearest cell body fires a pink pulse through the structure.
// World units are css px at the focal plane; the network is built at radius 1 and scaled.

import {
  AdditiveBlending,
  DirectionalLight,
  HemisphereLight,
  Matrix4,
  PMREMGenerator,
  Ray,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineBasicMaterial,
  LineSegments,
  NormalBlending,
  PerspectiveCamera,
  Plane,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { BODY_W, KEYS } from "./key-layout";
import { CAP_TOP, createKeyboard, type KeyboardModel, type LayerName } from "./keyboard-model";
import { cloudPoints, cubePoints, growNetwork, networkPoints, spherePoints, type Vec3 } from "./neural-math";

const FOV = 35;
const BRAND = "#ff0045";

export type Frame = {
  gather: number;
  grow: number;
  fold: number;
  /** seconds of motion so far (frozen while paused) */
  time: number;
  /** rad: the network's slow turn */
  turn: number;
  /** the pointer over the canvas (css px), or null */
  pointer: { x: number; y: number } | null;
  /** 0..1 how strongly the network shows (dimmer behind text on phones) */
  dim: number;
  /** 0..1 the intro's big, centred network (1) → its place in the hero (0) */
  center: number;
  /** seconds into the intro: the keyboard's caps drop in (large once it's all arrived) */
  drop: number;
  /** 0..1 the keyboard splitting into its layers (scrolling) */
  split: number;
  /** 0..1 the keyboard shrinking away as the network folds into the cube */
  shrink: number;
};

export type NeuralScene = {
  resize: (w: number, h: number) => void;
  render: (f: Frame, dt?: number) => void;
  /** Where a point in the network's space lands on screen (css px), for the glass tags */
  project: (p: Vec3) => { x: number; y: number; behind: boolean };
  /** Where a keyboard layer's label goes (css px), or null without a keyboard */
  layerPoint: (name: LayerName, split: number) => { x: number; y: number } | null;
  /** where the network sits on screen (css px): its centre, radius, and the floor line's height */
  anchor: () => { x: number; y: number; r: number; floor: number };
  dispose: () => void;
};

const vertex = /* glsl */ `
  attribute vec3 aCloud;
  attribute vec3 aSphere;
  attribute vec3 aCube;
  attribute float aSeed;
  attribute float aPink;
  uniform float uGather, uGrow, uFold, uTime, uPx, uMirror, uFloor, uDim, uCamZ, uScale, uBoost;
  uniform vec3 uPointer;
  uniform float uPush;
  uniform vec3 uCarveR;
  uniform float uCarve;
  uniform vec3 uPulse;
  uniform float uPulseT;
  varying float vAlpha;
  varying float vPink;
  varying float vHot;
  void main() {
    vec3 p = mix(aCloud, aSphere, uGather);
    p = mix(p, position, uGrow);
    p = mix(p, aCube, uFold);
    // with the keyboard in the middle, particles inside a cocoon round it move out to its surface,
    // so the network surrounds the keyboard rather than covering it
    vec3 cq = p / uCarveR;
    float cl = length(cq);
    if (cl < 1.0) p = mix(p, p / max(cl, 0.001), uCarve);
    // a slow breath, so the structure feels alive (frozen while paused)
    p += 0.012 * vec3(sin(uTime * 0.8 + aSeed * 6.28), cos(uTime * 0.7 + aSeed * 4.0), sin(uTime * 0.6 + aSeed * 9.0));
    // the pointer pushes particles aside
    vec3 d = p - uPointer;
    float dd = length(d);
    p += (d / max(dd, 0.001)) * uPush * 0.16 * exp(-dd * dd / 0.05);
    // a pulse ring spreading from the cell that fired
    float ring = abs(distance(p, uPulse) - uPulseT * 1.6);
    vHot = (uPulseT > 0.0 && uPulseT < 1.0) ? (1.0 - smoothstep(0.0, 0.09, ring)) * (1.0 - uPulseT) : 0.0;
    vec4 world = modelMatrix * vec4(p, 1.0);
    float fade = 1.0;
    if (uMirror > 0.5) {
      // the reflection: flipped about the floor, fading with depth, like dark water
      float depth = max(0.0, world.y - uFloor);
      world.y = 2.0 * uFloor - world.y;
      fade = 0.26 * exp(-depth / (uScale * 0.55));
    }
    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;
    // out of focus while the cloud gathers: bigger, fainter; sharp once it's a sphere
    float focus = mix(3.4, 1.0, uGather);
    gl_PointSize = uPx * (2.6 + aSeed * 2.8) * uBoost * focus * (1.0 + vHot * 1.6) * (uCamZ / -mv.z);
    vAlpha = mix(0.45, 0.95, uGather) * uDim * fade;
    vPink = aPink;
  }
`;

const fragment = /* glsl */ `
  uniform vec3 uInk;
  uniform vec3 uBrand;
  varying float vAlpha;
  varying float vPink;
  varying float vHot;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.05, r);
    vec3 c = mix(uInk, uBrand, max(vPink, vHot));
    gl_FragColor = vec4(c, a * vAlpha * (1.0 + vHot));
  }
`;

/** Arij's mark as points in -1..1 (y up), sampled from its paths drawn on a small canvas */
function sampleLogo(paths: readonly string[], box: readonly number[]): [number, number][] {
  const size = 120;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (!g || typeof Path2D === "undefined") return [];
  const [x0, y0, w, h] = box as [number, number, number, number];
  const k = size / Math.max(w, h);
  g.setTransform(k, 0, 0, k, -x0 * k + (size - w * k) / 2, -y0 * k + (size - h * k) / 2);
  for (const d of paths) g.fill(new Path2D(d));
  const data = g.getImageData(0, 0, size, size).data;
  const out: [number, number][] = [];
  for (let y = 0; y < size; y += 2)
    for (let x = 0; x < size; x += 2) if (data[(y * size + x) * 4 + 3]! > 128) out.push([(x / size) * 2 - 1, 1 - (y / size) * 2]);
  return out;
}

/**
 * Build the scene on a canvas. `count` particles (fewer on phones); `mirror` draws the reflection.
 * Returns null when WebGL isn't available.
 */
export function createNeuralScene(
  canvas: HTMLCanvasElement,
  opts: {
    count: number;
    mirror: boolean;
    ink: string;
    logo: { paths: readonly string[]; box: readonly number[] };
    /** the keyboard in the middle of the network (wide screens), drawn in this font */
    keyboard: string | null;
  },
): NeuralScene | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 1, 8000);
  // stage: where the whole piece sits and how big (R); inside it the network (group) and the keyboard
  const stage = new Group();
  const group = new Group();
  stage.add(group);
  scene.add(stage);

  // the keyboard, lit like a product shot: a soft room for reflections, a key light from above-left
  let kb: KeyboardModel | null = null;
  const kbGroup = new Group();
  let envTex: { dispose: () => void } | null = null;
  if (opts.keyboard) {
    kb = createKeyboard(opts.keyboard);
    kbGroup.add(kb.group);
    stage.add(kbGroup);
    const pmrem = new PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    envTex = env;
    const key = new DirectionalLight(0xfff2ec, 2.2);
    key.position.set(-0.6, 1.4, 1.0);
    scene.add(key, new HemisphereLight(0xffffff, 0x1a1012, 0.55));
  }
  const hover = new Float32Array(KEYS.length);
  const springs = KEYS.map(() => ({ x: 0, v: 0 }));
  let lastKey = -1;
  const lean = { x: 0, y: 0, vx: 0, vy: 0 };
  const inv = new Matrix4();
  const kbRay = new Ray();
  const kbPlane = new Plane(new Vector3(0, 1, 0), -CAP_TOP);

  const n = opts.count;
  const net = growNetwork(1);
  const netPts = networkPoints(net, n, 1);
  const sphere = spherePoints(n, 0.62);
  const cloud = cloudPoints(n, 1);
  const cube = cubePoints(n, 0.62, sampleLogo(opts.logo.paths, opts.logo.box));
  const flat = (pts: Vec3[]) => new Float32Array(pts.flat());
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(flat(netPts), 3));
  geo.setAttribute("aSphere", new BufferAttribute(flat(sphere), 3));
  geo.setAttribute("aCloud", new BufferAttribute(flat(cloud), 3));
  geo.setAttribute("aCube", new BufferAttribute(flat(cube), 3));
  const seeds = new Float32Array(n);
  const pinks = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    seeds[i] = ((i * 2654435761) % 1000) / 1000;
    pinks[i] = seeds[i]! < 0.3 ? 1 : 0; // about a third pink, the rest in the ink
  }
  geo.setAttribute("aSeed", new BufferAttribute(seeds, 1));
  geo.setAttribute("aPink", new BufferAttribute(pinks, 1));
  geo.computeBoundingSphere();
  geo.boundingSphere!.radius = 10; // the shader moves points far from their base positions

  const uniforms = () => ({
    uGather: { value: 0 },
    uGrow: { value: 0 },
    uFold: { value: 0 },
    uTime: { value: 0 },
    uPx: { value: 1 },
    uMirror: { value: 0 },
    uFloor: { value: 0 },
    uDim: { value: 1 },
    uCamZ: { value: 1000 },
    uScale: { value: 200 },
    uBoost: { value: 1 },
    uPointer: { value: new Vector3(99, 99, 99) },
    uPush: { value: 0 },
    uCarveR: { value: new Vector3(0.7, 0.5, 0.5) },
    uCarve: { value: 0 },
    uPulse: { value: new Vector3() },
    uPulseT: { value: -1 },
    uInk: { value: new Color(opts.ink) },
    uBrand: { value: new Color(BRAND) },
  });
  const dark = new Color(opts.ink).getHSL({ h: 0, s: 0, l: 0 }).l > 0.5; // white ink: a dark page
  const material = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: uniforms(),
    transparent: true,
    depthWrite: false,
    blending: dark ? AdditiveBlending : NormalBlending,
  });
  const points = new Points(geo, material);
  points.frustumCulled = false;
  group.add(points);

  const mirrorMat = material.clone();
  mirrorMat.uniforms = uniforms();
  mirrorMat.uniforms.uMirror!.value = 1;
  const mirror = new Points(geo, mirrorMat);
  mirror.frustumCulled = false;
  if (opts.mirror) group.add(mirror);

  // the branches, as faint lines (only while it's a network)
  const segs = new Float32Array(net.segments.flatMap(([a, b]) => [...a, ...b]));
  const lineGeo = new BufferGeometry();
  lineGeo.setAttribute("position", new BufferAttribute(segs, 3));
  const lineMat = new LineBasicMaterial({ color: new Color(opts.ink), transparent: true, opacity: 0, depthWrite: false });
  const lines = new LineSegments(lineGeo, lineMat);
  lines.frustumCulled = false;
  group.add(lines);

  let w = 1;
  let h = 1;
  let R = 200;
  let pulse: { at: Vector3; start: number } | null = null;
  let lastPulse = -10;
  const ray = new Raycaster();
  const plane = new Plane(new Vector3(0, 0, 1), 0);
  const hit = new Vector3();
  const local = new Vector3();

  const resize = (cw: number, ch: number) => {
    w = Math.max(1, cw);
    h = Math.max(1, ch);
    const small = w < 768;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.75));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0, h / 2 / Math.tan(((FOV / 2) * Math.PI) / 180));
    camera.updateProjectionMatrix();
    // wide: on the right, beside the words; phones: centred, lower, behind them
    const wide = w >= 1024;
    hero = {
      r: wide ? Math.min(w * 0.21, h * 0.32) : Math.min(w * 0.42, h * 0.28),
      x: wide ? w * 0.22 : 0,
      y: wide ? h * 0.02 : -h * 0.16,
    };
    // the intro: big, in the middle of the screen
    intro = { r: Math.min(w * 0.46, h * 0.46), x: 0, y: 0 };
    for (const m of [material, mirrorMat]) {
      m.uniforms.uPx!.value = renderer.getPixelRatio();
      m.uniforms.uCamZ!.value = camera.position.z;
    }
  };
  let hero = { r: 200, x: 0, y: 0 };
  let intro = { r: 300, x: 0, y: 0 };
  /** Place the network between its intro spot and its hero spot */
  const place = (c: number) => {
    const k = c * c * (3 - 2 * c);
    R = hero.r + (intro.r - hero.r) * k;
    stage.scale.setScalar(R);
    stage.position.set(hero.x + (intro.x - hero.x) * k, hero.y + (intro.y - hero.y) * k, 0);
    for (const m of [material, mirrorMat]) {
      m.uniforms.uScale!.value = R;
      m.uniforms.uFloor!.value = stage.position.y - R * 1.15;
    }
  };

  const render = (f: Frame, dt = 1 / 60) => {
    place(f.center);
    group.rotation.set(0.16 + f.fold * 0.32, f.turn + f.fold * Math.PI * 0.9, 0);
    // with the keyboard, the network spreads into a wide shell round it (a sphere again as it folds)
    const shell = kb ? f.grow * (1 - f.fold) : 0;
    group.scale.set(1 + 0.6 * shell, 1 + 0.05 * shell, 1 + 0.35 * shell);
    if (kb) {
      // the keyboard leans toward the pointer on a light spring, tips toward us, and floats
      const px = f.pointer ? (f.pointer.x / w) * 2 - 1 : 0;
      const py = f.pointer ? (f.pointer.y / h) * 2 - 1 : 0;
      const hdt = Math.min(dt, 1 / 30);
      lean.vx += ((px - lean.x) * 38 - lean.vx * 8.5) * hdt;
      lean.vy += ((py - lean.y) * 38 - lean.vy * 8.5) * hdt;
      lean.x += lean.vx * hdt;
      lean.y += lean.vy * hdt;
      const show = Math.min(1, Math.max(0, (f.drop - 0.05) / 0.45)) * (1 - f.shrink);
      kbGroup.scale.setScalar(Math.max(0.0001, (1.85 / BODY_W) * show));
      kbGroup.position.set(0, -0.1 + Math.sin(f.time * 0.9) * 0.012, 0);
      kbGroup.rotation.set(0.62 - 0.22 * f.split + lean.y * 0.07, -0.08 - 0.42 * f.split + lean.x * 0.14, Math.sin(f.time * 0.55) * 0.01 - lean.x * 0.03);
      kbGroup.visible = show > 0.001;
    }
    stage.updateMatrixWorld();
    // the pointer, in the network's own space (on the plane through its centre)
    let push = 0;
    if (f.pointer) {
      ray.setFromCamera(new Vector2((f.pointer.x / w) * 2 - 1, -(f.pointer.y / h) * 2 + 1), camera);
      if (ray.ray.intersectPlane(plane.set(new Vector3(0, 0, 1), -stage.position.z), hit)) {
        local.copy(hit);
        group.worldToLocal(local);
        local.z = 0;
        push = 1;
        // the nearest cell body fires, now and then
        if (f.grow > 0.6 && f.time - lastPulse > 1.2) {
          let best: Vec3 | null = null;
          let bestD = 0.28;
          for (const s of net.somas) {
            const d = Math.hypot(s[0] - local.x, s[1] - local.y);
            if (d < bestD) {
              bestD = d;
              best = s;
            }
          }
          if (best) {
            pulse = { at: new Vector3(...best), start: f.time };
            lastPulse = f.time;
          }
        }
      }
    }
    // keys rise under the pointer (their neighbours a touch), each on a springy settle; a newly
    // hovered key fires the nearest cell of the network
    if (kb) {
      let hx = Infinity;
      let hz = Infinity;
      if (f.pointer && f.split < 0.05 && kbGroup.visible) {
        ray.setFromCamera(new Vector2((f.pointer.x / w) * 2 - 1, -(f.pointer.y / h) * 2 + 1), camera);
        inv.copy(kb.group.matrixWorld).invert();
        kbRay.copy(ray.ray).applyMatrix4(inv);
        if (kbRay.intersectPlane(kbPlane, hit)) {
          hx = hit.x;
          hz = hit.z;
        }
      }
      const on = Number.isFinite(hx) ? kb.keyAt(hx, hz) : -1;
      const hdt = Math.min(dt, 1 / 30);
      for (let i = 0; i < KEYS.length; i++) {
        const k = KEYS[i]!;
        const out = Math.hypot(Math.max(0, Math.abs(hx - k.x) - k.w / 2), Math.max(0, Math.abs(hz - k.z) - k.d / 2));
        const target = i === on ? 1 : Number.isFinite(out) ? 0.3 * Math.max(0, 1 - out / 1.4) : 0;
        const sp = springs[i]!;
        sp.v += ((target - sp.x) * 190 - sp.v * 19) * hdt;
        sp.x += sp.v * hdt;
        hover[i] = sp.x;
      }
      if (on >= 0 && on !== lastKey && f.grow > 0.6) {
        const k = KEYS[on]!;
        const at = kb.group.localToWorld(new Vector3(k.x, CAP_TOP, k.z));
        group.worldToLocal(at);
        let best: Vec3 | null = null;
        let bestD = Infinity;
        for (const sm of net.somas) {
          const d = Math.hypot(sm[0] - at.x, sm[1] - at.y, sm[2] - at.z);
          if (d < bestD) {
            bestD = d;
            best = sm;
          }
        }
        if (best) {
          pulse = { at: new Vector3(...best), start: f.time };
          lastPulse = f.time;
        }
      }
      lastKey = on;
      kb.update({ drop: f.drop, split: f.split, hover });
    }
    const pt = pulse ? (f.time - pulse.start) / 1.1 : -1;
    if (pt > 1) pulse = null;
    for (const m of [material, mirrorMat]) {
      const u = m.uniforms;
      u.uGather!.value = f.gather;
      u.uGrow!.value = f.grow;
      u.uFold!.value = f.fold;
      u.uTime!.value = f.time;
      u.uDim!.value = f.dim;
      u.uBoost!.value = 1 + f.center * 0.7; // bigger while it's the intro's centrepiece
      u.uCarve!.value = kb ? f.grow * (1 - f.shrink) : 0;
      // the cocoon, in the network's own (shell-scaled) space
      (u.uCarveR!.value as Vector3).set(1.08 / group.scale.x, 0.5 / group.scale.y, 0.72 / group.scale.z);
      u.uPush!.value += (push - u.uPush!.value) * 0.12;
      if (push) (u.uPointer!.value as Vector3).copy(local);
      if (pulse) (u.uPulse!.value as Vector3).copy(pulse.at);
      u.uPulseT!.value = pt;
    }
    lineMat.opacity = 0.34 * f.grow * (1 - f.fold) * f.dim;
    renderer.render(scene, camera);
  };

  const v = new Vector3();
  const project = (p: Vec3) => {
    v.set(...p);
    group.localToWorld(v);
    const behind = v.z < stage.position.z;
    v.project(camera);
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, behind };
  };

  return {
    resize,
    render,
    project,
    anchor: () => ({ x: w / 2 + stage.position.x, y: h / 2 - stage.position.y, r: R, floor: h / 2 - (stage.position.y - R * 1.15) }),
    layerPoint: (name, split) => {
      if (!kb || !kbGroup.visible) return null;
      kb.layerAnchor(name, split, v);
      kb.group.localToWorld(v);
      v.project(camera);
      return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
    },
    dispose: () => {
      kb?.dispose();
      envTex?.dispose();
      geo.dispose();
      lineGeo.dispose();
      material.dispose();
      mirrorMat.dispose();
      lineMat.dispose();
      renderer.dispose();
    },
  };
}
