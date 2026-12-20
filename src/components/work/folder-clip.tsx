"use client";

import { useEffect, useRef } from "react";

/** px: the clip's little canvas */
const W = 176;
const H = 200;
/** s: the drop onto the folder */
const DROP_S = 0.7;

type Studio = { canvas: HTMLCanvasElement; pose: (k: number, target: { x: number; y: number }) => void };
let studio: Promise<Studio | null> | undefined;

/**
 * The one three.js scene every clip is drawn in, made the first time a clip needs it and kept: the clips are
 * identical, and the lighting alone takes over 0.1 s to prepare. Each clip copies its picture to its own canvas.
 * Null without WebGL.
 */
const openStudio = () =>
  (studio ??= (async (): Promise<Studio> => {
    const THREE = await import("three");
    const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    const camera = new THREE.PerspectiveCamera(28, W / H, 0.1, 50);
    camera.position.set(0, 0.55, 6.2);
    camera.lookAt(0, 0.55, 0);
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));
    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(2.5, 4, 5);
    scene.add(key);

    // The body: a triangle in profile (the jaws meet at the bottom, the spine is the wide top),
    // drawn out across the clip's width, with softened edges
    const profile = new THREE.Shape();
    profile.moveTo(0, 0);
    profile.lineTo(0.36, 0.78);
    profile.lineTo(-0.36, 0.78);
    profile.closePath();
    const bodyGeo = new THREE.ExtrudeGeometry(profile, { depth: 1.5, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
    bodyGeo.translate(0, 0, -0.75);
    bodyGeo.rotateY(Math.PI / 2); // the triangle now faces sideways; the width runs along x
    const body = new THREE.Mesh(bodyGeo, new THREE.MeshStandardMaterial({ color: 0x141414, metalness: 0.55, roughness: 0.28 }));

    // The handles: steel wire loops from each side of the spine, standing up
    const steel = new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 1, roughness: 0.22 });
    const handle = (side: 1 | -1) => {
      const pts = [
        new THREE.Vector3(-0.62, 0.74, side * 0.3),
        new THREE.Vector3(-0.66, 1.05, side * 0.42),
        new THREE.Vector3(-0.5, 1.42, side * 0.5),
        new THREE.Vector3(0, 1.5, side * 0.52),
        new THREE.Vector3(0.5, 1.42, side * 0.5),
        new THREE.Vector3(0.66, 1.05, side * 0.42),
        new THREE.Vector3(0.62, 0.74, side * 0.3),
      ];
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.028, 10, false);
      const mesh = new THREE.Mesh(geo, steel);
      const pivot = new THREE.Group();
      pivot.position.set(0, 0.74, side * 0.3);
      mesh.position.set(0, -0.74, -side * 0.3);
      pivot.add(mesh);
      return pivot;
    };
    const front = handle(1);
    const back = handle(-1);

    const clip = new THREE.Group();
    clip.add(body, front, back);
    clip.rotation.set(-0.12, -1.2, 0.04);
    scene.add(clip);
    renderer.render(scene, camera); // the first picture is the slow one: take it here

    return {
      canvas: renderer.domElement,
      pose(k, target) {
        // k: 0 above, 1 landed. Ease out with a small overshoot, like a clip snapping shut.
        const e = k >= 1 ? 1 : 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
        clip.position.y = (1 - e) * 2.6;
        clip.rotation.z = 0.05 + (1 - e) * 0.35;
        // the handles open into the clip's V as it lands
        front.rotation.x = -0.05 - 0.5 * e;
        back.rotation.x = 0.05 + 0.5 * e;
        clip.rotation.y = -1.2 + target.x * 0.25;
        clip.rotation.x = -0.12 + target.y * 0.12;
        renderer.render(scene, camera);
      },
    };
  })().catch(() => null));

/**
 * A black binder clip holding a featured folder (three.js): a black spring-steel body clamped over
 * the sheet's top edge, its two steel handles standing up. When the folder first comes into view
 * the clip drops onto it from above and bites, the handles folding back as it lands; then it stays
 * still (no loop, so nothing keeps moving). It turns a touch toward the pointer while you're over
 * its folder. Decorative (aria-hidden): the sheet says "Featured" in words. Reduced motion: it's
 * simply there. No WebGL: nothing (the pink top edge and the word still mark the folder).
 */
export function FolderClip({ className }: { className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? true;
    let cancelled = false;
    let dispose = () => {};

    const build = async () => {
      const st = await openStudio();
      const ctx = cv.getContext("2d");
      if (cancelled || !st || !ctx) return;
      cv.width = st.canvas.width;
      cv.height = st.canvas.height;

      const target = { x: 0, y: 0 };
      const pose = (k: number) => {
        st.pose(k, target);
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(st.canvas, 0, 0);
      };

      let raf = 0;
      let start = 0;
      const play = (now: number) => {
        if (!start) start = now;
        const k = Math.min(1, (now - start) / (DROP_S * 1000));
        pose(k);
        if (k < 1) raf = requestAnimationFrame(play);
      };

      let io: IntersectionObserver | null = null;
      if (reduced || typeof IntersectionObserver === "undefined") pose(1);
      else {
        pose(0);
        io = new IntersectionObserver(
          ([e]) => {
            if (!e?.isIntersecting) return;
            io?.disconnect();
            raf = requestAnimationFrame(play);
          },
          { threshold: 0.6 },
        );
        io.observe(cv);
      }

      // a touch toward the pointer while it's over this folder
      const sheet = cv.closest("article");
      const onMove = (e: PointerEvent) => {
        if (reduced || e.pointerType !== "mouse") return;
        const r = cv.getBoundingClientRect();
        target.x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 600));
        target.y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / 600));
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => pose(1));
      };
      sheet?.addEventListener("pointermove", onMove);

      dispose = () => {
        cancelAnimationFrame(raf);
        io?.disconnect();
        sheet?.removeEventListener("pointermove", onMove);
      };
    };

    // Preparing the scene holds the page up for a moment: do it when the hero has finished writing and stands
    // still, or, if you scroll before that, once the folder is getting close. Not on phones (the clip is hidden).
    const warm = () => {
      if (cv.offsetParent) void openStudio();
    };
    window.addEventListener("hero-written", warm, { once: true });
    let near: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === "undefined") void build();
    else {
      near = new IntersectionObserver(
        ([e]) => {
          if (!e?.isIntersecting) return;
          near?.disconnect();
          void build();
        },
        { rootMargin: "200px" },
      );
      near.observe(cv);
    }

    return () => {
      cancelled = true;
      near?.disconnect();
      window.removeEventListener("hero-written", warm);
      dispose();
    };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" data-testid="folder-clip" width={W} height={H} className={className} style={{ width: W, height: H }} />;
}
