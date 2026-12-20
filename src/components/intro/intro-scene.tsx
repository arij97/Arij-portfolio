"use client";

import { PINK } from "@/lib/brand";
import { useEffect, useRef } from "react";
import { cardSize, influence, isLabelled, revealFrame } from "./intro-grid";
import { gazeToward, glanceAt, openAt, stepGaze } from "./eyes";

export type IntroControl = {
  /** performance.now() when the card was flipped; null while it waits */
  revealAt: number | null;
};

type Props = {
  w: number;
  h: number;
  cols: number;
  rows: number;
  cell: number;
  control: { current: IntroControl };
  /** WebGL isn't there: the page shows a plain card instead */
  onUnavailable: () => void;
};

/**
 * The card's front, drawn live: a black card with two square eyes that look about the room, follow the
 * pointer while it moves and blink now and then (eyes.ts). `paint` redraws it for the eyes' openness
 * (1 open .. 0 shut) and gaze (−1..1); the texture is flagged for upload each time.
 */
function eyeFront(THREE: typeof import("three"), cw: number, ch: number, mono: string) {
  const k = 2;
  const cv = document.createElement("canvas");
  cv.width = cw * k;
  cv.height = ch * k;
  const g = cv.getContext("2d")!;
  g.scale(k, k);
  const pad = 22;
  const eyeW = cw * 0.34;
  const eyeH = eyeW * 0.88;
  const paint = (open: number, gx: number, gy: number) => {
    g.fillStyle = "#0a0a0a";
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = PINK;
    g.fillRect(0, 0, cw, 6);
    g.fillRect(pad, pad + 6, 12, 12);
    for (const cx of [cw * 0.29, cw * 0.71]) {
      const cy = ch * 0.5;
      const hh = Math.max(0.04, open) * eyeH;
      g.save();
      g.beginPath();
      g.rect(cx - eyeW / 2, cy - hh / 2, eyeW, hh);
      g.fillStyle = "#ffffff";
      g.fill();
      g.clip();
      // the pupil, looking where the gaze says, and a pink glint
      const px = cx + gx * eyeW * 0.2;
      const py = cy + gy * eyeH * 0.17;
      const ps = eyeW * 0.4;
      g.fillStyle = "#0a0a0a";
      g.fillRect(px - ps / 2, py - ps / 2, ps, ps);
      g.fillStyle = PINK;
      g.fillRect(px + ps * 0.12, py - ps * 0.38, ps * 0.22, ps * 0.22);
      g.restore();
    }
    g.fillStyle = "rgba(255,255,255,0.78)";
    g.font = `500 11px ${mono}`;
    g.textBaseline = "alphabetic";
    g.textAlign = "left";
    g.fillText("DESIGN ENGINEER", pad, ch - pad);
    tex.needsUpdate = true;
  };
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  paint(1, 0, 0);
  return { tex, paint };
}

/** The back of the card, drawn once. */
function backTexture(THREE: typeof import("three"), cw: number, ch: number, mono: string) {
  const k = 2;
  const cv = document.createElement("canvas");
  cv.width = cw * k;
  cv.height = ch * k;
  const g = cv.getContext("2d")!;
  g.scale(k, k);
  g.fillStyle = PINK;
  g.fillRect(0, 0, cw, ch);
  g.fillStyle = "#000000";
  const s = Math.round(cw * 0.2);
  g.fillRect((cw - s) / 2, (ch - s) / 2, s, s);
  g.font = `500 11px ${mono}`;
  g.textAlign = "center";
  g.fillText("BLUR TO FOCUS", cw / 2, ch - 22);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** The font stack an element with this class really gets. */
function stackOf(cls: string): string {
  const probe = document.createElement("span");
  probe.className = cls;
  document.body.appendChild(probe);
  const stack = getComputedStyle(probe).fontFamily || "sans-serif";
  probe.remove();
  return stack;
}

/**
 * The intro's three.js layer, over the page's own grid of cells: a pink tint rises under the pointer
 * and ripples out over the cells around it (the cells' pink squares swell with it), and a black
 * card with two blinking square eyes stands in the middle. It tilts toward the pointer; once flipped it turns over, grows past
 * the screen's edges and the cover fades off the page. Decorative: the real button is in intro.tsx.
 */
export function IntroScene({ w, h, cols, rows, cell, control, onUnavailable }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    let cancelled = false;
    let dispose = () => {};

    void (async () => {
      const THREE = await import("three");
      if (cancelled) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
      } catch {
        onUnavailable();
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);

      const scene = new THREE.Scene();
      // 1 unit = 1 css px at z = 0, x to the right, y up from the middle of the screen
      const fov = 30;
      const camera = new THREE.PerspectiveCamera(fov, w / h, 10, 8000);
      camera.position.z = h / 2 / Math.tan((fov * Math.PI) / 360);

      // Pink tints, one per cell, riding on the page's own cells
      const tintMat = (): InstanceType<typeof THREE.MeshBasicMaterial> => new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0, depthWrite: false });
      const tintGeo = new THREE.PlaneGeometry(cell - 2, cell - 2);
      const tints: { mesh: InstanceType<typeof THREE.Mesh>; cx: number; cy: number; col: number; row: number; v: number; el: HTMLElement | null }[] = [];
      const cells = document.querySelectorAll<HTMLElement>("[data-intro-cell]");
      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const mesh = new THREE.Mesh(tintGeo, tintMat());
          const cx = col * cell + cell / 2;
          const cy = row * cell + cell / 2;
          mesh.position.set(cx - w / 2, h / 2 - cy, 0);
          scene.add(mesh);
          tints.push({ mesh, cx, cy, col, row, v: 0, el: cells[row * cols + col] ?? null });
        }
      }

      // The card
      const { cw, ch } = cardSize(w, h);
      const mono = stackOf("font-mono");
      const side = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, toneMapped: false });
      const front = new THREE.MeshBasicMaterial({ color: 0x0a0a0a, toneMapped: false });
      const back = new THREE.MeshBasicMaterial({ color: PINK, toneMapped: false });
      const card = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 6), [side, side, side, side, front, back]);
      scene.add(card);
      const textures: InstanceType<typeof THREE.CanvasTexture>[] = [];
      let painter: ReturnType<typeof eyeFront> | null = null;
      // Fonts first, so the type on the faces is the site's own
      void document.fonts?.ready.then(() => {
        if (cancelled) return;
        painter = eyeFront(THREE, cw, ch, mono);
        const f = painter.tex;
        const b = backTexture(THREE, cw, ch, mono);
        textures.push(f, b);
        front.map = f;
        front.color.set(0xffffff);
        front.needsUpdate = true;
        back.map = b;
        back.color.set(0xffffff);
        back.needsUpdate = true;
      });

      let pointer: { x: number; y: number } | null = null;
      let pointerAt = 0;
      const onMove = (e: PointerEvent) => {
        pointer = e.pointerType === "mouse" ? { x: e.clientX, y: e.clientY } : null;
        pointerAt = performance.now();
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      const onLeave = () => (pointer = null);
      document.documentElement.addEventListener("pointerleave", onLeave);

      const tilt = { x: 0, y: 0 };
      let gaze = { x: 0, y: 0 };
      let raf = 0;
      const t0 = performance.now();
      let last = t0;
      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        // The eyes: they follow the pointer while it moves, otherwise dart about, blinking now and then
        if (painter) {
          const t = (now - t0) / 1000;
          const steer = pointer && now - pointerAt < 1200 && t < 2.2 ? gazeToward(pointer.x, pointer.y, w, h) : glanceAt(t);
          gaze = stepGaze(gaze, steer, dt);
          painter.paint(openAt(t), gaze.x, gaze.y);
        }
        const k = 1 - Math.exp(-dt * 10);
        // Hover ripple
        for (const t of tints) {
          const target = pointer ? influence((pointer.x - t.cx) / cell, (pointer.y - t.cy) / cell) : 0;
          t.v += (target - t.v) * k;
          if (t.v < 0.002) t.v = 0;
          (t.mesh.material as InstanceType<typeof THREE.MeshBasicMaterial>).opacity = (isLabelled(t.col) ? 0.12 : 0.09) * t.v;
          t.el?.style.setProperty("--h", t.v.toFixed(3));
        }
        // The card: tilts toward the pointer, then (once flipped) turns over and grows
        const r = control.current.revealAt === null ? null : revealFrame(Math.max(0, (now - control.current.revealAt) / 1000));
        const tx = pointer ? Math.max(-1, Math.min(1, (pointer.x - w / 2) / (w / 2))) : 0;
        const ty = pointer ? Math.max(-1, Math.min(1, (pointer.y - h / 2) / (h / 2))) : 0;
        tilt.x += (tx - tilt.x) * k;
        tilt.y += (ty - tilt.y) * k;
        const calm = r ? 1 - r.flip : 1;
        card.rotation.y = tilt.x * 0.3 * calm + (r ? Math.PI * r.flip : 0);
        card.rotation.x = -tilt.y * 0.2 * calm;
        const cover = Math.max(w / cw, h / ch) * 1.6;
        card.scale.setScalar(1 + (r ? r.grow * (cover - 1) : 0));
        renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);

      dispose = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        tintGeo.dispose();
        tints.forEach((t) => (t.mesh.material as InstanceType<typeof THREE.Material>).dispose());
        card.geometry.dispose();
        [side, front, back].forEach((m) => m.dispose());
        textures.forEach((t) => t.dispose());
        renderer.dispose();
      };
    })();

    return () => {
      cancelled = true;
      dispose();
    };
  }, [w, h, cols, rows, cell, control, onUnavailable]);

  return <canvas ref={canvas} aria-hidden="true" data-testid="intro-scene-canvas" className="pointer-events-none absolute inset-0 size-full" />;
}
