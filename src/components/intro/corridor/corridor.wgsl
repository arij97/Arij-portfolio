// Intro: a dark, foggy corridor leading to a glowing red doorway (the focus square).
// Original scene for the portfolio. The light spills down the walls and pools on the floor;
// `focus` takes it from a soft red blur (0) to crisp edges (1).
struct Params {
  res: vec2f,
  door: vec2f,
  mouse: vec2f,
  time: f32,
  focus: f32,
}
@group(0) @binding(0) var<uniform> params: Params;

const ROUND: f32 = 3.0;

fn hash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}

fn noise(p: vec2f) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2f(1.0, 0.0)), u.x),
    mix(hash(i + vec2f(0.0, 1.0)), hash(i + vec2f(1.0, 1.0)), u.x),
    u.y,
  );
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let aspect = params.res.x / max(params.res.y, 1.0);
  // Screen in viewport heights, centred; the mouse shifts the view a touch (depth)
  let p = (uv - 0.5) * vec2f(aspect, 1.0) - params.mouse * 0.025;
  let door = params.door;
  // Rounded "depth" (a superellipse): 1 on the doorway's edge, growing toward the screen's edges.
  // The exponent sets the shape: 2 = ellipse, higher = squarer; 3 = soft, rounded corners.
  let a = abs(p) / door;
  let q = pow(pow(a.x, ROUND) + pow(a.y, ROUND), 1.0 / ROUND);
  let f = params.focus;

  let soft = mix(0.7, 0.02, f);
  let inside = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, q);
  // Light falling off down the corridor walls
  let z = 1.0 / max(q, 1.0);
  let walls = pow(z, mix(1.2, 2.2, f));
  // Floor: the part of the corridor below the doorway catches more light
  let onFloor = smoothstep(-0.15, 0.15, abs(p.y) / door.y - abs(p.x) / door.x) * step(0.0, p.y);
  let pool = onFloor * pow(z, 1.4) * 0.55;
  // Slow drifting fog, thicker before it comes into focus
  let fog = noise(p * 3.0 + vec2f(params.time * 0.05, params.time * 0.02));
  let haze = (fog - 0.5) * mix(0.18, 0.06, f) * z;

  let bg = vec3f(0.02, 0.0, 0.016);
  let red = vec3f(0.80, 0.44, 0.53); // dusty pink light (#cb7087)
  let deep = vec3f(0.20, 0.06, 0.13);
  // Halo: the doorway's light blooming just outside its edge
  let halo = exp(-max(q - 1.0, 0.0) * mix(2.0, 4.0, f)) * 0.4;
  var col = bg;
  col = mix(col, deep, clamp(walls * 0.35 + haze * 0.5, 0.0, 1.0));
  col = col + red * (walls * walls * 0.08 + pool * 0.35 + halo * (1.0 - inside));
  col = mix(col, red, inside);
  // Faint film grain so the gradients never band
  col = col + (hash(uv * params.res + params.time) - 0.5) * 0.012;
  return vec4f(col, 1.0);
}
