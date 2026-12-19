"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { KORA_ACCENT, KORA_BOX, KORA_SVG } from "./hero-logo-data";
import { LOGO_ASPECT, floatPose, lean, logoHeight } from "./hero-logo-math";

/** world units from the camera's middle to the top edge at z = 0 */
const HALF_H = 3.6;
const PINK = 0xff0045;

/**
 * The hero's backdrop: KORA's logo as one big puffy 3D object (three.js): each shape extruded with a
 * deep, rounded bevel so it reads as an inflated cushion, in the page's own ink (black on the light
 * page, white on the dark one) with the circle in pink. It floats (a bouncy bob, drift and sway,
 * breathing a little) and leans toward the pointer. Soft light only, no shadows. The canvas is
 * decorative (aria-hidden); the real button and the agent laid over it are its children
 * (hero-logo-game.tsx). "Pause motion" (html[data-motion-paused]) freezes the float; reduced motion
 * shows it still, and off the screen it stops drawing; no WebGL shows nothing.
 */
export function HeroLogo({ className, children, ...rest }: { className?: string; children?: ReactNode } & Record<`data-${string}`, string>) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = host.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    let cancelled = false;
    let dispose = () => {};

    void (async () => {
      const THREE = await import("three");
      const { SVGLoader } = await import("three/examples/jsm/loaders/SVGLoader.js");
      if (cancelled) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
      } catch {
        return; // no WebGL
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const scene = new THREE.Scene();
      scene.add(new THREE.AmbientLight(0xffffff, 1.2));
      const key = new THREE.DirectionalLight(0xffffff, 1.5);
      key.position.set(-2, 3, 5);
      scene.add(key);
      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
      const fov = (30 * Math.PI) / 180;
      camera.position.set(0, 0, HALF_H / Math.tan(fov / 2));

      // The page's own ink, read through a 1 px canvas so any CSS colour comes out as plain #rrggbb
      const px = document.createElement("canvas");
      px.width = 1;
      px.height = 1;
      const pg = px.getContext("2d", { willReadFrequently: true })!;
      let ink = "#000000";
      const readInk = () => {
        pg.clearRect(0, 0, 1, 1);
        pg.fillStyle = "#000000";
        pg.fillStyle = getComputedStyle(el).color || "#000000";
        pg.fillRect(0, 0, 1, 1);
        const [r, g, b] = pg.getImageData(0, 0, 1, 1).data;
        ink = `#${[r, g, b].map((v) => (v ?? 0).toString(16).padStart(2, "0")).join("")}`;
      };
      readInk();

      // The logo: each shape extruded with a deep, rounded bevel (the puff). The negative bevel offset
      // pulls the flat outline in by as much as the bevel pushes out, so the silhouette stays the logo's.
      const data = new SVGLoader().parse(KORA_SVG);
      const geos = data.paths.map((p) => {
        const shapes = SVGLoader.createShapes(p);
        return new THREE.ExtrudeGeometry(shapes, {
          depth: 360,
          bevelEnabled: true,
          bevelThickness: 520,
          bevelSize: 330,
          bevelOffset: -330,
          bevelSegments: 14,
          curveSegments: 40,
        });
      });
      const unit = 1 / KORA_BOX.h;
      const body = new THREE.MeshStandardMaterial({ color: ink, roughness: 0.78, metalness: 0 });
      const pink = new THREE.MeshStandardMaterial({ color: PINK, roughness: 0.78, metalness: 0 });
      const logo = new THREE.Group();
      const inner = new THREE.Group();
      geos.forEach((geo, i) => inner.add(new THREE.Mesh(geo, i === KORA_ACCENT ? pink : body)));
      // SVG y runs down: flip it, and centre the logo (and its depth) on its own middle
      inner.scale.set(unit, -unit, unit);
      inner.position.set((-KORA_BOX.w / 2) * unit, (KORA_BOX.h / 2) * unit, (-(360 + 2 * 520) / 2) * unit);
      logo.add(inner);
      scene.add(logo);

      let w = 1;
      let h = 1;
      const size = () => {
        const r = el.getBoundingClientRect();
        w = Math.max(1, Math.round(r.width));
        h = Math.max(1, Math.round(r.height));
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        // where the logo is, in px, for the real button and the agent laid over it (hero-logo-game.tsx)
        const lh = (logoHeight(HALF_H * camera.aspect, HALF_H) / (2 * HALF_H)) * h;
        el.style.setProperty("--logo-h", `${lh.toFixed(1)}px`);
        el.style.setProperty("--logo-w", `${(lh * LOGO_ASPECT).toFixed(1)}px`);
        el.dataset.logoReady = "true";
      };
      size();

      let pointer: { x: number; y: number } | null = null;
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return (pointer = null);
        const r = el.getBoundingClientRect();
        pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
      };
      window.addEventListener("pointermove", onMove, { passive: true });

      const tilt = { x: 0, y: 0 };
      let time = 0;
      let last = performance.now();
      const draw = (dt: number) => {
        time += dt;
        const f = floatPose(time);
        logo.scale.setScalar(logoHeight(HALF_H * camera.aspect, HALF_H) * f.puff);
        const k = 1 - Math.exp(-dt * 4);
        tilt.x += (lean(pointer ? pointer.x : null, w) - tilt.x) * k;
        tilt.y += (lean(pointer ? pointer.y : null, h) - tilt.y) * k;
        logo.position.set(f.drift, f.bob, 0);
        logo.rotation.set(f.nod + tilt.y * 0.3, -0.34 + f.sway * 0.5 + tilt.x * 0.55, f.roll);
        renderer.render(scene, camera);
      };

      let raf = 0;
      let running = false;
      const paused = () => document.documentElement.hasAttribute("data-motion-paused");
      const tick = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        draw(paused() ? 0 : dt);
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
      // the theme changing changes the ink
      const mo = new MutationObserver(() => {
        readInk();
        body.color.set(ink);
        draw(0);
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });

      dispose = () => {
        stop();
        io.disconnect();
        ro.disconnect();
        mo.disconnect();
        window.removeEventListener("pointermove", onMove);
        geos.forEach((g) => g.dispose());
        body.dispose();
        pink.dispose();
        renderer.dispose();
      };
    })();

    return () => {
      cancelled = true;
      dispose();
    };
  }, []);

  return (
    <div ref={host} data-testid="hero-logo" className={`group ${className ?? ""}`} {...rest}>
      <canvas ref={canvas} aria-hidden="true" data-testid="hero-logo-canvas" className="block size-full" />
      {children}
    </div>
  );
}
