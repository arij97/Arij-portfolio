# Triangle LED (intro scene)

Adapted from the "Triangle LED Hero" example by vgpu (https://vgpu.sh/examples/triangle-led-front, https://github.com/vercel-labs/vgpu), pulled with `npx vgpu examples pull triangle-led-front` at revision 28a4c8ac.

Changes from the original:
- **Shape is a square, not a triangle** (file and function names keep "triangle" to limit churn):
  - settings.ts: `canonicalTriangleGeometry` returns a square (`corners` TL, TR, BR, BL); LED layout runs 4 edges; corner trim uses 90° math.
  - led-buffer.ts: 4 edges of LEDs; pointer hover distance is a square SDF.
  - light-sources-raw.ts: square uniform (center + half side) and 4 corner joins.
  - scene-renderer.ts: LED storage sized from the LED data (was fixed at 72 LEDs); raycast gets TL, TR, BR.
  - renderer.ts: pointer inside test is a square.
  - shaders: `sdf_square` in geometry.wgsl; led-emitters and the dark floor clip to the square; direct-triangle-raycast traces 4 edges (BL = TL + BR − TR).
- Removed the lil-gui debug panel (renderer.ts). `setControls()` still works from code.
- settings.ts: turned off the RGB hover tint (`HOVER_RGB_TINT_DEFAULTS.enabled = false`) so the light stays white.
- index.tsx and renderer.ts: canvas touch-action is `pan-y` instead of `none`, so phones can scroll past it.
- index.tsx: added an `onError` prop (startup failures were ignored), marked the scene `aria-hidden`, and let the parent set the background.

Runs on WebGPU. Browsers without WebGPU get the static fallback (see ../intro-state.ts).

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
