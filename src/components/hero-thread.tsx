"use client";

import { useEffect, useRef } from "react";
import { THREAD_DRAW_S, THREAD_START_S, drawn, fallbackLayout, placePieces, sampleThread, type Layout, type Samples } from "./hero-thread-math";

const PINK = 0xff0045;

/**
 * The thread, after the one on dakshgajjar.com: a thin pink line that starts at the top left and winds
 * down through the headline, passing behind some letters and in front of others (two layers: one under the
 * headline, one over it), runs along under it, loops, wiggles and ends in the site's focus square: a tilted
 * black tile with a pink square frame and a pixel at its corner. A small pink dot leads it as it draws, once,
 * in under five seconds (three.js), starting when the intro hands over (html[data-landed]); then it stays.
 * Decorative (aria-hidden), see-through to the pointer. Reduced motion: it is simply there, drawn. No
 * WebGL: nothing. When it has drawn it marks the hero data-thread-done and puts its end in --end-x /
 * --end-y, for the finish-line button (thread-finish.tsx).
 */
export function HeroThread() {
  const front = useRef<HTMLDivElement>(null);
  const backCanvas = useRef<HTMLCanvasElement>(null);
  const frontCanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = front.current;
    const cvBack = backCanvas.current;
    const cvFront = frontCanvas.current;
    if (!host || !cvBack || !cvFront) return;
    const section = host.parentElement;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    let cancelled = false;
    let dispose = () => {};

    void (async () => {
      const THREE = await import("three");
      await document.fonts?.ready;
      if (cancelled) return;

      // One small scene per layer: the same thread, each drawing only its own stretches of it
      const makeLayer = (cv: HTMLCanvasElement) => {
        let renderer: InstanceType<typeof THREE.WebGLRenderer>;
        try {
          renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
        } catch {
          return null;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(0, 1, 0, -1, 0.1, 10);
        camera.position.z = 5;
        const geometry = new THREE.BufferGeometry();
        const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: PINK, side: THREE.DoubleSide }));
        mesh.frustumCulled = false;
        scene.add(mesh);
        return { renderer, scene, camera, geometry, mesh };
      };
      const lb = makeLayer(cvBack);
      const lf = makeLayer(cvFront);
      if (!lb || !lf) return; // no WebGL

      // The marks, on the front layer: the dot where it starts, the dot that leads it, the focus square at the end
      const pink = new THREE.MeshBasicMaterial({ color: PINK });
      const dot = (r: number) => new THREE.Mesh(new THREE.CircleGeometry(r, 24), pink);
      const origin = dot(4);
      const head = dot(4);
      const focusMark = (size: number) => {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ color: 0x0a0a0a })));
        const frame = size * 0.5;
        const t = Math.max(1.5, size * 0.08);
        const half = frame / 2;
        const bar = (bw: number, bh: number, x: number, y: number) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), pink);
          m.position.set(x, y, 0.01);
          return m;
        };
        g.add(bar(frame, t, 0, half - t / 2), bar(frame, t, 0, -half + t / 2), bar(t, frame, -half + t / 2, 0), bar(t, frame, half - t / 2, 0), bar(size * 0.12, size * 0.12, -half + size * 0.06, -half + size * 0.06));
        g.rotation.z = 0.38;
        return g;
      };
      const end = focusMark(30);
      lf.scene.add(origin, head, end);

      // Where the headline starts: the thread is anchored to its first line
      const measure = (w: number, h: number): Layout => {
        const base = fallbackLayout(w, h);
        const first = section?.querySelector<HTMLElement>("h2 .hero-line");
        if (!first) return base;
        const top = first.getBoundingClientRect().top - host.getBoundingClientRect().top;
        return Number.isFinite(top) && top > 0 ? { w, h, top } : base;
      };

      let samples: Samples = { pts: [], layer: [], cum: [], total: 0 };
      /** per layer: for each quad, the length of the thread at its end, so we know how many are drawn */
      const quadEnd: Record<"back" | "front", number[]> = { back: [], front: [] };

      const build = () => {
        const r = host.getBoundingClientRect();
        const w = Math.max(1, Math.round(r.width));
        const h = Math.max(1, Math.round(r.height));
        for (const l of [lb, lf]) {
          l.renderer.setSize(w, h, false);
          l.camera.right = w;
          l.camera.bottom = -h;
          l.camera.updateProjectionMatrix();
        }
        samples = sampleThread(placePieces(measure(w, h)));
        // a ribbon, 2.2 px wide: two vertices either side of every sample, quads between neighbours on the same layer
        const half = 1.1;
        for (const [name, l] of [["back", lb], ["front", lf]] as const) {
          const verts: number[] = [];
          const index: number[] = [];
          quadEnd[name] = [];
          const { pts, layer, cum } = samples;
          pts.forEach((p, i) => {
            const a = pts[Math.max(0, i - 1)]!;
            const b = pts[Math.min(pts.length - 1, i + 1)]!;
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            const nx = -(b[1] - a[1]) / len;
            const ny = (b[0] - a[0]) / len;
            verts.push(p[0] + nx * half, -(p[1] + ny * half), 0, p[0] - nx * half, -(p[1] - ny * half), 0);
            if (i < pts.length - 1 && layer[i] === name && layer[i + 1] === name) {
              index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
              quadEnd[name].push(cum[i + 1]!);
            }
          });
          l.geometry.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
          l.geometry.setIndex(index);
        }
        const o = samples.pts[0]!;
        origin.position.set(o[0], -o[1], 0);
        const e = samples.pts.at(-1)!;
        end.position.set(e[0], -e[1], 0);
        // where it ends, on the hero, for the finish-line button (thread-finish.tsx)
        section?.style.setProperty("--end-x", `${e[0].toFixed(1)}px`);
        section?.style.setProperty("--end-y", `${e[1].toFixed(1)}px`);
      };
      build();

      /** the point at length `len` along the thread */
      const pointAt = (len: number): [number, number] => {
        const { pts, cum } = samples;
        let i = 1;
        while (i < cum.length - 1 && cum[i]! < len) i++;
        const span = cum[i]! - cum[i - 1]! || 1;
        const k = Math.min(1, Math.max(0, (len - cum[i - 1]!) / span));
        return [pts[i - 1]![0] + (pts[i]![0] - pts[i - 1]![0]) * k, pts[i - 1]![1] + (pts[i]![1] - pts[i - 1]![1]) * k];
      };

      const draw = (t: number) => {
        const target = drawn(t) * samples.total;
        for (const [name, l] of [["back", lb], ["front", lf]] as const) {
          let n = 0;
          const ends = quadEnd[name];
          while (n < ends.length && ends[n]! <= target) n++;
          l.geometry.setDrawRange(0, n * 6);
        }
        const finished = t >= THREAD_START_S + THREAD_DRAW_S;
        const tip = pointAt(target);
        head.position.set(tip[0], -tip[1], 0.02);
        head.visible = t > THREAD_START_S - 0.05 && !finished;
        end.visible = finished;
        origin.visible = true;
        if (finished && section) section.dataset.threadDone = "true";
        lb.renderer.render(lb.scene, lb.camera);
        lf.renderer.render(lf.scene, lf.camera);
      };

      let raf = 0;
      const END = THREAD_START_S + THREAD_DRAW_S + 0.1;
      let t = reduced ? END : 0;
      draw(t);
      // it starts drawing once the intro has handed over (html[data-landed]), so you see it happen
      const html = document.documentElement;
      let watch: MutationObserver | null = null;
      const begin = () => {
        watch?.disconnect();
        const t0 = performance.now();
        const tick = (now: number) => {
          t = (now - t0) / 1000;
          draw(t);
          if (t < END) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      };
      if (!reduced) {
        if (html.hasAttribute("data-landed")) begin();
        else {
          watch = new MutationObserver(() => html.hasAttribute("data-landed") && begin());
          watch.observe(html, { attributes: true, attributeFilter: ["data-landed"] });
        }
      }

      const ro = new ResizeObserver(() => {
        build();
        draw(Math.max(t, 0));
      });
      ro.observe(host);

      dispose = () => {
        cancelAnimationFrame(raf);
        watch?.disconnect();
        ro.disconnect();
        for (const l of [lb, lf]) {
          l.geometry.dispose();
          (l.mesh.material as InstanceType<typeof THREE.Material>).dispose();
          l.renderer.dispose();
        }
        pink.dispose();
      };
    })();

    return () => {
      cancelled = true;
      dispose();
    };
  }, []);

  return (
    <>
      {/* the stretches that pass behind the headline */}
      <div data-testid="hero-thread-back" aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
        <canvas ref={backCanvas} className="block size-full" />
      </div>
      {/* the stretches that pass in front of it, and the marks */}
      <div ref={front} data-testid="hero-thread" aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
        <canvas ref={frontCanvas} className="block size-full" />
      </div>
    </>
  );
}
