"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CAM, ROOM, STILL_P, cameraZ, lean, pinProgress, walkProgress } from "./hero-room-math";

const PINK = "#ff0045";
const INK = "#0a0a0a";
/** The 3 × 3 squares' lit ones: the four corners and the middle (the same as the card had) */
const LIT = [0, 2, 4, 6, 8];

type Ctx = CanvasRenderingContext2D;
const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};

/** The floor: the intro's grid, white and pale cells with a small pink square in each white one. No words. */
function paintFloor(g: Ctx, W: number, H: number) {
  const cols = 5;
  const cell = W / cols;
  const rows = Math.round(H / cell);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const white = c % 2 === 0;
      g.fillStyle = white ? "#ffffff" : "#f3f3f3";
      g.fillRect(c * cell, r * cell, cell, cell);
      g.strokeStyle = "#e0e0e0";
      g.lineWidth = 3;
      g.strokeRect(c * cell, r * cell, cell, cell);
      if (white) {
        const s = cell * 0.07;
        g.fillStyle = PINK;
        g.fillRect(c * cell + cell / 2 - s / 2, r * cell + cell / 2 - s / 2, s, s);
      }
    }
  }
}

/** A side wall: big 3 × 3 blocks of squares, lit ones in the contrast colour (the card's squares, grown into a wall) */
function paintWall(g: Ctx, W: number, H: number, kind: "pink" | "black") {
  g.fillStyle = kind === "pink" ? PINK : INK;
  g.fillRect(0, 0, W, H);
  const cell = H / 3;
  const size = cell * 0.74;
  const pitch = cell * 4; // a block of three columns and a spacer
  for (let bx = 0; bx * pitch < W + pitch; bx++) {
    for (let i = 0; i < 9; i++) {
      const lit = LIT.includes(i);
      const x = bx * pitch + (i % 3) * cell + (cell - size) / 2;
      const y = Math.floor(i / 3) * cell + (cell - size) / 2;
      g.fillStyle = lit ? (kind === "pink" ? INK : PINK) : kind === "pink" ? "rgba(0,0,0,0.13)" : "#1d1d1d";
      g.fillRect(x, y, size, size);
    }
  }
}

function paintCeiling(g: Ctx, W: number, H: number) {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "#e6e6e6";
  g.lineWidth = 2;
  const cell = W / 5;
  for (let x = 0; x <= W; x += cell) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y <= H; y += cell) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
}

/** The back wall: white, with the grid's lines and a few pink squares */
function paintBack(g: Ctx, W: number, H: number) {
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);
  const cell = W / 5;
  g.strokeStyle = "#e6e6e6";
  g.lineWidth = 3;
  for (let c = 0; c < 5; c++) {
    for (let r = 0; r < 3; r++) {
      g.strokeRect(c * cell, r * cell, cell, cell);
      if ((c + r) % 2 === 0) {
        g.fillStyle = PINK;
        const s = cell * 0.12;
        g.fillRect(c * cell + cell / 2 - s / 2, r * cell + cell / 2 - s / 2, s, s);
      }
    }
  }
}

/**
 * The hero's world: a three.js room (blue-and-yellow Bauhaus, in this site's black, white and pink):
 * the intro's grid on the floor (a pink square in every white cell, no words), the 3 × 3
 * squares grown into a pink wall and a black wall, a white ceiling with a faint grid, and a white back
 * wall. Scrolling the pinned hero dollies the camera in (hero.tsx); the pointer leans the view a little.
 * The canvas is decorative (aria-hidden). Nothing in it moves by itself, only with your scroll and
 * pointer; reduced motion shows one still view; off the screen it stops drawing; no WebGL shows the
 * white.
 */
export function HeroRoom({ className, children, ...rest }: { className?: string; children?: ReactNode } & Record<`data-${string}`, string>) {
  const host = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = host.current;
    const canvasEl = cv.current;
    if (!el || !canvasEl) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    let cancelled = false;
    let dispose = () => {};

    void (async () => {
      const THREE = await import("three");
      if (cancelled) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: false });
      } catch {
        return; // no WebGL
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0xffffff);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(CAM.fov, 1, 0.1, 80);

      // ── the room, painted from the site's own patterns ─────────────────────────────────
      const tex = (draw: (g: Ctx, w: number, h: number) => void, w: number, h: number) => {
        const [c, g] = canvas(w, h);
        draw(g, w, h);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        return t;
      };
      const mat = (t: InstanceType<typeof THREE.CanvasTexture>) => new THREE.MeshBasicMaterial({ map: t });
      const textures = [
        tex(paintFloor, 1024, 2458),
        tex((g, w, h) => paintWall(g, w, h, "pink"), 2048, 512),
        tex((g, w, h) => paintWall(g, w, h, "black"), 2048, 512),
        tex(paintCeiling, 1024, 2458),
        tex(paintBack, 1024, 614),
      ];
      const [floorT, leftT, rightT, ceilT, backT] = textures as [(typeof textures)[0], (typeof textures)[0], (typeof textures)[0], (typeof textures)[0], (typeof textures)[0]];
      const plane = (w: number, h: number, m: InstanceType<typeof THREE.MeshBasicMaterial>) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
      const hw = ROOM.w / 2;
      const hh = ROOM.h / 2;
      const floor = plane(ROOM.w, ROOM.d, mat(floorT));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -hh;
      const ceiling = plane(ROOM.w, ROOM.d, mat(ceilT));
      ceiling.rotation.x = Math.PI / 2;
      ceiling.position.y = hh;
      const left = plane(ROOM.d, ROOM.h, mat(leftT));
      left.rotation.y = Math.PI / 2;
      left.position.x = -hw;
      const right = plane(ROOM.d, ROOM.h, mat(rightT));
      right.rotation.y = -Math.PI / 2;
      right.position.x = hw;
      const back = plane(ROOM.w, ROOM.h, mat(backT));
      back.position.z = -ROOM.d / 2;
      scene.add(floor, ceiling, left, right, back);

      // ── sizes, the walk, the loop ─────────────────────────────────────────────────────
      let w = 1;
      let h = 1;
      const size = () => {
        const r = el.getBoundingClientRect();
        w = Math.max(1, Math.round(r.width));
        h = Math.max(1, Math.round(r.height));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        // a narrow phone screen needs a wider view to keep the room in frame
        camera.fov = w / h < 0.8 ? CAM.fov + 14 : CAM.fov;
        camera.updateProjectionMatrix();
        el.dataset.roomReady = "true";
      };
      size();

      let pointer: { x: number; y: number } | null = null;
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return (pointer = null);
        const r = el.getBoundingClientRect();
        pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      const section = el.closest("section");
      const target = () => {
        if (reduced || !section) return STILL_P;
        const r = section.getBoundingClientRect();
        return pinProgress(r.top, r.height, window.innerHeight) ?? walkProgress(r.top, r.height);
      };
      let p = target();
      const tilt = { x: 0, y: 0 };
      const draw = (dt: number) => {
        const k = 1 - Math.exp(-dt * 8);
        p += (target() - p) * (dt === 0 ? 1 : k);
        tilt.x += (lean(pointer ? pointer.x : null, w) - tilt.x) * (dt === 0 ? 0 : 1 - Math.exp(-dt * 4));
        tilt.y += (lean(pointer ? pointer.y : null, h) - tilt.y) * (dt === 0 ? 0 : 1 - Math.exp(-dt * 4));
        camera.position.set(tilt.x * 0.6, CAM.y - tilt.y * 0.25, cameraZ(p));
        camera.lookAt(tilt.x * 0.3, -0.7, -ROOM.d / 2);
        renderer.render(scene, camera);
      };

      let raf = 0;
      let running = false;
      let last = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        draw(dt);
        raf = requestAnimationFrame(tick);
      };
      const start = () => {
        if (running || reduced) return;
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      };
      const stop = () => {
        running = false;
        cancelAnimationFrame(raf);
      };

      draw(0);
      const io = new IntersectionObserver(([entry]) => (entry?.isIntersecting ? start() : stop()), { threshold: 0 });
      io.observe(el);
      const ro = new ResizeObserver(() => {
        size();
        draw(0);
      });
      ro.observe(el);

      dispose = () => {
        stop();
        io.disconnect();
        ro.disconnect();
        window.removeEventListener("pointermove", onMove);
        [floor, ceiling, left, right, back].forEach((m) => {
          m.geometry.dispose();
          (m.material as InstanceType<typeof THREE.Material>).dispose();
        });
        textures.forEach((t) => t.dispose());
        renderer.dispose();
      };
    })();

    return () => {
      cancelled = true;
      dispose();
    };
  }, []);

  return (
    <div ref={host} data-testid="hero-room" className={`group ${className ?? ""}`} {...rest}>
      <canvas ref={cv} aria-hidden="true" data-testid="hero-room-canvas" className="block size-full" />
      {children}
    </div>
  );
}
