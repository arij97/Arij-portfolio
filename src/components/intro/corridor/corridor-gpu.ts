// WebGPU corridor (vgpu, like the rest of the site's shaders). One full-screen effect.

import { doorSize } from "../timeline";

export interface CorridorGpu {
  /** 0 soft blur … 1 crisp */
  focus(f: number): void;
  /** Pointer, -0.5..0.5 from the centre */
  pointer(x: number, y: number): void;
  dispose(): void;
}

export async function createCorridor(canvas: HTMLCanvasElement): Promise<CorridorGpu> {
  const [{ init, surface, effect, frame }, { default: shader }] = await Promise.all([
    import("vgpu"),
    import("./corridor.wgsl"),
  ]);
  const gpu = await init();
  const out = surface(gpu, canvas, { dpr: [1, 1.5] });
  const params = {
    res: [1, 1] as [number, number],
    door: [0.36, 0.12] as [number, number],
    mouse: [0, 0] as [number, number],
    time: 0,
    focus: 0,
  };
  const fx = effect(gpu, shader, { label: "intro-corridor", set: { params } });
  const mouse = { x: 0, y: 0 };
  let raf = 0;
  let disposed = false;
  const start = performance.now();

  const tick = (now: number) => {
    raf = 0;
    if (disposed) return;
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    const d = doorSize(w, h);
    params.res = [w, h];
    params.door = [d.x, d.y];
    params.time = (now - start) / 1000;
    // Ease toward the pointer, so the view drifts rather than jumps
    params.mouse = [
      params.mouse[0] + (mouse.x - params.mouse[0]) * 0.06,
      params.mouse[1] + (mouse.y - params.mouse[1]) * 0.06,
    ];
    fx.set({ params });
    frame(gpu, (fr) => fr.pass(out, fx));
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return {
    focus(f) {
      params.focus = f;
    },
    pointer(x, y) {
      mouse.x = x;
      mouse.y = y;
    },
    dispose() {
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      gpu.dispose();
    },
  };
}
