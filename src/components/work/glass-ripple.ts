// WebGPU glass ripple for a project screenshot, drawn with vgpu (the same library as the
// intro). Loaded only on featured cards, on devices that hover, with motion allowed.

export interface Ripple {
  /** Pointer position over the card, 0..1 from the top-left */
  pointer(x: number, y: number): void;
  hover(on: boolean): void;
  dispose(): void;
}

export async function createRipple(canvas: HTMLCanvasElement, src: string): Promise<Ripple> {
  const [{ init, surface, effect, texture, sampler, frame }, { default: shader }] = await Promise.all([
    import("vgpu"),
    import("./ripple.wgsl"),
  ]);
  const gpu = await init();
  const bitmap = await createImageBitmap(await (await fetch(src)).blob());
  const shotTexture = texture(gpu, {
    kind: "2d",
    size: [bitmap.width, bitmap.height],
    format: "rgba8unorm",
    usage: ["copy_dst", "texture_binding", "render_attachment"],
    label: "work-shot",
  });
  gpu.gpu.queue.copyExternalImageToTexture({ source: bitmap }, { texture: shotTexture.gpu }, [
    bitmap.width,
    bitmap.height,
  ]);
  const imageAspect = bitmap.width / bitmap.height;
  bitmap.close();
  const shotSampler = sampler(gpu, {
    minFilter: "linear",
    magFilter: "linear",
    addressModeU: "clamp-to-edge",
    addressModeV: "clamp-to-edge",
  });
  const out = surface(gpu, canvas, { dpr: [1, 2] });
  const params = { mouse: [0.5, 0.5] as [number, number], cover: [1, 1] as [number, number], time: 0, hover: 0 };
  const ripple = effect(gpu, shader, { label: "work-ripple", set: { params, shot: shotTexture, shotSampler } });

  let target = 0;
  let raf = 0;
  let last = performance.now();
  let disposed = false;

  const coverFor = (): [number, number] => {
    const r = canvas.getBoundingClientRect();
    const canvasAspect = r.width / Math.max(1, r.height);
    return canvasAspect > imageAspect ? [1, imageAspect / canvasAspect] : [canvasAspect / imageAspect, 1];
  };

  const tick = (now: number) => {
    raf = 0;
    if (disposed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    params.time += dt;
    params.hover += (target - params.hover) * (1 - Math.exp(-dt * 6));
    ripple.set({ params });
    frame(gpu, (f) => f.pass(out, ripple));
    // Keep going while hovered or still settling; stop when fully at rest
    if (target > 0 || params.hover > 0.002) raf = requestAnimationFrame(tick);
  };
  const wake = () => {
    if (!raf) {
      last = performance.now();
      params.cover = coverFor(); // once per hover, not per frame: it reads the layout
      raf = requestAnimationFrame(tick);
    }
  };
  wake();

  return {
    pointer(x, y) {
      params.mouse = [x, y];
      wake();
    },
    hover(on) {
      target = on ? 1 : 0;
      wake();
    },
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      shotTexture.destroy?.();
      gpu.dispose();
    },
  };
}
