import { CARD_H, CARD_RADIUS, CARD_W, MESH_COLS, MESH_MARGIN, MESH_ROWS } from "./geometry";
import { FRAGMENT, VERTEX } from "./shaders";
import type { View } from "./view";

// The WebGL 2 view, from the Warp Cards build prompt. One change: the canvas is see-through (alpha, cleared to
// nothing), so the section's own background shows behind the cards in both themes.

/** Everything made on one WebGL context; made again when a lost context comes back */
interface Made {
  program: WebGLProgram;
  buffers: WebGLBuffer[];
  textures: WebGLTexture[];
  uX: WebGLUniformLocation | null;
  uS: WebGLUniformLocation | null;
  count: number;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
  return shader;
}

function make(gl: WebGL2RenderingContext, cards: number): Made {
  const program = gl.createProgram();
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX),
    fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  gl.useProgram(program);

  // one mesh for every card: (MESH_COLS + 1) × (MESH_ROWS + 1) points over the card and its margin, in card px
  const pts: number[] = [],
    idx: number[] = [];
  for (let j = 0; j <= MESH_ROWS; j++)
    for (let i = 0; i <= MESH_COLS; i++)
      pts.push(
        -CARD_W / 2 - MESH_MARGIN + ((CARD_W + 2 * MESH_MARGIN) * i) / MESH_COLS,
        -CARD_H / 2 - MESH_MARGIN + ((CARD_H + 2 * MESH_MARGIN) * j) / MESH_ROWS,
      );
  for (let j = 0; j < MESH_ROWS; j++)
    for (let i = 0; i < MESH_COLS; i++) {
      const a = j * (MESH_COLS + 1) + i,
        b = a + 1,
        c = a + MESH_COLS + 1,
        d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const vb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.STATIC_DRAW);
  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, "aP");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  gl.uniform2f(gl.getUniformLocation(program, "uH"), CARD_W / 2, CARD_H / 2);
  gl.uniform1f(gl.getUniformLocation(program, "uR"), CARD_RADIUS);
  gl.uniform1i(gl.getUniformLocation(program, "uT"), 0);
  gl.uniform1f(gl.getUniformLocation(program, "uY"), 0);
  gl.uniform1f(gl.getUniformLocation(program, "uA"), 1);

  const textures = Array.from({ length: cards }, () => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  });
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    program,
    buffers: [vb, ib],
    textures,
    uX: gl.getUniformLocation(program, "uX"),
    uS: gl.getUniformLocation(program, "uS"),
    count: idx.length,
  };
}

/** The WebGL 2 view; null without WebGL 2. `redraw` draws the last moment again when a lost context comes back. */
export function createWarp(canvas: HTMLCanvasElement, faces: HTMLCanvasElement[], redraw: () => void): View | null {
  const gl = canvas.getContext("webgl2", {
    antialias: true,
    premultipliedAlpha: true,
    preserveDrawingBuffer: true,
    alpha: true,
  });
  if (!gl) return null;
  let made: Made | null = make(gl, faces.length);

  const lost = (e: Event) => {
    e.preventDefault();
    made = null;
  };
  const restored = () => {
    made = make(gl, faces.length);
    redraw();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);

  return {
    begin() {
      if (!made || gl.isContextLost()) return false;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      return true;
    },
    upload(i) {
      gl.bindTexture(gl.TEXTURE_2D, made!.textures[i]!);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, faces[i]!);
      gl.generateMipmap(gl.TEXTURE_2D);
    },
    card(i, x, s) {
      const m = made!;
      gl.uniform1f(m.uX, x);
      gl.uniform1f(m.uS, s);
      gl.bindTexture(gl.TEXTURE_2D, m.textures[i]!);
      gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0);
    },
    dispose() {
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      if (made && !gl.isContextLost()) {
        for (const t of made.textures) gl.deleteTexture(t);
        for (const b of made.buffers) gl.deleteBuffer(b);
        gl.deleteProgram(made.program);
      }
      made = null;
    },
  };
}
