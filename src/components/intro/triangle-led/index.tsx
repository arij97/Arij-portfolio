'use client';

// Adapted from the vgpu "Triangle LED Hero" example (MIT, see ./README.md).
// Change: added onError (startup failures were ignored) and dropped the fixed bg-black
// wrapper class so the parent controls layout; canvas uses touch-pan-y (not touch-none)
// so phones can scroll the page past the intro.
import { useEffect, useRef } from 'react';
import { createRenderer } from './renderer';

export function Example({ onError }: { onError?: (error: unknown) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let renderer: ReturnType<typeof createRenderer>;
    try {
      renderer = createRenderer({ canvas });
    } catch (error) {
      onErrorRef.current?.(error);
      return;
    }
    renderer.ready.catch((error: unknown) => onErrorRef.current?.(error));
    return () => renderer.dispose();
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden" data-testid="intro-scene" aria-hidden>
      <canvas ref={canvasRef} className="block h-full w-full touch-pan-y" />
    </div>
  );
}

export default Example;
