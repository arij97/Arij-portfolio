// The three.js side of the hero keychain (keychain.tsx loads this file only once the hero is on
// screen). A metal clip and ring hang from a pivot at the top; five tags hang from the ring, each a
// thick card with a punched hole and a printed face on each side. The component owns the motion
// (swing.ts) and hands a Pose to render() every frame something changes.
// World units are css px at the focal plane: x right, y up, origin at the canvas's centre.

import {
  BufferAttribute,
  CanvasTexture,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  LinearFilter,
  Mesh,
  MeshStandardMaterial,
  Path,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { TONES, type Tag } from "./keychain-data";

const FOV = 32;
/** px: the ring's radius and how far below the pivot (the clip's top) its centre sits */
const RING_R = 46;
const RING_Y = -118;
/** px: tag thickness, and the hole's distance from the tag's top edge */
const DEPTH = 5;
const HOLE_TOP = 20;
/** rad: each tag's resting tilt, so the bunch fans out like real keys (left to right) */
const REST = [-0.42, -0.16, 0.06, 0.26, 0.48];

export type Pose = {
  /** px the keychain still sits above its rest (the drop-in) */
  y: number;
  /** the ring's swing on the clip (rad) */
  ring: number;
  /** each tag: its swing (rad, relative to the ring), how far it has turned over (0..1), a lean in depth (rad) */
  tags: { a: number; flip: number; lean: number }[];
};

export type Rect = { x: number; y: number; w: number; h: number };

export type KeychainScene = {
  resize: (w: number, h: number) => void;
  render: (pose: Pose) => void;
  /** Which tag is under a point (css px in the canvas), or null */
  pick: (x: number, y: number) => number | null;
  /** A tag's box on screen (css px in the canvas), as last rendered */
  tagRect: (i: number) => Rect;
  /** Where a tag hangs from, on screen (css px in the canvas), as last rendered */
  pivot: (i: number) => { x: number; y: number };
  dispose: () => void;
};

/** A rounded rectangle centred on (0, 0) with a round hole near its top: one tag's outline. */
function tagShape(w: number, h: number) {
  const r = Math.min(14, w * 0.14);
  const s = new Shape();
  const x0 = -w / 2,
    y0 = -h / 2;
  s.moveTo(x0 + r, y0);
  s.lineTo(x0 + w - r, y0);
  s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r);
  s.lineTo(x0 + w, y0 + h - r);
  s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
  s.lineTo(x0 + r, y0 + h);
  s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  const hole = new Path();
  hole.absarc(0, h / 2 - HOLE_TOP, 8, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
}

/** A flat face for a tag with UVs spanning its box (0..1), so a canvas texture fits it exactly. */
function faceGeometry(shape: Shape, w: number, h: number): BufferGeometry {
  const g = new ShapeGeometry(shape, 12);
  const pos = g.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uv[i * 2] = pos.getX(i) / w + 0.5;
    uv[i * 2 + 1] = pos.getY(i) / h + 0.5;
  }
  g.setAttribute("uv", new BufferAttribute(uv, 2));
  return g;
}

/** The page's font families (next/font variables), for printing on the tags. */
function families() {
  const css = getComputedStyle(document.documentElement);
  return {
    display: css.getPropertyValue("--font-archivo").trim() || "Arial Narrow, sans-serif",
    mono: css.getPropertyValue("--font-plex").trim() || "ui-monospace, monospace",
  };
}

/** One printed face: the tag's word (or the focus square) on the front, its facts on the back. */
function printFace(tag: Tag, side: "front" | "back"): CanvasTexture {
  const S = 3; // texture px per css px
  const cv = document.createElement("canvas");
  cv.width = tag.w * S;
  cv.height = tag.h * S;
  const c = cv.getContext("2d")!;
  const { face, ink } = TONES[tag.tone];
  const font = families();
  c.scale(S, S);
  c.fillStyle = face;
  c.fillRect(0, 0, tag.w, tag.h);
  c.fillStyle = ink;
  c.strokeStyle = ink;
  // everything runs up the tag, like a printed key tag, below the hole
  const top = HOLE_TOP + 16;
  const room = tag.h - top - 14;
  c.save();
  c.translate(tag.w / 2, top + room / 2);
  c.rotate(-Math.PI / 2);
  c.textAlign = "center";
  c.textBaseline = "middle";
  if (side === "front" && tag.kind === "mark") {
    // the hollow focus square with its small filled handle (pink on light tags)
    const sq = Math.min(tag.w, room) * 0.5;
    c.rotate(Math.PI / 2);
    c.strokeStyle = tag.tone === "pink" ? ink : "#ff0045";
    c.fillStyle = c.strokeStyle;
    c.lineWidth = 3;
    c.strokeRect(-sq / 2, -sq / 2, sq, sq);
    c.fillRect(sq / 2 - 3, sq / 2 - 3, 9, 9);
  } else if (side === "front") {
    const word = tag.front.toUpperCase();
    const ctx = c as CanvasRenderingContext2D & { fontStretch?: string };
    if ("fontStretch" in ctx) ctx.fontStretch = "condensed";
    let size = tag.w * 0.6;
    c.font = `800 ${size}px ${font.display}`;
    const fit = (room * 0.92) / c.measureText(word).width;
    if (fit < 1) size *= fit;
    c.font = `800 ${size}px ${font.display}`;
    c.fillText(word, 0, 2);
  } else {
    const size = 11;
    c.font = `500 ${size}px ${font.mono}`;
    const lines = tag.back.map((l) => l.toUpperCase());
    const gap = size * 1.7;
    lines.forEach((line, k) => c.fillText(line, 0, (k - (lines.length - 1) / 2) * gap));
  }
  c.restore();
  const tex = new CanvasTexture(cv);
  tex.colorSpace = SRGBColorSpace;
  tex.minFilter = LinearFilter;
  tex.anisotropy = 4;
  return tex;
}

/** null when WebGL isn't available: the hero then shows without the keychain. */
export function createKeychainScene(canvas: HTMLCanvasElement, tags: readonly Tag[]): KeychainScene | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  } catch {
    return null;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  const sun = new DirectionalLight(0xffffff, 1.4);
  sun.position.set(-300, 500, 600);
  scene.add(sun);
  const camera = new PerspectiveCamera(FOV, 1, 1, 8000);

  const owned: { geometries: BufferGeometry[]; materials: Material[]; textures: Texture[] } = {
    geometries: [],
    materials: [],
    textures: [],
  };
  const keep = <T extends BufferGeometry | Material | Texture>(x: T): T => {
    if ("isBufferGeometry" in x) owned.geometries.push(x as BufferGeometry);
    else if ("isMaterial" in x) owned.materials.push(x as Material);
    else owned.textures.push(x as Texture);
    return x;
  };

  const metal = keep(new MeshStandardMaterial({ color: 0xd9d9de, metalness: 1, roughness: 0.22 }));

  // the root swings on its pivot (the clip's top); everything hangs below it
  const root = new Group();
  scene.add(root);
  // the clip: a long link standing on the ring
  const clip = new Mesh(keep(new TorusGeometry(26, 6, 20, 64)), metal);
  clip.scale.set(1, 1.9, 1);
  clip.position.set(0, -50, 0);
  root.add(clip);
  // the ring, turned a little so it reads as round metal
  const ring = new Mesh(keep(new TorusGeometry(RING_R, 5.5, 24, 96)), metal);
  ring.position.set(0, RING_Y, 0);
  ring.rotation.set(0.35, 0.25, 0);
  root.add(ring);

  // the tags: each on a pivot on the ring's lower arc, spread a little, staggered in depth
  const holders = tags.map((tag, i) => {
    const spread = (i - (tags.length - 1) / 2) * 0.5;
    const angle = -Math.PI / 2 + spread;
    const pivot = new Group();
    pivot.position.set(Math.cos(angle) * RING_R, RING_Y + Math.sin(angle) * RING_R, (i - 2) * 16);
    root.add(pivot);
    // a small split ring through the tag's hole
    const link = new Mesh(keep(new TorusGeometry(10, 2.2, 12, 40)), metal);
    link.rotation.y = Math.PI / 2;
    link.position.y = -tag.drop / 2;
    link.scale.set(1, 1 + tag.drop / 22, 1);
    pivot.add(link);
    // the tag turns over about its long axis
    const turn = new Group();
    turn.position.y = -tag.drop;
    pivot.add(turn);
    const shape = tagShape(tag.w, tag.h);
    const tone = TONES[tag.tone];
    const body = new Mesh(
      keep(
        new ExtrudeGeometry(shape, {
          depth: DEPTH,
          bevelEnabled: true,
          bevelThickness: 1,
          bevelSize: 1,
          bevelSegments: 2,
          curveSegments: 12,
        }),
      ),
      keep(new MeshStandardMaterial({ color: tone.edge, roughness: 0.5, metalness: 0.05 })),
    );
    body.geometry.translate(0, 0, -DEPTH / 2);
    body.position.y = -(tag.h / 2 - HOLE_TOP);
    body.userData.i = i;
    turn.add(body);
    const faceGeo = keep(faceGeometry(shape, tag.w, tag.h));
    const front = new Mesh(
      faceGeo,
      keep(new MeshStandardMaterial({ map: keep(printFace(tag, "front")), roughness: 0.55, metalness: 0 })),
    );
    front.position.set(0, body.position.y, DEPTH / 2 + 1.05);
    front.userData.i = i;
    turn.add(front);
    const back = new Mesh(
      faceGeo,
      keep(new MeshStandardMaterial({ map: keep(printFace(tag, "back")), roughness: 0.55, metalness: 0 })),
    );
    back.position.set(0, body.position.y, -DEPTH / 2 - 1.05);
    back.rotation.y = Math.PI;
    back.userData.i = i;
    turn.add(back);
    return { pivot, turn, body, tag, hits: [body, front, back] };
  });

  let W = 1,
    H = 1,
    D = 1,
    scale = 1;
  const top = () => H / 2 - H * 0.16; // the pivot: clear of the header, about a sixth down
  const ray = new Raycaster();
  const ndc = new Vector2();
  const v = new Vector3();
  const toScreen = (p: Vector3) => {
    v.copy(p).project(camera);
    return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H };
  };

  return {
    resize(w, h) {
      W = Math.max(1, w);
      H = Math.max(1, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(W, H, false);
      D = H / 2 / Math.tan((FOV * Math.PI) / 360);
      camera.aspect = W / H;
      camera.position.set(0, 0, D);
      camera.lookAt(0, 0, 0);
      camera.far = D + 4000;
      camera.updateProjectionMatrix();
      // the whole keychain is about 560 px tall: a touch bigger on tall canvases, smaller on short ones
      scale = Math.min(1.2, H / 680, W / 440); // and narrow ones (phones), so the fan never clips
      root.scale.setScalar(scale);
    },
    render(pose) {
      root.position.set(0, top() + pose.y * scale, 0);
      root.rotation.z = pose.ring;
      holders.forEach((h, i) => {
        const t = pose.tags[i] ?? { a: 0, flip: 0, lean: 0 };
        h.pivot.rotation.set(t.lean, 0, (REST[i] ?? 0) + t.a);
        // turn over with a little overshoot-free ease already applied by the caller
        h.turn.rotation.y = t.flip * Math.PI + (i - 2) * 0.12;
      });
      renderer.render(scene, camera);
    },
    pick(x, y) {
      ndc.set((x / W) * 2 - 1, -(y / H) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(holders.flatMap((h) => h.hits), false)[0];
      return hit ? (hit.object.userData.i as number) : null;
    },
    tagRect(i) {
      const h = holders[i]!;
      const { w, h: th } = h.tag;
      const cy = -(th / 2 - HOLE_TOP);
      const pts = [
        [-w / 2, cy - th / 2],
        [w / 2, cy - th / 2],
        [w / 2, cy + th / 2],
        [-w / 2, cy + th / 2],
      ].map(([x, y]) => toScreen(h.turn.localToWorld(new Vector3(x, y, 0))));
      const xs = pts.map((p) => p.x),
        ys = pts.map((p) => p.y);
      const x0 = Math.min(...xs),
        y0 = Math.min(...ys);
      return { x: x0, y: y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
    },
    pivot(i) {
      return toScreen(holders[i]!.pivot.getWorldPosition(new Vector3()));
    },
    dispose() {
      owned.geometries.forEach((g) => g.dispose());
      owned.materials.forEach((m) => m.dispose());
      owned.textures.forEach((t) => t.dispose());
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
