// The hero computer (after the Cathode studio's retro machine, in Arij's design), built in
// three.js in centimetres: a black case with a deep, curved CRT showing her work, three chunky keys
// (←, a pink ●, →), a pink power light, a ticker scrolling under the screen and three die-cut
// stickers. The screen is a shader: a slight bulge, scan lines, a faint colour fringe and glare,
// pictures changing through a blur → focus pull, and big pixels when the camera flies in.
// neural-scene.ts owns it; this file knows nothing of the page.

import {
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  Vector3,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SLIDES, STICKERS, TICKER } from "./screen-slides";

/** cm: the case, and the screen in its face (centre height above the case's middle) */
export const CASE = { w: 36, h: 30, d: 28 } as const;
export const SCREEN = { w: 26, h: 19.5, y: 3.2, bulge: 0.9 } as const;
const FRONT = CASE.d / 2;
const KEY_Y = -11.4;
const KEY_X = [5.6, 10.1, 14.6];
const PINK = "#ff0045";

export type Fonts = { display: string; mono: string; sans: string };
export type ComputerState = {
  /** seconds into the intro: it drops in, then the screen powers on */
  drop: number;
  /** seconds of motion (frozen while paused), for the ticker and the rolling bar */
  time: number;
  /** each key: 0..1 how far it's pressed */
  press: readonly number[];
  /** the picture showing, the one it's changing from, and 0..1 through the change */
  slide: number;
  from: number;
  change: number;
  /** 0..1 the picture breaking into big pixels */
  pixel: number;
};

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
const backOut = (x: number) => {
  const s = 1.4;
  const t = clamp01(x) - 1;
  return t * t * ((s + 1) * t + s) + 1;
};

const screenVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const screenFragment = /* glsl */ `
  uniform sampler2D uA;
  uniform sampler2D uB;
  uniform float uChange;
  uniform float uOn;
  uniform float uPix;
  uniform float uTime;
  varying vec2 vUv;
  vec3 pic(vec2 uv, float bias) {
    float k = smoothstep(0.35, 0.65, uChange);
    return mix(texture2D(uA, uv, bias).rgb, texture2D(uB, uv, bias).rgb, k);
  }
  void main() {
    // the tube's bulge
    vec2 q = vUv - 0.5;
    vec2 uv = q * (1.0 - 0.12 * dot(q, q)) + 0.5;
    // big pixels as the camera flies in
    if (uPix > 0.001) {
      vec2 cells = vec2(mix(420.0, 16.0, uPix), mix(315.0, 12.0, uPix));
      uv = (floor(uv * cells) + 0.5) / cells;
    }
    // blur → focus while the picture changes (through the texture's mips)
    float bias = sin(3.14159 * uChange) * 5.0;
    float f = 0.0016;
    vec3 c = vec3(pic(uv + vec2(f, 0.0), bias).r, pic(uv, bias).g, pic(uv - vec2(f, 0.0), bias).b);
    c *= 0.88 + 0.12 * sin(uv.y * 760.0);                       // scan lines
    c *= 1.0 - 0.05 * smoothstep(0.0, 0.08, abs(fract(uv.y * 0.6 - uTime * 0.08) - 0.5) - 0.42); // a rolling bar
    c *= mix(0.6, 1.0, smoothstep(0.78, 0.3, length(q)));       // darker toward the tube's edge
    c += 0.07 * smoothstep(0.38, 0.0, length(vUv - vec2(0.28, 0.8))); // glare
    // power on: a bright line opens out to the full picture
    float open = smoothstep(0.0, 1.0, uOn);
    float band = 1.0 - smoothstep(open * 0.5, open * 0.5 + 0.01, abs(vUv.y - 0.5));
    c = mix(vec3(1.0, 0.85, 0.9) * band, c * band, smoothstep(0.15, 0.6, uOn));
    gl_FragColor = vec4(c * (0.25 + 0.75 * open), 1.0);
  }
`;

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, g: c.getContext("2d")! };
}

/** One picture for the screen: a screenshot cropped to fill, or a title card in Arij's style */
function slideTexture(i: number, fonts: Fonts) {
  const { c, g } = canvas(1024, 768);
  const tex = new CanvasTexture(c);
  const s = SLIDES[i]!;
  g.fillStyle = "#050506";
  g.fillRect(0, 0, 1024, 768);
  if (s.kind === "title") {
    g.fillStyle = PINK;
    g.fillRect(72, 96, 22, 22);
    g.fillStyle = "#f5f5f5";
    g.font = `500 30px ${fonts.mono}`;
    g.fillText(`${String(i + 1).padStart(2, "0")} / ${String(SLIDES.length).padStart(2, "0")}`, 112, 118);
    g.fillStyle = PINK;
    g.font = `800 ${s.title.length > 12 ? 104 : 132}px ${fonts.display}`;
    const words = s.title.toUpperCase().split(" ");
    let line = "";
    let y = 330;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (g.measureText(test).width > 880 && line) {
        g.fillText(line, 72, y);
        line = w;
        y += 120;
      } else line = test;
    }
    g.fillText(line, 72, y);
    g.fillStyle = "#d4d4d4";
    g.font = `500 34px ${fonts.mono}`;
    g.fillText(s.sub.toUpperCase(), 72, 680);
  } else {
    const img = new Image();
    img.onload = () => {
      const k = Math.max(1024 / img.width, 768 / img.height);
      const w = img.width * k;
      const h = img.height * k;
      g.drawImage(img, (1024 - w) / 2, 0, w, h); // top-aligned: the screens' headers stay in view
      tex.needsUpdate = true;
    };
    img.src = s.src;
  }
  return tex;
}

function pill(text: string, bg: string, ink: string, font: string, w = 512, h = 140) {
  const { c, g } = canvas(w, h);
  g.fillStyle = bg;
  g.beginPath();
  g.roundRect(4, 4, w - 8, h - 8, (h - 8) / 2);
  g.fill();
  g.fillStyle = ink;
  g.font = `700 ${h * 0.34}px ${font}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, w / 2, h / 2 + 2);
  return new CanvasTexture(c);
}

export type ComputerModel = ReturnType<typeof createComputer>;

export function createComputer(fonts: Fonts, logo: { paths: readonly string[]; box: readonly number[] }) {
  const group = new Group();
  const body = new Group();
  group.add(body);
  const disposables: { dispose: () => void }[] = [];
  const keep = <T extends BufferGeometry | Material | Texture>(x: T) => (disposables.push(x), x);

  const mats = {
    case: keep(new MeshStandardMaterial({ color: 0x151517, roughness: 0.42, metalness: 0.08 })),
    bezel: keep(new MeshStandardMaterial({ color: 0x070708, roughness: 0.85 })),
    key: keep(new MeshStandardMaterial({ color: 0x1c1c1f, roughness: 0.55 })),
    keyPink: keep(new MeshStandardMaterial({ color: new Color(PINK), roughness: 0.5 })),
    led: keep(new MeshBasicMaterial({ color: new Color(PINK) })),
  };

  /* the case: a chunky rounded box, the bezel recessed into its face */
  const caseMesh = new Mesh(keep(new RoundedBoxGeometry(CASE.w, CASE.h, CASE.d, 5, 2.4)), mats.case);
  const bezel = new Mesh(keep(new RoundedBoxGeometry(SCREEN.w + 3.4, SCREEN.h + 3.4, 1.2, 4, 1.4)), mats.bezel);
  bezel.position.set(0, SCREEN.y, FRONT - 0.35);
  body.add(caseMesh, bezel);

  /* the screen: a curved glass, the picture drawn by the shader */
  const screenGeo = keep(new PlaneGeometry(SCREEN.w, SCREEN.h, 32, 24));
  const pos = screenGeo.attributes.position!;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (SCREEN.w / 2);
    const y = pos.getY(i) / (SCREEN.h / 2);
    pos.setZ(i, SCREEN.bulge * (1 - x * x * 0.6) * (1 - y * y * 0.6));
  }
  screenGeo.computeVertexNormals();
  const slides = SLIDES.map((_, i) => keep(slideTexture(i, fonts)));
  const screenMat = keep(
    new ShaderMaterial({
      vertexShader: screenVertex,
      fragmentShader: screenFragment,
      uniforms: {
        uA: { value: slides[0] },
        uB: { value: slides[0] },
        uChange: { value: 0 },
        uOn: { value: 0 },
        uPix: { value: 0 },
        uTime: { value: 0 },
      },
    }),
  );
  const screen = new Mesh(screenGeo, screenMat);
  screen.position.set(0, SCREEN.y, FRONT + 0.3);
  body.add(screen);

  /* the keys: ←, a pink ●, → on the ledge under the screen */
  const keyGeo = keep(new RoundedBoxGeometry(3.8, 3.0, 2.2, 3, 0.55));
  const legends = ["←", "●", "→"].map((t, k) => {
    const { c, g } = canvas(128, 128);
    g.fillStyle = k === 1 ? "#0a0a0a" : "#f2f2f2";
    g.font = `600 ${k === 1 ? 54 : 72}px ${fonts.sans}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(t, 64, 66);
    return keep(new CanvasTexture(c));
  });
  const keys = KEY_X.map((x, k) => {
    const key = new Group();
    key.add(new Mesh(keyGeo, k === 1 ? mats.keyPink : mats.key));
    const face = new Mesh(keep(new PlaneGeometry(2.6, 2.2)), keep(new MeshBasicMaterial({ map: legends[k], transparent: true })));
    face.position.z = 1.11;
    key.add(face);
    key.position.set(x, KEY_Y, FRONT + 0.7);
    body.add(key);
    return key;
  });

  /* the power light */
  const led = new Mesh(keep(new CylinderGeometry(0.45, 0.45, 0.3, 20)), mats.led);
  led.rotation.x = Math.PI / 2;
  led.position.set(-15.2, KEY_Y, FRONT + 0.1);
  body.add(led);

  /* the ticker under the screen, scrolling slowly */
  const { c: tc, g: tg } = canvas(2048, 96);
  tg.fillStyle = "#070708";
  tg.fillRect(0, 0, 2048, 96);
  tg.fillStyle = PINK;
  tg.font = `500 44px ${fonts.mono}`;
  tg.textBaseline = "middle";
  const run = TICKER.repeat(4);
  tg.fillText(run, 0, 50);
  const tickerTex = keep(new CanvasTexture(tc));
  tickerTex.wrapS = RepeatWrapping;
  tickerTex.repeat.set(0.5, 1);
  const ticker = new Mesh(keep(new PlaneGeometry(17, 1.6)), keep(new MeshBasicMaterial({ map: tickerTex })));
  ticker.position.set(-4.2, KEY_Y, FRONT + 0.02);
  body.add(ticker);

  /* die-cut stickers: Blur → Focus over the bezel's corner, the trio on top, the logo on the side */
  const stickerMat = (map: Texture) => keep(new MeshStandardMaterial({ map, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  const focus = new Mesh(keep(new PlaneGeometry(8.4, 2.3)), stickerMat(keep(pill(STICKERS.focus, PINK, "#0a0a0a", fonts.mono))));
  focus.position.set(-11.2, SCREEN.y - SCREEN.h / 2 - 0.9, FRONT + 0.75);
  focus.rotation.z = 0.16;
  const trio = new Mesh(keep(new PlaneGeometry(9.6, 2.3)), stickerMat(keep(pill(STICKERS.trio, "#f2f2f2", "#0a0a0a", fonts.mono))));
  trio.rotation.set(-Math.PI / 2, 0, 0.12);
  trio.position.set(8, CASE.h / 2 + 0.02, 5);
  const { c: lc, g: lg } = canvas(256, 256);
  lg.fillStyle = PINK;
  lg.beginPath();
  lg.arc(128, 128, 124, 0, Math.PI * 2);
  lg.fill();
  if (typeof Path2D !== "undefined") {
    const [x0, y0, w, h] = logo.box as [number, number, number, number];
    const k = 130 / Math.max(w, h);
    lg.setTransform(k, 0, 0, k, 128 - (x0 + w / 2) * k, 128 - (y0 + h / 2) * k);
    lg.fillStyle = "#0a0a0a";
    for (const d of logo.paths) lg.fill(new Path2D(d));
  }
  const logoSticker = new Mesh(keep(new PlaneGeometry(7, 7)), stickerMat(keep(new CanvasTexture(lc))));
  logoSticker.rotation.y = Math.PI / 2;
  logoSticker.rotation.z = -0.2;
  logoSticker.position.set(CASE.w / 2 + 0.02, 4, 4);
  body.add(focus, trio, logoSticker);

  function update(st: ComputerState) {
    // it drops in from above with a little bounce, then the screen powers on
    const land = backOut((st.drop - 0.5) / 0.8);
    body.position.y = 38 * (1 - land);
    body.scale.setScalar(Math.max(0.001, smooth((st.drop - 0.45) * 4)));
    const u = screenMat.uniforms;
    u.uOn!.value = smooth((st.drop - 1.35) / 0.7);
    u.uTime!.value = st.time;
    u.uPix!.value = st.pixel;
    u.uA!.value = slides[st.from];
    u.uB!.value = slides[st.slide];
    u.uChange!.value = st.change;
    tickerTex.offset.x = (st.time * 0.012) % 1;
    keys.forEach((key, k) => (key.position.z = FRONT + 0.7 - (st.press[k] ?? 0) * 0.9));
  }

  /** A key's face, in the model's space (for the buttons over it and the network's pulse) */
  const keyPoint = (k: number, out: Vector3) => out.set(KEY_X[k]!, KEY_Y, FRONT + 1.8);
  /** The middle of the screen's glass */
  const screenPoint = (out: Vector3) => out.set(0, SCREEN.y, FRONT + 0.3 + SCREEN.bulge);

  return { group, update, keyPoint, screenPoint, dispose: () => disposables.forEach((d) => d.dispose()) };
}
