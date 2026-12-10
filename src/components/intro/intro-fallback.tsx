/**
 * Still glass tetrahedron, shown when WebGPU isn't available, reduced motion is on, or the
 * 3D scene fails. Echoes the Glass Fractal scene on its light studio background: frosted
 * faces, crisp edges, a soft floor shadow.
 */
export function IntroFallback() {
  return (
    <div data-testid="intro-fallback" aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
      <svg viewBox="-40 -40 280 280" className="w-[min(46vw,280px)] overflow-visible">
        <defs>
          <linearGradient id="intro-fallback-face-a" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.10" />
            <stop offset="1" stopColor="#000" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="intro-fallback-face-b" x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity="0.16" />
            <stop offset="1" stopColor="#000" stopOpacity="0.04" />
          </linearGradient>
          <filter id="intro-fallback-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="18" />
          </filter>
        </defs>
        <ellipse cx="100" cy="205" rx="95" ry="14" fill="#000" fillOpacity="0.25" filter="url(#intro-fallback-glow)" />
        {/* Two visible faces of a tetrahedron, apex up */}
        <polygon points="100,10 20,170 110,195" fill="url(#intro-fallback-face-a)" />
        <polygon points="100,10 110,195 185,160" fill="url(#intro-fallback-face-b)" />
        <polyline
          points="20,170 100,10 185,160 110,195 20,170"
          fill="none"
          stroke="#000"
          strokeOpacity="0.55"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <line x1="100" y1="10" x2="110" y2="195" stroke="#000" strokeOpacity="0.3" strokeWidth="1" />
      </svg>
    </div>
  );
}
