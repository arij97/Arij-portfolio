import type * as T from "three";
import { makeFloor, makePicture } from "./room-model";
import { endCamera, FOV, isWide, SITTER, type View } from "./room-path";
import { SHOTS, SITTING } from "./hero-data";

/** The room's grey: the hero's background (hero.tsx) */
const ROOM = 0xe9e9e9;
/** Where the floating header ends, px from the top */
const HEADER = 76;

/** Decoded and resized away from the page's own thread, so the intro keeps turning smoothly */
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
};

/**
 * Draws the room: Arij sitting among her own work, sharp, once, and again when the screen changes size.
 * Nothing moves: no scroll, no pointer. Once the intro has handed over (html[data-landed]) it marks the section
 * data-words, so the headline starts writing itself (headline.tsx), then tells the page the hero is written.
 * `onLost`: the browser took the 3D back (a phone left asleep); it has to start again on a new canvas.
 * Throws when there is no WebGL (hero.tsx then shows the still version). Returns what stops it.
 */
export async function startRoom(
  { section, canvas }: Parts,
  signal: AbortSignal,
  onLost: () => void,
) {
  // The pictures come down at the same time as three.js, not after it
  const [THREE, pictures] = await Promise.all([
    import("three"),
    Promise.all([SITTING, ...SHOTS].map((s) => loadPicture(s.src, s.px))),
  ]);
  signal.throwIfAborted();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const cleanups = [() => renderer.dispose()];
  const stop = () => cleanups.splice(0).forEach((f) => f());

  try {
    renderer.setClearColor(ROOM, 1);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.02, 80);

    const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const maps = pictures.map((img) => makeMap(THREE, img, anisotropy));
    cleanups.unshift(() => {
      for (const { map } of maps) map.dispose();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        (o.geometry as T.BufferGeometry).dispose();
        (o.material as T.Material).dispose();
      });
    });
    signal.throwIfAborted();

    const picture = (i: number, w: number, order: number) => {
      const { map, w: pxW, h: pxH } = maps[i]!;
      const made = makePicture(THREE, map, pxW, pxH, w);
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
    const floor = makeFloor(THREE);
    scene.add(floor.mesh);

    let view: View | null = null;
    let quiet = 0;
    let announced = false;

    const draw = (v: View) => {
      const end = endCamera(v);
      camera.position.set(end.x, end.y, end.z);
      sitter.set(0, 1); // sharp
      floor.set(0);
      // On a wide screen the work on the left clears away for the words
      for (const { set, s } of shots) set(0, s.leaves && isWide(v) ? 0 : 1);
      renderer.render(scene, camera);
    };

    /** The intro has handed over (or there never was one): the headline can start writing */
    const handedOver = () => {
      if (announced || !document.documentElement.hasAttribute("data-landed"))
        return;
      announced = true;
      section.toggleAttribute("data-words", true);
      window.clearTimeout(quiet);
      quiet = window.setTimeout(
        () => window.dispatchEvent(new Event("hero-written")),
        700,
      );
    };

    let away = false;
    const resize = () => {
      if (away) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      view = { w, h, top: HEADER, words: words() };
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
    };
    const words = () =>
      section.querySelector<HTMLElement>(".hero-words")?.offsetTop ?? 0;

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
        } else resize();
      },
      { rootMargin: "50%" },
    );
    near.observe(section);
    canvas.addEventListener("webglcontextlost", onLost);
    const landed = new MutationObserver(handedOver);
    landed.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-landed"],
    });
    handedOver();
    section.dataset.ready = ""; // the waiting picture goes (globals.css .hero-fallback)
    cleanups.unshift(() => {
      delete section.dataset.ready;
      delete section.dataset.words;
      window.clearTimeout(quiet);
      sizes.disconnect();
      near.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      landed.disconnect();
    });
    return stop;
  } catch (e) {
    stop();
    throw e;
  }
}
