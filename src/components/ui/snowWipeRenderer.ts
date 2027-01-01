const VERTEX = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

/*
 * Il fronte è una soglia sul rumore: la quota di ogni pixel, spostata da lobi larghi e
 * sfrangiature fini, viene confrontata con l'avanzamento. Un secondo strato in ombra e
 * qualche fiocco staccato danno lo spessore della neve strappata.
 */
const FRAGMENT = `
precision highp float;
uniform vec2 uResolution;
uniform float uProgress;
uniform float uReveal;
uniform float uSeed;
uniform vec3 uSnow;
uniform vec3 uShade;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float bottom = mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x);
  float top = mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x);
  return mix(bottom, top, f.y);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 5; i++) {
    value += noise(p) * amplitude;
    p = p * 2.07 + 17.3;
    amplitude *= 0.5;
  }
  return value;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec2 p = gl_FragCoord.xy / min(uResolution.x, uResolution.y);
  p.x += uSeed;

  float lobes = (fbm(p * 1.7) - 0.5) * 0.62;
  float tear = (fbm(p * 11.0 + 4.0) - 0.5) * 0.16;
  float fibre = (noise(p * 130.0) - 0.5) * 0.018;
  float height = uv.y + lobes + tear + fibre;

  float front = mix(-0.5, 1.5, uProgress);
  float side = mix(1.0, -1.0, uReveal);
  // Positivo dove la neve copre, negativo dove si vede sotto.
  float depth = (front - height) * side;

  float layer = 0.045 + 0.05 * fbm(p * 5.0 + 31.0);
  float snow = smoothstep(0.0, 0.004, depth - layer);
  float shade = smoothstep(0.0, 0.004, depth);

  vec2 cell = p * 46.0;
  float pick = hash(floor(cell) + 9.0);
  float radius = 0.1 + 0.3 * hash(floor(cell) + 3.0);
  float flake = 1.0 - smoothstep(radius - 0.08, radius, length(fract(cell) - 0.5));
  flake *= step(0.86, pick) * smoothstep(-0.2, -0.01, depth) * step(depth, 0.0);

  float alpha = max(max(shade, snow), flake);
  vec3 colour = mix(uShade, uSnow, max(snow, flake));
  gl_FragColor = vec4(colour * alpha, alpha);
}
`;

const SNOW = [238 / 255, 243 / 255, 244 / 255] as const;
const SHADE = [176 / 255, 199 / 255, 208 / 255] as const;
const MAX_DPR = 1.5;

export type WipeMode = "cover" | "reveal";

export interface SnowWipeRenderer {
  draw: (mode: WipeMode, progress: number) => void;
  resize: () => void;
  isLost: () => boolean;
  dispose: () => void;
}

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vertex || !fragment || !program) {
    return null;
  }
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    return null;
  }
  return program;
}

/** Restituisce null quando WebGL manca o lo shader non compila: chi chiama passa alla dissolvenza. */
export function createSnowWipeRenderer(canvas: HTMLCanvasElement): SnowWipeRenderer | null {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  if (!gl) {
    return null;
  }
  const program = createProgram(gl);
  if (!program) {
    return null;
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.useProgram(program);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const resolution = uniform("uResolution");
  const progressUniform = uniform("uProgress");
  const reveal = uniform("uReveal");
  const seed = uniform("uSeed");
  gl.uniform3f(uniform("uSnow"), ...SNOW);
  gl.uniform3f(uniform("uShade"), ...SHADE);

  let lastProgress = 1;

  return {
    draw(mode, progress) {
      if (progress < lastProgress) {
        // Ogni passaggio ha un fronte diverso.
        gl.uniform1f(seed, Math.random() * 40);
      }
      lastProgress = progress;
      gl.uniform1f(reveal, Number(mode === "reveal"));
      gl.uniform1f(progressUniform, progress);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    resize() {
      const ratio = Math.min(window.devicePixelRatio, MAX_DPR);
      const width = Math.round(canvas.clientWidth * ratio);
      const height = Math.round(canvas.clientHeight * ratio);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
    },
    isLost: () => gl.isContextLost(),
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
