import type * as T from "three";
import { makeFloor, makeGlasses, makePicture } from "./glasses-model";
import {
  clamp,
  damp,
  FOV,
  frameAt,
  isWide,
  SITTER,
  type View,
} from "./glasses-path";
import { SHOTS, SITTING } from "./hero-data";

/** The room's grey: the hero's background (hero.tsx) */
const ROOM = 0xe9e9e9;
/** Where the floating header ends, px from the top */
const HEADER = 76;

/** Decoded and resized away from the page's own thread, so the intro's card keeps turning smoothly */
async function loadPicture(src: string, px: number) {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`${src}: ${res.status}`);
  return createImageBitmap(await res.blob(), {
    imageOrientation: "flipY",
    premultiplyAlpha: "premultiply",
    resizeWidth: px,
    resizeQuality: "high",
  });
}

function makeMap(THREE: typeof T, img: ImageBitmap, anisotropy: number) {
  const map = new THREE.Texture(img);
  map.flipY = false; // already flipped
  map.premultiplyAlpha = true;
  map.colorSpace = THREE.NoColorSpace; // drawn as it is: no light falls on it
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.anisotropy = anisotropy;
  map.needsUpdate = true;
  return { map, w: img.width, h: img.height };
}

const nextFrame = () => new Promise((r) => requestAnimationFrame(r));

/** The parts of the section the scene reads and writes */
type Parts = {
  section: HTMLElement;
  canvas: HTMLCanvasElement;
  words: HTMLElement;
  start: HTMLElement;
};

/**
 * Draws the room and the glasses, and follows the scroll and the mouse. Draws only while something changes.
 * `onLost`: the browser took the 3D back (a phone left asleep); it has to start again on a new canvas.
 * Throws when there is no WebGL (hero.tsx then shows the still version). Returns what stops it.
 */
export async function startGlasses(
  { section, canvas, words, start }: Parts,
  reduced: boolean,
  signal: AbortSignal,
  onLost: () => void,
) {
  // The pictures come down at the same time as three.js, not after it
  const [THREE, { RoomEnvironment }, pictures] = await Promise.all([
    import("three"),
    import("three/examples/jsm/environments/RoomEnvironment.js"),
    Promise.all([SITTING, ...SHOTS].map((s) => loadPicture(s.src, s.px))),
  ]);
  signal.throwIfAborted();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const cleanups = [() => renderer.dispose()];
  const stop = () => cleanups.splice(0).forEach((f) => f());

  try {
    renderer.setClearColor(ROOM, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.02, 80);
    // What the frames reflect
    const pmrem = new THREE.PMREMGenerator(renderer);
    const light = pmrem.fromScene(new RoomEnvironment(), 0.03);
    pmrem.dispose();
    scene.environment = light.texture;
    const key = new THREE.DirectionalLight(0xffffff, 2);
    key.position.set(-2, 4, 5);
    scene.add(key);

    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const maps = pictures.map((img) => makeMap(THREE, img, anisotropy));
    cleanups.unshift(() => {
      light.dispose();
      for (const { map } of maps) map.dispose();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        (o.geometry as T.BufferGeometry).dispose();
        (o.material as T.Material).dispose();
      });
    });
    signal.throwIfAborted();

    const through = { value: new THREE.Matrix4() };
    const picture = (i: number, w: number, order: number) => {
      const { map, w: pxW, h: pxH } = maps[i]!;
      const made = makePicture(THREE, map, pxW, pxH, w, through);
      made.mesh.renderOrder = order;
      scene.add(made.mesh);
      return made;
    };
    const sitter = picture(0, SITTER.w, 10);
    sitter.mesh.position.y = SITTER.y;
    const shots = SHOTS.map((s, i) => {
      const made = picture(i + 1, s.w, 10 + s.wide[2]); // far ones first
      made.mesh.rotation.y = s.ry;
      return { ...made, s };
    });
    const floor = makeFloor(THREE, through);
    const glasses = makeGlasses(THREE);
    scene.add(floor.mesh, glasses.group);

    let view: View | null = null;
    const ptr = { x: 0, y: 0, on: 0 };
    const aim = { x: 0, y: 0, on: 0 };
    let p = reduced ? 1 : 0;
    let last = 0;
    let raf = 0;
    let quiet = 0;
    let announced = false;

    const scrolled = () => {
      if (reduced) return 1;
      const r = section.getBoundingClientRect();
      return clamp(-r.top / Math.max(1, r.height - canvas.clientHeight));
    };

    const draw = (v: View) => {
      const f = frameAt(p, v, ptr);
      const g = f.glasses;
      camera.position.set(f.cam.x, f.cam.y, f.cam.z);
      glasses.group.position.set(g.x, g.y, g.z);
      glasses.group.rotation.set(g.rx, g.ry, g.rz);
      glasses.set(g.scale, g.opacity);
      glasses.group.updateMatrixWorld(true);
      through.value.copy(glasses.group.matrixWorld).invert();
      sitter.set(f.blur, 1);
      floor.set(f.blur);
      for (const { mesh, set, s } of shots)
        set(f.blur * (1 - mesh.position.z * 0.12), s.leaves ? f.leaving : 1); // further away, softer
      const soft = 1 - f.words;
      words.style.opacity = String(f.words);
      words.style.filter = soft
        ? `blur(calc(var(--blur-soft) * ${soft}))`
        : "none";
      words.style.translate = soft ? `0 calc(var(--rise) * ${soft})` : "none";
      section.toggleAttribute("data-words", f.words > 0.35); // the headline starts writing itself (headline.tsx)
      start.style.opacity = String(f.start);
      start.style.visibility = f.start ? "visible" : "hidden";
      renderer.render(scene, camera);
    };

    // Standing still, with the intro gone: the binder clips get ready now (folder-clip.tsx)
    const rest = () => {
      if (
        announced ||
        raf ||
        !document.documentElement.hasAttribute("data-landed")
      )
        return;
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => {
        announced = true;
        window.dispatchEvent(new Event("hero-written"));
      }, 700);
    };
    const wake = () => {
      window.clearTimeout(quiet);
      if (raf) return;
      if (performance.now() - last > 100) last = performance.now() - 16;
      raf = requestAnimationFrame(tick);
    };
    const tick = (now: number) => {
      raf = 0;
      if (!view) return;
      const dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      const to = scrolled();
      p = Math.abs(to - p) < 1e-4 ? to : damp(p, to, 4.5, dt);
      for (const k of ["x", "y", "on"] as const)
        ptr[k] =
          Math.abs(aim[k] - ptr[k]) < 1e-3
            ? aim[k]
            : damp(ptr[k], aim[k], 6, dt);
      draw(view);
      if (p !== to || ptr.x !== aim.x || ptr.y !== aim.y || ptr.on !== aim.on)
        wake();
      else rest();
    };

    const onScroll = () => {
      if (p !== scrolled()) wake(); // nothing to draw once the hero has gone by
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return; // a finger scrolls
      const r = canvas.getBoundingClientRect();
      aim.x = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      aim.y = clamp(1 - ((e.clientY - r.top) / r.height) * 2, -1, 1);
      aim.on = 1;
      wake();
    };
    const onLeave = () => {
      aim.on = 0;
      wake();
    };
    let away = false;
    const resize = () => {
      if (away) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      view = { w, h, top: HEADER, words: words.offsetTop };
      const wide = isWide(view);
      for (const { mesh, s } of shots)
        mesh.position.fromArray(wide ? s.wide : s.tall);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, w < 700 ? 1.75 : 1.5),
      );
      renderer.setSize(w, h, false);
      draw(view); // at once: a resized canvas is empty
      wake();
    };

    await document.fonts?.ready; // the words' height decides where Arij sits on a phone
    // One heavy thing per frame: together they would hold the page up
    for (const { map } of maps) {
      renderer.initTexture(map);
      (map.image as ImageBitmap).close(); // the graphics card has its own copy
      await nextFrame();
    }
    await renderer.compileAsync(scene, camera);
    signal.throwIfAborted();
    const sizes = new ResizeObserver(resize);
    sizes.observe(canvas);
    // Scrolled well past: the drawing surface, the heaviest part, is given back until you return
    const near = new IntersectionObserver(
      ([e]) => {
        if (away === !e!.isIntersecting) return;
        away = !e!.isIntersecting;
        if (away) {
          view = null;
          renderer.setSize(1, 1, false);
        } else {
          p = scrolled();
          resize();
        }
      },
      { rootMargin: "50%" },
    );
    near.observe(section);
    canvas.addEventListener("webglcontextlost", onLost);
    const landed = new MutationObserver(rest);
    landed.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-landed"],
    });
    if (!reduced) {
      window.addEventListener("scroll", onScroll, { passive: true });
      section.addEventListener("pointermove", onMove);
      section.addEventListener("pointerleave", onLeave);
    }
    section.dataset.ready = ""; // the waiting picture goes (globals.css .hero-fallback)
    cleanups.unshift(() => {
      delete section.dataset.ready;
      delete section.dataset.words;
      cancelAnimationFrame(raf);
      window.clearTimeout(quiet);
      sizes.disconnect();
      near.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      landed.disconnect();
      window.removeEventListener("scroll", onScroll);
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
    });
    return stop;
  } catch (e) {
    stop();
    throw e;
  }
}
