/** Static lit triangle, shown when WebGPU isn't available or the 3D scene fails to start. */
export function IntroFallback() {
  return (
    <div data-testid="intro-fallback" aria-hidden className="absolute inset-0 flex items-center justify-center pb-[12svh]">
      <svg viewBox="-60 -60 320 300" className="w-[min(52vw,320px)] overflow-visible">
        <defs>
          <filter id="intro-fallback-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <radialGradient id="intro-fallback-floor">
            <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="176" rx="160" ry="22" fill="url(#intro-fallback-floor)" />
        <polygon points="100,0 200,173 0,173" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="10" filter="url(#intro-fallback-glow)" />
        <polygon points="100,0 200,173 0,173" fill="#000" stroke="#fff" strokeOpacity="0.9" strokeWidth="1.25" />
      </svg>
    </div>
  );
}
