# Glass Fractal (intro scene)

From the "Glass Fractal" example by vgpu (https://vgpu.sh/examples/glass-fractal, https://github.com/vercel-labs/vgpu), pulled with `npx vgpu examples pull glass-fractal` at revision 28a4c8ac. Kept as the example designs it: light studio background, glass tetrahedron with the Orb inside, mouse tilt, and its WebGPU resource cleanup.

Changes from the original:
- **Assets are served by this site** (`public/glass-fractal/`), not fetched from vgpu.sh: `hero-glass-assets.ts` points at `/glass-fractal/…`. Same files, downloaded unchanged.
- **Removed the lil-gui debug panel** (`renderer.ts`): the `createMaterialDebugGui` helpers, the `lil-gui` import and its cleanup. The scene's debug draws and `?debug=reflection` still work from the URL.
- **Smaller and moving more** (`settings.ts`, `renderer.ts`): camera pulled back about 1.45x, mouse tilt up from 5° to 18° and quicker to follow, plus a slow idle sway added to the pointer (from the orb's running clock) so it keeps moving without a mouse.
- **index.tsx** exports `GlassFractal` with an `onError` prop (startup failures fall back to the still image), marks the canvas `aria-hidden`, uses `touch-action: pan-y` so phones can scroll past it, and drops the Fractal / Orb switch: once ready it calls `setSphereMix(1)`, so the fractal morphs into the Orb (instantly with reduced motion), which keeps animating.

The intro (../intro.tsx) spreads this layer open onto the page on enter and unmounts it, so `dispose()` releases the GPU. Browsers without WebGPU, and reduced motion, get the still fallback (../intro-fallback.tsx).

## License

```
MIT License

Copyright (c) 2025 Vercel, Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
