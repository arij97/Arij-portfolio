// The bend, from the Warp Cards build prompt (uberdesigner, warp-cards v1.0.0), unchanged.

/**
 * Each card is a mesh in its own px (aP), placed at uX (stage px from the middle), scaled by uS and moved down by
 * uY (0 here). Past 56 % of the half-width the track pulls it outward (cubic, up to 420 px) and stretches it up and
 * down (up to 3.4 ×), so the neighbours curl away at the sides. The stage's 1080 px map to clip space −1 … 1.
 */
export const VERTEX = `#version 300 es
in vec2 aP;
uniform float uX, uS, uY;
out vec2 vL;
out float vW;
out float vD;
out float vE;
void main() {
  vec2 lp = aP;
  float sx = uX + lp.x * uS, sy = lp.y * uS + uY;
  float u = abs(sx) / 540.;
  float w = smoothstep(.56, 1.16, u);
  float w2 = w * w;
  sx = sign(sx) * (abs(sx) + 420. * w2 * w);
  sy *= 1. + 2.4 * w2;
  vL = lp;
  vW = w2;
  vD = sign(sx);
  vE = w;
  gl_Position = vec4(sx / 540., -sy / 540., 0., 1.);
}`;

/**
 * A rounded-rectangle edge (radius uR, half-size uH) that softens as the card bends; 32 taps smear the face outward
 * along the bend with a slight vertical spread and split red and blue apart; the bent part's light areas brighten a
 * little; uA is the card's opacity (1 here). Premultiplied output.
 */
export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vL;
in float vW;
in float vD;
in float vE;
out vec4 o;
uniform sampler2D uT;
uniform vec2 uH;
uniform float uR, uA;
float sdf(vec2 p) {
  vec2 q = abs(p) - uH + uR;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uR;
}
void main() {
  float d = sdf(vL);
  float aa = fwidth(d) * .9 + vW * 150.;
  float a = 1. - smoothstep(-aa * .35, aa, d);
  if (a <= 0.002) discard;
  vec2 uv = vL / (uH * 2.) + .5;
  float sm = vW * .30, ca = vW * .022, vy = vW * .025;
  vec3 c = vec3(0.);
  for (int i = 0; i < 32; i++) {
    float f = float(i) / 31.;
    vec2 q = uv - vec2(vD * sm * f * f, 0.) + vec2(0., vy * (f - .5));
    q = clamp(q, vec2(.002), vec2(.998));
    c.r += texture(uT, q + vec2(vD * ca, 0.)).r;
    c.g += texture(uT, q).g;
    c.b += texture(uT, q - vec2(vD * ca, 0.)).b;
  }
  c /= 32.;
  float lum = dot(c, vec3(.299, .587, .114));
  c = mix(c, c * 1.1 + .02, vE * smoothstep(.2, .9, lum));
  a *= uA;
  o = vec4(c * a, a);
}`;
