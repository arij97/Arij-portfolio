// Glass ripple over a project screenshot (featured cards, on hover).
// Rings spread from the cursor, the glass bulges slightly under it and the colour
// channels split a touch at the edges: then it settles back to the sharp screenshot.
struct Params {
  mouse: vec2f,
  cover: vec2f,
  time: f32,
  hover: f32,
}
@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var shot: texture_2d<f32>;
@group(0) @binding(2) var shotSampler: sampler;

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  // object-fit: cover
  let st = (uv - 0.5) * params.cover + 0.5;
  let m = (params.mouse - 0.5) * params.cover + 0.5;
  let d = st - m;
  let r = length(d);
  let dir = d / max(r, 0.0001);
  let h = params.hover;
  let wave = sin(r * 38.0 - params.time * 5.0) * exp(-r * 5.0) * h * 0.012;
  let bulge = -dir * exp(-r * r * 60.0) * h * 0.02;
  let off = dir * wave + bulge;
  let split = (0.003 + abs(wave) * 0.4) * h;
  let cr = textureSample(shot, shotSampler, st + off + dir * split).r;
  let cg = textureSample(shot, shotSampler, st + off).g;
  let cb = textureSample(shot, shotSampler, st + off - dir * split).b;
  let glint = exp(-r * r * 40.0) * h * 0.06;
  return vec4f(vec3f(cr, cg, cb) + glint, 1.0);
}
