"use client";

import { useEffect, useRef } from "react";
import { PINK } from "@/lib/brand";
import { LOGO_PATHS, LOGO_VIEWBOX } from "@/components/site-logo";
import { borderGrey, borderHalf, CURTAIN, cellOpen, poseAt, type Home } from "./intro-timeline";

const SHAPE = 0xf4f4f4; // the three shapes, light on the black screen (the circle is pink)

/**
 * The intro's three.js scene: the four shapes of Arij's mark on a black screen, and nothing else. A pink pixel snaps in and turns into
 * the circle, the other three slide in and lock the mark together, it turns three-dimensional and all the way round,
 * splits, and the camera pushes into the gap while the black screen, a grid of 4 × 3 cells like slsh.studio's, opens cell by cell
 * onto the page, its borders thinning into the hero's own grid (the whole of it is intro-timeline.ts, one pose per frame). Decorative (aria-hidden). `onUnavailable`: no WebGL.
 */
export function LogoIntro({ onUnavailable }: { onUnavailable: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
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
        onUnavailable();
        return;
      }
      renderer.setClearColor(0x000000, 0); // transparent: the curtain below is the black, and its cells open onto the page
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 100);
      scene.add(new THREE.AmbientLight(0xffffff, 1.4));
      const key = new THREE.DirectionalLight(0xffffff, 1.6);
      key.position.set(-2, 3, 5);
      scene.add(key);

      // The mark's four shapes, each centred on itself and scaled so the whole mark is one unit tall
      const [, , vw, vh] = LOGO_VIEWBOX;
      const unit = 1 / vh;
      const [vx, vy] = LOGO_VIEWBOX;
      const loader = new SVGLoader();
      const depthOf = 700;
      const parts = LOGO_PATHS.map((d, i) => {
        const data = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`);
        const geo = new THREE.ExtrudeGeometry(SVGLoader.createShapes(data.paths[0]!), {
          depth: depthOf,
          bevelEnabled: true,
          bevelSize: 40,
          bevelThickness: 40,
          bevelSegments: 2,
          curveSegments: 28,
        });
        geo.computeBoundingBox();
        const box = geo.boundingBox!;
        const cx = (box.min.x + box.max.x) / 2;
        const cy = (box.min.y + box.max.y) / 2;
        geo.translate(-cx, -cy, -depthOf / 2);
        // SVG y runs down: flip it
        const home: Home = { x: (cx - vx - vw / 2) * unit, y: -(cy - vy - vh / 2) * unit };
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: i === 3 ? PINK : SHAPE, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }));
        mesh.scale.set(unit, -unit, unit);
        mesh.visible = false;
        return { mesh, home, size: Math.max(box.max.x - box.min.x, box.max.y - box.min.y) * unit };
      });
      const homes = parts.map((p) => p.home);
      const circleSize = parts[3]!.size;

      // The pixel that turns into the circle: a fan of 64 points that goes from a square to a circle
      const N = 64;
      const pixelGeo = new THREE.BufferGeometry();
      const pos = new Float32Array((N + 2) * 3);
      pixelGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const idx: number[] = [];
      for (let k = 1; k <= N; k++) idx.push(0, k, k + 1);
      pixelGeo.setIndex(idx);
      const pixel = new THREE.Mesh(pixelGeo, new THREE.MeshBasicMaterial({ color: PINK, side: THREE.DoubleSide }));
      pixel.visible = false;
      const shape = (morph: number) => {
        pos.fill(0);
        for (let k = 0; k <= N; k++) {
          const a = (k / N) * Math.PI * 2;
          const c = Math.cos(a);
          const s = Math.sin(a);
          const m = Math.max(Math.abs(c), Math.abs(s));
          const sq = [c / m, s / m]; // the square's edge in that direction
          pos[(k + 1) * 3] = (sq[0]! + (c - sq[0]!) * morph) * 0.5;
          pos[(k + 1) * 3 + 1] = (sq[1]! + (s - sq[1]!) * morph) * 0.5;
        }
        pixelGeo.attributes.position!.needsUpdate = true;
      };

      // The curtain: the black screen, as a grid of 4 × 3 cells, each opening onto the page (see intro-timeline.ts). One
      // full-screen shader: inside a cell's hole it draws nothing; the rest is black, then (as the borders thin) the hero grid's grey.
      const cells = CURTAIN.cols * CURTAIN.rows;
      const curtainMat = new THREE.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uRes: { value: new THREE.Vector2(1, 1) },
          uOpen: { value: new Array<number>(cells).fill(0) },
          uLine: { value: CURTAIN.line },
          uGrey: { value: 0 },
        },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: `varying vec2 vUv; uniform vec2 uRes; uniform float uOpen[${cells}]; uniform float uLine, uGrey;
          void main() {
            vec2 px = vUv * uRes;
            vec2 size = uRes / vec2(${CURTAIN.cols}., ${CURTAIN.rows}.);
            vec2 c = clamp(floor(px / size), vec2(0.), vec2(${CURTAIN.cols - 1}., ${CURTAIN.rows - 1}.));
            float open = uOpen[int(c.y) * ${CURTAIN.cols} + int(c.x)];
            vec2 local = px - (c + .5) * size;
            vec2 hole = max(size * .5 - uLine, 0.) * open;
            if (abs(local.x) < hole.x && abs(local.y) < hole.y) discard;
            gl_FragColor = vec4(vec3(mix(0., .894, uGrey)), 1.);
          }`,
      });
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), curtainMat);
      curtain.frustumCulled = false;
      curtain.renderOrder = -10;
      scene.add(curtain);

      const mark = new THREE.Group();
      parts.forEach((p) => mark.add(p.mesh));
      scene.add(mark, pixel);

      const size = () => {
        const w = cv.clientWidth || window.innerWidth;
        const h = cv.clientHeight || window.innerHeight;
        renderer.setSize(w, h, false);
        curtainMat.uniforms.uRes!.value.set(w, h);
        camera.aspect = w / h;
        // the mark is ~0.85 wide for 1 tall: on a narrow screen pull back so it still fits
        camera.fov = w / h < 0.85 ? 35 / Math.max(0.5, (w / h) / 0.85) : 35;
        camera.updateProjectionMatrix();
      };
      size();
      window.addEventListener("resize", size);

      const t0 = performance.now();
      let raf = 0;
      const tick = (now: number) => {
        const t = (now - t0) / 1000;
        const p = poseAt(t, homes, circleSize);
        // the mark is drawn 1.0 unit tall at camera distance `camera`: closer means bigger
        camera.position.set(0, 0, p.camera);
        mark.rotation.y = p.turn;
        parts.forEach((part, i) => {
          const s = p.shapes[i]!;
          part.mesh.visible = s.visible;
          part.mesh.position.set(s.x, s.y, 0);
          part.mesh.rotation.z = s.rz;
          // flat at first (depth 0), then it grows
          part.mesh.scale.z = unit * Math.max(0.001, s.depth);
        });
        pixel.visible = p.pixel.visible && p.pixel.size > 0.0005;
        pixel.position.set(p.pixel.x, p.pixel.y, 0);
        pixel.scale.set(p.pixel.size, p.pixel.size, 1);
        shape(p.pixel.morph);
        // the curtain: each cell's opening (rows from the top; the shader counts them from the bottom)
        const open = curtainMat.uniforms.uOpen!.value as number[];
        for (let r = 0; r < CURTAIN.rows; r++) for (let c = 0; c < CURTAIN.cols; c++) open[(CURTAIN.rows - 1 - r) * CURTAIN.cols + c] = cellOpen(t, c, r);
        curtainMat.uniforms.uLine!.value = borderHalf(t);
        curtainMat.uniforms.uGrey!.value = borderGrey(t);
        renderer.render(scene, camera);
        if (!p.done) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);

      dispose = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", size);
        parts.forEach((p) => {
          p.mesh.geometry.dispose();
          (p.mesh.material as InstanceType<typeof THREE.Material>).dispose();
        });
        pixelGeo.dispose();
        curtain.geometry.dispose();
        curtainMat.dispose();
        (pixel.material as InstanceType<typeof THREE.Material>).dispose();
        renderer.dispose();
      };
    })();

    return () => {
      cancelled = true;
      dispose();
    };
  }, [onUnavailable]);

  return <canvas ref={canvas} aria-hidden="true" data-testid="logo-intro-canvas" className="block size-full" />;
}
