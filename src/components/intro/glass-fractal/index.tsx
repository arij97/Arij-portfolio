"use client";

// Adapted from the vgpu "Glass Fractal" example (see README.md in this folder). Kept as the
// example designs it (light studio background), showing the Orb.
// Changes: no Fractal / Orb switch (it morphs to the Orb once ready), an onError prop, the canvas is decorative (aria-hidden),
// and touch-action pan-y so phones can still scroll past it.

import { useEffect, useRef, useState } from "react";
import { createRenderer } from "./renderer";

export function GlassFractal({ onError }: { onError?: (error: unknown) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<ReturnType<typeof createRenderer>>(null);
  const onErrorRef = useRef(onError);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: ReturnType<typeof createRenderer>;
    try {
      renderer = createRenderer({ canvas });
    } catch (error) {
      onErrorRef.current?.(error);
      return;
    }
    rendererRef.current = renderer;
    renderer.ready.then(
      () => {
        if (cancelled) return;
        setIsReady(true);
        // Show the Orb (the example's "Orb" option): it morphs in from the fractal, then keeps moving
        renderer.setSphereMix(1);
      },
      (error: unknown) => {
        if (!cancelled) onErrorRef.current?.(error);
      },
    );
    return () => {
      cancelled = true;
      if (rendererRef.current === renderer) rendererRef.current = null;
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#fafafa]"
      style={{ background: "radial-gradient(ellipse at 95% 0%, #eeeeef 0%, #f6f6f6 45%, #fafafa 78%)" }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`block h-full w-full touch-pan-y transition-opacity duration-500 motion-reduce:transition-none ${
          isReady ? "opacity-100" : "opacity-0"
        }`}
      />

    </div>
  );
}

export default GlassFractal;
