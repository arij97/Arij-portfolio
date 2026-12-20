"use client";

import { PINK } from "@/lib/brand";
import { useEffect, useRef } from "react";
import {
  HOME_MS,
  LAND_MS,
  hopMs,
  hopPose,
  squash,
  type Spot,
} from "./hero-hopper-math";


/**
 * The writing square: the site's focus square (a tilted black tile with a pink square frame and a pixel at
 * its corner) acts as an agent that writes the headline. It drops in, hops from letter to letter in reading
 * order, and each letter (faint and out of focus until then) comes into focus as it lands; then it jumps into the
 * grey pattern on the right and stays there as part of it (three.js). It writes once, in about four seconds, once the intro has handed over; then nothing moves.
 * Reduced motion: the headline is all there and the square is already in the pattern. No WebGL: the headline is all there, and there is no square. Decorative (aria-hidden), over the headline, see-through to the pointer.
 */
export function HeroHopper() {
  const host = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = host.current;
    const canvas = cv.current;
    if (!el || !canvas) return;
    const section = el.parentElement;
    const letters = [
      ...(section?.querySelectorAll<HTMLElement>(".hero-letter") ?? []),
    ];
    const showAll = () => letters.forEach((l) => (l.dataset.in = ""));
    const reduced =
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    let cancelled = false;
    let dispose = () => {};
    // Whatever happens, the headline ends up fully in focus: if the writing can't run, or is cut short, this brings it in
    const failsafe = window.setTimeout(showAll, 16000);

    void (async () => {
      try {
        const THREE = await import("three");
        await document.fonts?.ready;
        if (cancelled) return;
        let renderer: InstanceType<typeof THREE.WebGLRenderer>;
        try {
          renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: true,
            alpha: true,
          });
        } catch {
          showAll(); // no WebGL: the headline is just there
          return;
        }
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(0, 1, 0, -1, 0.1, 10);
        camera.position.z = 5;

        // The square: a black tile, a pink frame and a pixel, as in the site's mark
        const pink = new THREE.MeshBasicMaterial({ color: PINK });
        const tileMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a });
        const mark = new THREE.Group();
        const body = new THREE.Group();
        mark.add(body);
        body.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), tileMat));
        const frame = 0.5;
        const t = 0.08;
        const half = frame / 2;
        const bar = (bw: number, bh: number, x: number, y: number) => {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), pink);
          m.position.set(x, y, 0.01);
          return m;
        };
        body.add(
          bar(frame, t, 0, half - t / 2),
          bar(frame, t, 0, -half + t / 2),
          bar(t, frame, -half + t / 2, 0),
          bar(t, frame, half - t / 2, 0),
          bar(0.12, 0.12, -half + 0.06, -half + 0.06),
        );
        scene.add(mark);

        // The letters it writes, in reading order: each one's top-centre in px on the hero
        let spots: Spot[] = [];
        let size = 34;
        // where it ends up: the middle of the pattern's marked cell, and the size it takes there
        let home: Spot | null = null;
        let homeSize = 34;
        const measure = () => {
          const r = el.getBoundingClientRect();
          const w = Math.max(1, Math.round(r.width));
          const h = Math.max(1, Math.round(r.height));
          renderer.setSize(w, h, false);
          camera.right = w;
          camera.bottom = -h;
          camera.updateProjectionMatrix();
          size = Math.max(22, Math.round(34 * (w / 1440)));
          spots = letters.map((l) => {
            const cr = l.getBoundingClientRect();
            const lr = (l.closest(".hero-line") ?? l).getBoundingClientRect();
            // the top of a capital sits a little below the top of its line box
            return {
              x: cr.left + cr.width / 2 - r.left,
              y: lr.top - r.top + (lr.height / 0.78) * 0.045 + 2,
            };
          });
          const cell =
            section?.querySelector<HTMLElement>("[data-square-cell]");
          const cb = cell?.getBoundingClientRect();
          home =
            cb && cb.width > 0
              ? {
                  x: cb.left + cb.width / 2 - r.left,
                  y: cb.top + cb.height / 2 - r.top,
                }
              : null;
          homeSize = cb ? Math.min(size * 1.5, cb.width * 0.26) : size;
        };
        measure();
        if (!spots.length) {
          showAll();
          return;
        }

        /** p is where the square's bottom edge sits (+2), so it stands on a letter; sz is its size */
        const place = (
          p: Spot,
          turn: number,
          sx: number,
          sy: number,
          sz = size,
        ) => {
          mark.position.set(p.x, -(p.y - (sz * sy) / 2 + 2), 0);
          body.rotation.z = -(0.38 + turn);
          mark.scale.set(sz * sx, sz * sy, 1);
        };
        /** the pattern cell's middle, as a "bottom edge" point for place(), so the square ends up centred in the cell */
        const homeAt = (): Spot => ({
          x: home!.x,
          y: home!.y + homeSize / 2 - 2,
        });
        const last = () => spots.length - 1;

        // The writing: the square drops in from above the first letter, then lands letter after letter; each
        // letter comes into focus as the square lands on it. Then it rests on the last one.
        let i = -1; // the letter it is on (−1: not yet in)
        let from: Spot = { x: 0, y: 0 };
        let to: Spot = { x: 0, y: 0 };
        let phaseStart = 0;
        let phase: "wait" | "hop" | "land" | "home" | "done" = "wait";
        let startAt = Infinity;
        let raf = 0;
        const finish = () => {
          phase = "done";
          showAll();
          if (home) place(homeAt(), 0, 1, 1, homeSize);
          else place(spots[last()]!, 0, 1, 1);
          mark.visible = true;
          renderer.render(scene, camera);
          // the screen is still from here: the binder clips get ready now (folder-clip.tsx)
          window.dispatchEvent(new Event("hero-written"));
        };
        const hopTo = (k: number, now: number) => {
          from =
            k === 0
              ? { x: spots[0]!.x - size * 3, y: spots[0]!.y - size * 5 }
              : spots[k - 1]!;
          to = spots[k]!;
          phase = "hop";
          phaseStart = now;
          i = k;
        };
        const tick = (now: number) => {
          if (phase === "wait") {
            if (now >= startAt) hopTo(0, now);
            else {
              mark.visible = false;
              renderer.render(scene, camera);
              raf = requestAnimationFrame(tick);
              return;
            }
          }
          mark.visible = true;
          if (phase === "hop") {
            const k = (now - phaseStart) / hopMs(from, to);
            if (k >= 1) {
              letters[i]!.dataset.in = "";
              phase = "land";
              phaseStart = now;
            } else {
              const p = hopPose(from, to, k, size * 2.2);
              place(p, p.turn, 1, 1);
            }
          }
          if (phase === "land") {
            const k = (now - phaseStart) / LAND_MS;
            const sq = squash(k);
            place(to, 0, sq.sx, sq.sy);
            if (k >= 1) {
              if (i < last()) hopTo(i + 1, now);
              else if (home) {
                // done writing: it jumps into the pattern and becomes part of it
                from = spots[last()]!;
                to = homeAt();
                phase = "home";
                phaseStart = now;
              } else return finish();
            }
          }
          if (phase === "home") {
            const k = (now - phaseStart) / HOME_MS;
            if (k >= 1) return finish();
            const p = hopPose(from, to, k, size * 5);
            // it grows or shrinks to the cell's size on the way
            place(
              p,
              p.turn,
              1,
              1,
              size + (homeSize - size) * Math.min(1, Math.max(0, k)),
            );
          }
          renderer.render(scene, camera);
          raf = requestAnimationFrame(tick);
        };

        if (reduced) finish();
        else {
          mark.visible = false;
          renderer.render(scene, camera);
          // it begins once the intro has handed over, and the lines have settled
          const html = document.documentElement;
          const arm = () => {
            startAt = performance.now() + 700;
            raf = requestAnimationFrame(tick);
          };
          if (html.hasAttribute("data-landed")) arm();
          else {
            const watch = new MutationObserver(() => {
              if (html.hasAttribute("data-landed")) {
                watch.disconnect();
                arm();
              }
            });
            watch.observe(html, {
              attributes: true,
              attributeFilter: ["data-landed"],
            });
            const prev = dispose;
            dispose = () => {
              prev();
              watch.disconnect();
            };
          }
        }

        const ro = new ResizeObserver(() => {
          measure();
          if (phase === "done") finish();
        });
        ro.observe(el);

        const prev = dispose;
        dispose = () => {
          prev();
          cancelAnimationFrame(raf);
          ro.disconnect();
          pink.dispose();
          tileMat.dispose();
          renderer.dispose();
        };
      } catch {
        showAll();
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(failsafe);
      dispose();
    };
  }, []);

  return (
    <div
      ref={host}
      data-testid="hero-hopper"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20"
    >
      <canvas ref={cv} className="block size-full" />
    </div>
  );
}
