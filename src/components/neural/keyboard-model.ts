// The hero keyboard (after Uberdesigner's Vibetyper brief, in Arij's design), built in three.js
// in centimetres: an aluminium case, a plate, a smoked switch under every key, black caps (the pink
// row in #ff0045) with their legends drawn in code, and a pink light pool under every key. Plain
// per-key state (drop, hover, glow) becomes instance matrices once per frame. neural-scene.ts owns
// it; this file knows nothing of the page.

import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  BoxGeometry,
  InstancedBufferAttribute,
  Quaternion,
  Shape,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import { BODY_D, BODY_W, KEYS, U } from "./key-layout";

/** cm: where each layer sits when assembled, and how far it travels when the keyboard splits */
export const LAYERS = {
  caps: { y: 1.62, lift: 6.4 },
  switches: { y: 1.24, lift: 3.8 },
  plate: { y: 1.1, lift: 1.4 },
  case: { y: 0, lift: -2.0 },
} as const;
export type LayerName = keyof typeof LAYERS;
const CAP_H = 0.5;
export const CAP_TOP = LAYERS.caps.y + CAP_H;
const CASE_H = 1.1;
const PINK = new Color("#ff0045");
const BLACK = new Color("#121214");

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
/** gsap's back.out(1.3), by hand: a small overshoot as a cap lands */
const backOut = (x: number) => {
  const s = 1.3;
  const t = clamp01(x) - 1;
  return t * t * ((s + 1) * t + s) + 1;
};

function rrect(w: number, d: number, r: number) {
  const s = new Shape();
  const x0 = -w / 2;
  const y0 = -d / 2;
  r = Math.min(r, w / 2 - 1e-3, d / 2 - 1e-3);
  s.moveTo(x0 + r, y0);
  s.lineTo(x0 + w - r, y0);
  s.absarc(x0 + w - r, y0 + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x0 + w, y0 + d - r);
  s.absarc(x0 + w - r, y0 + d - r, r, 0, Math.PI / 2, false);
  s.lineTo(x0 + r, y0 + d);
  s.absarc(x0 + r, y0 + d - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x0, y0 + r);
  s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** A rounded, bevelled slab w × d × h lying in XZ, its underside on y = 0 */
function slab(w: number, d: number, h: number, r: number, bevel: number, segs = 6) {
  const g = new ExtrudeGeometry(rrect(w - 2 * bevel, d - 2 * bevel, Math.max(0.02, r - bevel)), {
    depth: Math.max(0.001, h - 2 * bevel),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: segs,
  });
  g.rotateX(-Math.PI / 2);
  g.translate(0, bevel, 0);
  g.computeVertexNormals();
  return g;
}

/** The legends: one cell per key on a canvas, drawn in the site's sans; each key gets a uv rect */
function drawLegends(font: string) {
  const W = 2048;
  const H = 1024;
  const PX = 52; // px per cm
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  const rects = new Float32Array(KEYS.length * 4);
  let x = 0;
  let y = 0;
  let shelf = 0;
  KEYS.forEach((k, i) => {
    const w = Math.ceil(k.w * PX);
    const h = Math.ceil(k.d * PX);
    if (x + w + 4 > W) {
      x = 0;
      y += shelf + 4;
      shelf = 0;
    }
    const L = k.legend;
    const unit = U * PX;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.textBaseline = "middle";
    if (L.main && L.top) {
      g.textAlign = "center";
      g.font = `500 ${unit * 0.25}px ${font}`;
      g.fillText(L.top, x + w / 2, y + h * 0.3);
      g.fillText(L.main, x + w / 2, y + h * 0.66);
    } else if (L.main) {
      g.textAlign = "center";
      g.font = `500 ${unit * 0.38}px ${font}`;
      g.fillText(L.main, x + w / 2, y + h / 2);
    } else if (L.small) {
      const centred = L.pink || L.half || k.row === 0 || L.small.length <= 2;
      g.font = `${L.pink ? 700 : 500} ${unit * (L.pink ? 0.19 : k.row === 0 ? 0.17 : L.half ? 0.22 : 0.17)}px ${font}`;
      g.textAlign = centred ? "center" : "left";
      g.fillText(L.pink ? L.small.toUpperCase() : L.small, centred ? x + w / 2 : x + unit * 0.14, centred ? y + h / 2 : y + h - unit * 0.17);
    }
    g.restore();
    rects.set([x / W, 1 - (y + h) / H, w / W, h / H], i * 4);
    x += w + 4;
    shelf = Math.max(shelf, h);
  });
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, rects };
}

/** A soft round pool of light, for under each key */
function poolTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.55, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
}

export type KeyboardState = {
  /** seconds into the intro: the caps drop onto their switches in a wave */
  drop: number;
  /** 0..1 the keyboard splitting into its layers */
  split: number;
  /** per key: 0..1 (springs past 1) how far it has risen under the pointer */
  hover: Float32Array;
};

export type KeyboardModel = ReturnType<typeof createKeyboard>;

export function createKeyboard(font: string) {
  const group = new Group();
  const N = KEYS.length;
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends BufferGeometry | Material | Texture>(x: T) => (disposables.push(x), x);

  const mats = {
    case: keep(new MeshStandardMaterial({ color: 0x161618, metalness: 0.75, roughness: 0.34 })),
    plate: keep(new MeshStandardMaterial({ color: 0x1d1d20, metalness: 0.6, roughness: 0.45 })),
    switch: keep(new MeshStandardMaterial({ color: 0x241c1f, metalness: 0, roughness: 0.25, emissive: PINK, emissiveIntensity: 0.06 })),
    cap: keep(new MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.58 })),
    legend: keep(new MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })),
    pool: keep(new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, color: 0xffffff })),
  };

  /* the case and plate */
  const caseMesh = new Mesh(keep(slab(BODY_W, BODY_D, CASE_H, 0.9, 0.06, 10)), mats.case);
  const plateMesh = new Mesh(keep(slab(BODY_W - 0.9, BODY_D - 0.9, 0.14, 0.5, 0.02, 8)), mats.plate);
  const caseGroup = new Group().add(caseMesh);
  const plateGroup = new Group().add(plateMesh);
  group.add(caseGroup, plateGroup);

  /* a smoked switch under every key */
  const switches = new InstancedMesh(keep(new BoxGeometry(1.36, 0.4, 1.36).translate(0, 0.2, 0)), mats.switch, N);
  group.add(switches);

  /* caps: one instanced mesh per cap size, so corners never stretch */
  const sizes = new Map<string, number[]>();
  KEYS.forEach((k, i) => {
    const id = `${k.w.toFixed(2)}x${k.d.toFixed(2)}`;
    sizes.set(id, [...(sizes.get(id) ?? []), i]);
  });
  const capRef: { mesh: InstancedMesh; slot: number }[] = new Array(N);
  for (const ids of sizes.values()) {
    const k0 = KEYS[ids[0]!]!;
    const mesh = new InstancedMesh(keep(slab(k0.w, k0.d, CAP_H, 0.2, 0.1, 6)), mats.cap, ids.length);
    ids.forEach((ki, slot) => {
      capRef[ki] = { mesh, slot };
      mesh.setColorAt(slot, KEYS[ki]!.legend.pink ? PINK : BLACK);
    });
    group.add(mesh);
  }
  const capMeshes = [...new Set(capRef.map((c) => c.mesh))];

  /* legends: one plane per key, its uv rect into the atlas; white on black, black on pink */
  const { tex, rects } = drawLegends(font);
  keep(tex);
  mats.legend.map = tex;
  const legendGeo = keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  legendGeo.setAttribute("aUvRect", new InstancedBufferAttribute(rects, 4));
  mats.legend.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec4 aUvRect;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv = aUvRect.xy + uv * aUvRect.zw;");
  };
  const legends = new InstancedMesh(legendGeo, mats.legend, N);
  legends.renderOrder = 2;
  KEYS.forEach((k, i) => legends.setColorAt(i, k.legend.pink ? new Color(0x111111) : new Color(0xf2f2f2)));
  group.add(legends);

  /* the light pools on the plate, glowing round each cap */
  mats.pool.map = keep(poolTexture());
  const pools = new InstancedMesh(keep(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), mats.pool, N);
  pools.renderOrder = 1;
  group.add(pools);

  for (const m of [switches, legends, pools, ...capMeshes]) m.frustumCulled = false;

  // the caps arrive in one wave from left to right, the rows a beat apart
  const startOf = KEYS.map((k) => 0.45 + ((k.x + BODY_W / 2) / BODY_W) * 1.3 + Math.abs(k.row - 2.5) * 0.04);
  const m = new Matrix4();
  const m2 = new Matrix4();
  const p = new Vector3();
  const s = new Vector3();
  const q = new Quaternion();
  const col = new Color();

  function update(st: KeyboardState) {
    const lift = (name: LayerName) => LAYERS[name].y + LAYERS[name].lift * st.split;
    // caps peel away row by row, back row first
    const capLift = (row: number) => smooth(st.split * 1.4 - row * 0.07);
    caseGroup.position.y = lift("case");
    plateGroup.position.y = lift("plate");
    const swY = lift("switches");
    const poolY = lift("plate") + 0.15;
    for (let i = 0; i < N; i++) {
      const k = KEYS[i]!;
      const b = (st.drop - startOf[i]!) / 0.5;
      const land = backOut(b);
      const hover = st.hover[i]!;
      const y = LAYERS.caps.y + LAYERS.caps.lift * capLift(k.row) + 5.5 * (1 - land) + hover * 0.32;
      const show = smooth(b * 3.5);
      p.set(k.x, y, k.z);
      s.setScalar(Math.max(0.001, show));
      m.compose(p, q.identity(), s);
      capRef[i]!.mesh.setMatrixAt(capRef[i]!.slot, m);
      // the legend lies on the cap's top face
      m2.makeScale(k.w - 0.32, 1, k.d - 0.32).setPosition(0, CAP_H + 0.004, 0);
      m2.premultiply(m);
      legends.setMatrixAt(i, m2);
      // the switch
      p.set(k.x, swY, k.z);
      s.set(1, 1, Math.min(1, (k.d + 0.1) / 1.5));
      m.compose(p, q, s);
      switches.setMatrixAt(i, m);
      // the pool: a flare as the cap lands, brighter under the pointer
      const since = st.drop - (startOf[i]! + 0.3);
      const flare = since > 0 ? (1 - Math.exp(-since * 30)) * Math.exp(-since * 4) : 0;
      const glow = (b < 1 ? 0.9 : 0.32) + flare * 0.9 + Math.max(0, hover) * 1.1 + st.split * 0.25;
      p.set(k.x, poolY, k.z);
      s.set(k.w * 1.25, 1, k.d * 1.3);
      m.compose(p, q, s);
      pools.setMatrixAt(i, m);
      pools.setColorAt(i, col.copy(PINK).multiplyScalar(glow));
    }
    for (const mesh of [switches, legends, pools, ...capMeshes]) mesh.instanceMatrix.needsUpdate = true;
    pools.instanceColor!.needsUpdate = true;
  }

  /** Which key is under a point on the keytops (keyboard space, cm), or -1 */
  const keyAt = (x: number, z: number) => KEYS.findIndex((k) => Math.abs(x - k.x) <= k.w / 2 + 0.15 && Math.abs(z - k.z) <= k.d / 2 + 0.15);

  /** A layer's back-left corner at its current height (keyboard space), for its label */
  const layerAnchor = (name: LayerName, split: number, out: Vector3) =>
    out.set(-BODY_W / 2, LAYERS[name].y + LAYERS[name].lift * split + (name === "caps" ? CAP_H / 2 : 0.2), 0);

  return {
    group,
    update,
    keyAt,
    layerAnchor,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
