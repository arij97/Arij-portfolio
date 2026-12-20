"use client";

import { PINK } from "@/lib/brand";
import { useCallback, useEffect, useRef, useState } from "react";
import { REEL_S, SHAPES, letterPose, shapePose } from "./kinetic-name-math";

type Mode = "idle" | "playing" | "paused" | "done";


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
 * The footer's name as a short four-second kinetic-type reel (three.js; the timeline is in
 * kinetic-name-math.ts): a few squares and circles pop in, the letters fly in from depth one after
 * another and land, the shapes shrink away, and the name stands still, sharp. It plays once, when
 * the name comes into view, then stays; "Pause" and "Replay" are real buttons (WCAG 2.2.2). The
 * name stays real text for screen readers; with reduced motion, or without WebGL, it's simply the
 * plain name. No sound: a page should not start music by itself.
 */
export function KineticName({ text }: { text: string }) {
  const wrap = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [gl, setGl] = useState(false);
  const [mode, setMode] = useState<Mode>("idle");
  const api = useRef<{ replay: () => void; toggle: () => void } | null>(null);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true) return; // simply the name
    let cancelled = false;
    let dispose = () => {};

    void (async () => {
      const THREE = await import("three");
      await document.fonts?.ready;
      if (cancelled) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
      } catch {
        return; // no WebGL: the plain name stays
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      setGl(true);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(30, 1, 1, 40000);
      const fov = (30 * Math.PI) / 180;

      // The page's own ink (the footer's text colour, white or black with the theme)
      let ink = "#ffffff";
      // (read through a 1 px canvas so any CSS colour, even lab(), comes out as plain #rrggbb)
      const px = document.createElement("canvas");
      px.width = 1;
      px.height = 1;
      const pg = px.getContext("2d", { willReadFrequently: true })!;
      /** true if the ink changed */
      const readInk = () => {
        pg.clearRect(0, 0, 1, 1);
        pg.fillStyle = "#ffffff";
        pg.fillStyle = getComputedStyle(el).color || "#ffffff";
        pg.fillRect(0, 0, 1, 1);
        const [r, g, b] = pg.getImageData(0, 0, 1, 1).data;
        const next = `#${[r, g, b].map((v) => (v ?? 0).toString(16).padStart(2, "0")).join("")}`;
        const changed = next !== ink;
        ink = next;
        return changed;
      };
      readInk();

      // Lay the name out: each glyph's advance, scaled so the whole name fills the width
      const sans = stackOf("font-sans");
      const chars = [...text];
      const probe = document.createElement("canvas").getContext("2d")!;
      probe.font = `300 100px ${sans}`;
      const track = -6; // −0.06 em, as the plain name has
      const adv = chars.map((c) => probe.measureText(c).width + track);

      let W = 1;
      let Hc = 1;
      let line = 1; // the name's line height in px
      let fontPx = 1;
      let xs: number[] = [];
      const meshes: { mesh: InstanceType<typeof THREE.Mesh>; i: number; mat: InstanceType<typeof THREE.MeshBasicMaterial> }[] = [];
      const shapes: { mesh: InstanceType<typeof THREE.Mesh>; k: number; mat: InstanceType<typeof THREE.MeshBasicMaterial> }[] = [];
      const glyphTex: InstanceType<typeof THREE.CanvasTexture>[] = [];
      const planeGeo = new THREE.PlaneGeometry(1, 1);
      const circleGeo = new THREE.CircleGeometry(0.5, 48);

      // glyphs: one transparent square texture each, drawn white
      const glyph = (c: string, px: number) => {
        const S = 512;
        const cvs = document.createElement("canvas");
        cvs.width = S;
        cvs.height = S;
        const g = cvs.getContext("2d")!;
        g.fillStyle = ink;
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.font = `300 ${px}px ${sans}`;
        g.fillText(c, S / 2, S / 2 + px * 0.34);
        const tex = new THREE.CanvasTexture(cvs);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        return tex;
      };

      const build = () => {
        const r = cv.getBoundingClientRect();
        W = Math.max(1, Math.round(r.width));
        Hc = Math.max(1, Math.round(r.height));
        line = Math.max(1, Math.round(el.getBoundingClientRect().height));
        renderer.setSize(W, Hc, false);
        camera.aspect = W / Hc;
        camera.position.set(0, 0, Hc / 2 / Math.tan(fov / 2));
        camera.updateProjectionMatrix();
        const total = adv.reduce((a, b) => a + b, 0);
        const scale = (W * 0.985) / total;
        fontPx = 100 * scale;
        let x = (W - W * 0.985) / 2;
        xs = adv.map((a) => {
          const cx = x + (a * scale) / 2;
          x += a * scale;
          return cx - W / 2;
        });
        // glyph planes are `line` px square; the texture's font size is chosen so it matches
        meshes.forEach(({ mesh, mat }) => {
          scene.remove(mesh);
          mat.map?.dispose();
          mat.dispose();
        });
        meshes.length = 0;
        glyphTex.length = 0;
        chars.forEach((c, i) => {
          if (c === " ") return;
          const tex = glyph(c, fontPx * (512 / line));
          glyphTex.push(tex);
          const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
          const mesh = new THREE.Mesh(planeGeo, mat);
          mesh.scale.set(line, line, 1);
          scene.add(mesh);
          meshes.push({ mesh, i, mat });
        });
        shapes.forEach(({ mat }, k) => {
          if (shapePose(0, k).color !== "pink") mat.color.set(ink);
        });
        if (!shapes.length) {
          for (let k = 0; k < SHAPES; k++) {
            const p = shapePose(0, k);
            const mat = new THREE.MeshBasicMaterial({ color: p.color === "pink" ? PINK : new THREE.Color(ink), transparent: true, depthWrite: false });
            const mesh = new THREE.Mesh(p.kind === "circle" ? circleGeo : planeGeo, mat);
            mesh.position.z = -line * 0.4;
            scene.add(mesh);
            shapes.push({ mesh, k, mat });
          }
        }
      };
      build();

      const draw = (t: number) => {
        const done = t >= REEL_S;
        for (const { mesh, i, mat } of meshes) {
          const p = letterPose(t, i, chars.length);
          mesh.position.set(xs[i]! + p.dx * line, p.dy * line, p.dz * line);
          mesh.rotation.set(p.rx, p.ry, p.rz);
          mat.opacity = p.a;
          mesh.visible = p.a > 0.001;
        }
        for (const { mesh, k, mat } of shapes) {
          const p = shapePose(t, k);
          mat.opacity = p.color === "grey" ? 0.16 : 1;
          mesh.position.x = p.x * (W / 2);
          mesh.position.y = p.y * line;
          const s = p.size * line;
          mesh.scale.set(s, s, 1);
          mesh.rotation.z = p.kind === "square" ? p.rot : 0;
          mesh.visible = !done && p.size > 0.001;
        }
        renderer.render(scene, camera);
      };

      // The clock: plays once, can be paused, can be replayed
      let t = 0;
      let state: Mode = "idle";
      let raf = 0;
      let last = 0;
      const set = (m: Mode) => {
        state = m;
        setMode(m);
      };
      const tick = (now: number) => {
        if (state !== "playing") return;
        t += Math.min(0.05, (now - last) / 1000);
        last = now;
        if (t >= REEL_S) {
          t = REEL_S;
          draw(t);
          set("done");
          return;
        }
        draw(t);
        raf = requestAnimationFrame(tick);
      };
      const play = () => {
        cancelAnimationFrame(raf);
        // the theme may have settled since the first read
        if (readInk()) build();
        set("playing");
        last = performance.now();
        raf = requestAnimationFrame(tick);
      };
      api.current = {
        replay: () => {
          t = 0;
          play();
        },
        toggle: () => {
          if (state === "playing") {
            cancelAnimationFrame(raf);
            set("paused");
          } else if (state === "paused") play();
        },
      };

      draw(0);
      // it starts when the name comes into view, once
      const io = new IntersectionObserver(
        ([e]) => {
          if (e?.isIntersecting && state === "idle") {
            io.disconnect();
            t = 0;
            play();
          }
        },
        { threshold: 0.45 },
      );
      io.observe(el);
      const ro = new ResizeObserver(() => {
        build();
        draw(state === "idle" ? 0 : t);
      });
      ro.observe(el);
      // the theme changing changes the ink
      const mo = new MutationObserver(() => {
        if (readInk()) build();
        draw(state === "idle" ? 0 : t);
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });

      dispose = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        mo.disconnect();
        meshes.forEach(({ mat }) => {
          mat.map?.dispose();
          mat.dispose();
        });
        shapes.forEach(({ mat }) => mat.dispose());
        planeGeo.dispose();
        circleGeo.dispose();
        renderer.dispose();
        api.current = null;
      };
    })();

    return () => {
      cancelled = true;
      dispose();
    };
  }, [text]);

  const press = useCallback(() => {
    if (mode === "done") api.current?.replay();
    else api.current?.toggle();
  }, [mode]);

  return (
    <>
      {/* The name: the plain text for everyone until the reel is running, then for screen readers only */}
      <span ref={wrap} className={gl ? "relative block h-[1.15em]" : "relative inline-block"}>
        <span className={gl ? "sr-only" : "footer-word inline-block"}>{text}</span>
        <canvas
          ref={canvas}
          aria-hidden="true"
          data-testid="kinetic-name"
          className={gl ? "pointer-events-none absolute inset-x-0 -inset-y-[0.6em] h-[calc(1.15em+1.2em)] w-full" : "hidden"}
        />
      </span>
      {gl && (
        <button
          type="button"
          onClick={press}
          aria-pressed={mode === "paused"}
          className="pointer-events-auto absolute top-2 right-0 z-10 inline-flex min-h-11 items-center gap-2 border border-white/40 px-4 font-mono text-xs tracking-[0.18em] whitespace-normal text-white/80 uppercase transition-colors hover:border-white hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span aria-hidden="true">{mode === "done" ? "↻" : mode === "paused" ? "▶" : "❚❚"}</span>
          {mode === "done" ? "Replay name" : mode === "paused" ? "Play name" : "Pause name"}
        </button>
      )}
    </>
  );
}
