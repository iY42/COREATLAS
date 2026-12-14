export type Vec3 = [number, number, number];

export interface Mesh {
  shape: "box" | "cyl";
  pos: Vec3;
  size: Vec3;
  color: string;
  glow?: number;
  /** Static rotation around Z, in radians. */
  rz?: number;
  /** Spin around this point (radians per second = speed). */
  pivot?: Vec3;
  speed?: number;
  /** Position override for animation, in seconds. */
  move?: (t: number) => Vec3;
  /** Brightness multiplier over time, for blinking lights. */
  blink?: (t: number) => number;
}

export interface Part {
  name: string;
  info: string;
  explode: Vec3;
  meshes: Mesh[];
}

export interface Model {
  id: string;
  name: string;
  summary: string;
  distance: number;
  parts: Part[];
}

type Mat4 = Float32Array;

function mul(a: Mat4, b: Mat4): Mat4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) o[c * 4 + r]! += a[k * 4 + r]! * b[c * 4 + k]!;
  return o;
}
const identity = (): Mat4 => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function translate([x, y, z]: Vec3): Mat4 {
  const m = identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}
function scale([x, y, z]: Vec3): Mat4 {
  const m = identity();
  m[0] = x;
  m[5] = y;
  m[10] = z;
  return m;
}
function rotate(axis: "x" | "y" | "z", a: number): Mat4 {
  const m = identity();
  const c = Math.cos(a);
  const s = Math.sin(a);
  const [i, j] = axis === "x" ? [1, 2] : axis === "y" ? [2, 0] : [0, 1];
  m[i * 4 + i] = c;
  m[j * 4 + j] = c;
  m[i * 4 + j] = s;
  m[j * 4 + i] = -s;
  return m;
}
function perspective(aspect: number): Mat4 {
  const f = 1 / Math.tan(0.35);
  const near = 0.1;
  const far = 200;
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

/** Unit shapes (size 1), interleaved position + normal. */
function boxData(): number[] {
  const out: number[] = [];
  for (let axis = 0; axis < 3; axis++)
    for (const side of [-1, 1]) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      const corner = (a: number, b: number): void => {
        const p = [0, 0, 0];
        const n = [0, 0, 0];
        p[axis] = side * 0.5;
        p[u] = a;
        p[v] = b;
        n[axis] = side;
        out.push(...p, ...n);
      };
      corner(-0.5, -0.5);
      corner(0.5, -0.5);
      corner(0.5, 0.5);
      corner(-0.5, -0.5);
      corner(0.5, 0.5);
      corner(-0.5, 0.5);
    }
  return out;
}
/** Cylinder along Z. */
function cylData(segments = 40): number[] {
  const out: number[] = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const b = ((i + 1) / segments) * Math.PI * 2;
    const [ax, ay, bx, by] = [Math.cos(a) / 2, Math.sin(a) / 2, Math.cos(b) / 2, Math.sin(b) / 2];
    const side = (x: number, y: number, z: number): void => {
      out.push(x, y, z, x * 2, y * 2, 0);
    };
    side(ax, ay, -0.5);
    side(bx, by, -0.5);
    side(bx, by, 0.5);
    side(ax, ay, -0.5);
    side(bx, by, 0.5);
    side(ax, ay, 0.5);
    for (const z of [-0.5, 0.5]) {
      const n = z * 2;
      out.push(0, 0, z, 0, 0, n, ax, ay, z, 0, 0, n, bx, by, z, 0, 0, n);
    }
  }
  return out;
}

const VERT = `
attribute vec3 aPos; attribute vec3 aNormal;
uniform mat4 uProj, uModelView; uniform vec3 uSize;
varying vec3 vN; varying vec3 vP;
void main() {
  vec4 p = uModelView * vec4(aPos, 1.0);
  // Normal matrix for rotation * non-uniform scale.
  vN = mat3(uModelView) * (aNormal / (uSize * uSize));
  vP = p.xyz;
  gl_Position = uProj * p;
}`;
const FRAG = `
precision mediump float;
uniform vec3 uColor; uniform float uGlow; uniform float uFlat;
varying vec3 vN; varying vec3 vP;
void main() {
  if (uFlat > 0.5) { gl_FragColor = vec4(uColor, 1.0); return; }
  vec3 n = normalize(vN);
  vec3 l = normalize(vec3(0.45, 0.7, 0.6));
  vec3 v = normalize(-vP);
  float diff = max(dot(n, l), 0.0);
  float spec = pow(max(dot(n, normalize(l + v)), 0.0), 40.0);
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 c = uColor * (0.55 + 0.8 * diff) + vec3(0.35) * spec + vec3(0.15, 0.35, 1.0) * rim * 0.35;
  gl_FragColor = vec4(mix(c, uColor * 1.25, uGlow), 1.0);
}`;

function rgb(hex: string): Vec3 {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export interface Viewer {
  setModel(model: Model): void;
  setExploded(value: boolean): void;
  reset(): void;
  select(name: string | null): void;
  screenshot(): string;
  destroy(): void;
}

/** Returns null when WebGL is unavailable. */
export function createViewer(
  canvas: HTMLCanvasElement,
  initial: Model,
  onPick: (part: Part | null) => void = () => {},
): Viewer | null {
  const gl = canvas.getContext("webgl", { antialias: true, preserveDrawingBuffer: true });
  if (!gl) return null;

  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);

  const shapes = Object.fromEntries(
    (
      [
        ["box", boxData()],
        ["cyl", cylData()],
      ] as const
    ).map(([key, data]) => {
      const buffer = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      return [key, { buffer, count: data.length / 6 }];
    }),
  ) as Record<Mesh["shape"], { buffer: WebGLBuffer; count: number }>;

  const aPos = gl.getAttribLocation(program, "aPos");
  const aNormal = gl.getAttribLocation(program, "aNormal");
  gl.enableVertexAttribArray(aPos);
  gl.enableVertexAttribArray(aNormal);
  const loc = (n: string): WebGLUniformLocation => gl.getUniformLocation(program, n)!;
  const u = {
    proj: loc("uProj"),
    mv: loc("uModelView"),
    size: loc("uSize"),
    color: loc("uColor"),
    glow: loc("uGlow"),
    flat: loc("uFlat"),
  };
  gl.enable(gl.DEPTH_TEST);

  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let model = initial;
  let yaw = -0.6;
  let pitch = 0.55;
  let zoom = 1;
  let explode = 0;
  let exploded = false;
  let selected: string | null = null;
  let dragging = false;
  let moved = 0;
  let last = { x: 0, y: 0 };
  let frame = 0;
  let previous = 0;

  function draw(time: number, picking: boolean): void {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const h = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl!.viewport(0, 0, w, h);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    const aspect = w / h;
    gl!.uniformMatrix4fv(u.proj, false, perspective(aspect));
    // Pull the camera back on narrow screens so the model still fits.
    const distance = (model.distance * zoom) / Math.min(1, aspect);
    const view = mul(translate([0, 0, -distance]), mul(rotate("x", pitch), rotate("y", yaw)));
    const t = still ? 0 : time / 1000;

    model.parts.forEach((part, index) => {
      const offset = part.explode.map((v) => v * explode) as Vec3;
      for (const m of part.meshes) {
        const pos = m.move ? m.move(t) : m.pos;
        let world = translate(offset);
        if (m.pivot) {
          const spin = rotate("z", t * (m.speed ?? 0));
          const back = m.pivot.map((v) => -v) as Vec3;
          world = mul(world, mul(translate(m.pivot), mul(spin, translate(back))));
        }
        world = mul(world, translate(pos));
        if (m.rz) world = mul(world, rotate("z", m.rz));
        const mv = mul(view, mul(world, scale(m.size)));
        const shape = shapes[m.shape];
        gl!.bindBuffer(gl!.ARRAY_BUFFER, shape.buffer);
        gl!.vertexAttribPointer(aPos, 3, gl!.FLOAT, false, 24, 0);
        gl!.vertexAttribPointer(aNormal, 3, gl!.FLOAT, false, 24, 12);
        gl!.uniformMatrix4fv(u.mv, false, mv);
        gl!.uniform3fv(u.size, m.size);
        gl!.uniform1f(u.flat, picking ? 1 : 0);
        if (picking) {
          gl!.uniform3f(u.color, (index + 1) / 255, 0, 0);
        } else {
          const boost = (m.blink ? m.blink(t) : 1) * (selected === part.name ? 1.6 : 1);
          gl!.uniform3fv(u.color, rgb(m.color).map((c) => c * boost));
          gl!.uniform1f(u.glow, selected === part.name ? 0.35 : (m.glow ?? 0));
        }
        gl!.drawArrays(gl!.TRIANGLES, 0, shape.count);
      }
    });
  }

  function loop(time: number): void {
    const dt = Math.min(0.05, (time - previous) / 1000);
    previous = time;
    explode += ((exploded ? 1 : 0) - explode) * Math.min(1, dt * 7);
    if (!dragging && !still && !selected) yaw += dt * 0.15;
    draw(time, false);
    frame = requestAnimationFrame(loop);
  }

  function pick(x: number, y: number): void {
    const box = canvas.getBoundingClientRect();
    draw(previous, true);
    const px = new Uint8Array(4);
    const sx = Math.floor(((x - box.left) / box.width) * canvas.width);
    const sy = Math.floor((1 - (y - box.top) / box.height) * canvas.height);
    gl!.readPixels(sx, sy, 1, 1, gl!.RGBA, gl!.UNSIGNED_BYTE, px);
    const part = px[3] ? (model.parts[px[0]! - 1] ?? null) : null;
    selected = part?.name ?? null;
    draw(previous, false);
    onPick(part);
  }

  const down = (e: PointerEvent): void => {
    dragging = true;
    moved = 0;
    last = { x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent): void => {
    if (!dragging) return;
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    moved += Math.abs(dx) + Math.abs(dy);
    yaw += dx * 0.008;
    pitch = Math.max(-1.4, Math.min(1.4, pitch + dy * 0.008));
    last = { x: e.clientX, y: e.clientY };
  };
  const up = (e: PointerEvent): void => {
    if (dragging && moved < 6) pick(e.clientX, e.clientY);
    dragging = false;
  };
  const clampZoom = (z: number): number => Math.max(0.55, Math.min(1.8, z));
  const wheel = (e: WheelEvent): void => {
    e.preventDefault();
    zoom = clampZoom(zoom * (e.deltaY > 0 ? 1.08 : 0.92));
  };
  const key = (e: KeyboardEvent): void => {
    if (e.key === "ArrowLeft") yaw -= 0.15;
    else if (e.key === "ArrowRight") yaw += 0.15;
    else if (e.key === "ArrowUp") pitch = Math.max(-1.4, pitch - 0.15);
    else if (e.key === "ArrowDown") pitch = Math.min(1.4, pitch + 0.15);
    else if (e.key === "+" || e.key === "=") zoom = clampZoom(zoom * 0.9);
    else if (e.key === "-") zoom = clampZoom(zoom * 1.1);
    else return;
    e.preventDefault();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", () => (dragging = false));
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("keydown", key);
  frame = requestAnimationFrame(loop);

  return {
    setModel(next) {
      model = next;
      selected = null;
      explode = 0;
      exploded = false;
      zoom = 1;
    },
    setExploded: (v) => (exploded = v),
    reset() {
      yaw = -0.6;
      pitch = 0.55;
      zoom = 1;
      selected = null;
    },
    select: (name) => (selected = name),
    screenshot() {
      draw(previous, false);
      return canvas.toDataURL("image/png");
    },
    destroy() {
      cancelAnimationFrame(frame);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
