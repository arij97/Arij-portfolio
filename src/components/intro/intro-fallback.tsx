/** Static lit square, shown when WebGPU isn't available, reduced motion is on, or the 3D scene fails. */
export function IntroFallback() {
  return (
    <div data-testid="intro-fallback" aria-hidden className="absolute inset-0 flex items-center justify-center">
      <svg viewBox="-60 -60 280 300" className="w-[min(40vw,240px)] overflow-visible">
        <defs>
          <filter id="intro-fallback-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <radialGradient id="intro-fallback-floor">
            <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="80" cy="164" rx="150" ry="22" fill="url(#intro-fallback-floor)" />
        <rect x="0" y="0" width="160" height="160" fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="10" filter="url(#intro-fallback-glow)" />
        <rect x="0" y="0" width="160" height="160" fill="#000" stroke="#fff" strokeOpacity="0.9" strokeWidth="1.25" />
      </svg>
    </div>
  );
}
