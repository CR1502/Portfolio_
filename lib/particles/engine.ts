import { poses, type Pose } from "./poses";
import { rng } from "./random";
import { NOTHING, POINT_FRAGMENT, POINT_VERTEX, SCREEN, SMOKE, SMOKE_TO_SCREEN, STEP } from "./shaders";

export type Side = "left" | "right" | "center";
export interface Stop {
  name: string;
  side: Side;
  /** Its notes are open, which on upright screens leaves only the top third to be seen in. */
  held?: boolean;
}
/** Part of the way (0 to 1) from one stop to the next. */
export interface Journey { from: Stop; to: Stop; travel: number }
export interface Particles {
  /** Cursor position across the window, from -1 to 1 with up positive. */
  point(x: number, y: number): void;
  destroy(): void;
}
interface Options {
  /** Where the particles should be right now. Asked once a frame. */
  where: () => Journey;
  /** Shapes in the order the page needs them. */
  names: string[];
  count: number;
  film: string;
  /** True where text sits below the shape instead of beside it. */
  stacked: () => boolean;
  /** Draw single frames that never move. */
  still: boolean;
}

const KINDS = ["", "film", "bars", "water", "ridges", "eye"];
const FRAMES = 300, FPS = 9;
/** Floats per particle: body, speed, and paint, four each. */
const STRIDE = 12;

export function createParticles(canvas: HTMLCanvasElement, options: Options): Particles | null {
  const context = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!context) return null;
  const gl = context, { count, still } = options;

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = (vertex: string, fragment: string, outputs?: string[]) => {
    const p = gl.createProgram()!;
    gl.attachShader(p, compile(gl.VERTEX_SHADER, vertex));
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fragment));
    if (outputs) gl.transformFeedbackVaryings(p, outputs, gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(p) || "Shader failed to link");
    const at = new Map<string, WebGLUniformLocation | null>();
    return { p, at: (name: string) => { if (!at.has(name)) at.set(name, gl.getUniformLocation(p, name)); return at.get(name)!; } };
  };
  const step = program(STEP, NOTHING, ["bodyNext", "speedNext", "paintNext"]);
  const points = program(POINT_VERTEX, POINT_FRAGMENT);
  const smoke = program(SCREEN, SMOKE), paste = program(SCREEN, SMOKE_TO_SCREEN);

  const buffer = (data: AllowSharedBufferSource, usage: number) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    return b;
  };
  // Everything starts as unlit dust spread across the view, and gathers into the first shape.
  const random = rng(3), start = new Float32Array(count * STRIDE), seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    seeds[i] = random();
    start.set([(random() * 2 - 1) * 2.6, (random() * 2 - 1) * 1.5, (random() * 2 - 1) * 1.2, 0], i * STRIDE);
  }
  const states = [buffer(start, gl.DYNAMIC_COPY), buffer(start, gl.DYNAMIC_COPY)];
  const seedBuffer = buffer(seeds, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  const attribute = (index: number, b: WebGLBuffer, size: number, stride = 0, offset = 0, bytes = false) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, bytes ? gl.UNSIGNED_BYTE : gl.FLOAT, bytes, stride, offset);
  };
  const reader = (state: WebGLBuffer) => {
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    for (let i = 0; i < 3; i++) attribute(i, state, 4, STRIDE * 4, i * 16);
    attribute(3, seedBuffer, 1);
    return vao;
  };
  const stepFrom = states.map(reader), drawFrom = states.map(reader);
  gl.bindVertexArray(null);
  const feedback = gl.createTransformFeedback();
  const blank = gl.createVertexArray();

  const texture = (unit: number, filter: number) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  texture(0, gl.NEAREST);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([70, 180, 200, 255]));
  const smokeTexture = texture(1, gl.LINEAR), smokeTarget = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, smokeTarget);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, smokeTexture, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  let alive = true, dirty = true;
  let film: HTMLImageElement | null = null;
  const loadFilm = () => {
    if (film) return;
    film = new Image();
    film.onload = () => {
      if (!alive || !film) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, film);
      dirty = true;
    };
    film.src = options.film;
  };

  // Shapes arrive one at a time from the worker. Until a shape is here, the last one stays.
  const shapes = new Map<string, { seats: WebGLBuffer; tints: WebGLBuffer }>();
  const worker = new Worker(new URL("./shapes.worker.ts", import.meta.url));
  worker.onmessage = ({ data }: MessageEvent<{ name: string; seats: Float32Array<ArrayBuffer>; tints: Uint8Array<ArrayBuffer> }>) => {
    if (!alive) return;
    if (data.name === options.names[options.names.length - 1]) loadFilm();
    gl.bindVertexArray(null);
    shapes.set(data.name, { seats: buffer(data.seats, gl.STATIC_DRAW), tints: buffer(data.tints, gl.STATIC_DRAW) });
    dirty = true;
  };
  worker.postMessage({ names: options.names, count });

  let { from, to, travel } = options.where(), bound = "";
  let width = 0, height = 0, ratio = 0, limit = 2, drawn = count;
  let now = 0, clock = 6, flip = 0, slow = 0, raf = 0;
  const target = { x: 0, y: 0 }, look = { x: 0, y: 0 }, cursor = { x: 0, y: 0, power: 0 };
  let aimed = false;
  const ambient = { hue: [...poses.brain.sky], size: 2, back: 0.05, drift: 0 };

  const resize = () => {
    ratio = Math.min(devicePixelRatio || 1, limit);
    width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    canvas.width = width;
    canvas.height = height;
    gl.activeTexture(gl.TEXTURE1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, Math.ceil(width / ratio / 3), Math.ceil(height / ratio / 3), 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    dirty = true;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  /** Column-major rotation about y then x, times a scale. */
  const rotation = (yaw: number, pitch: number, scale: number) => {
    const c = Math.cos(yaw) * scale, s = Math.sin(yaw) * scale, a = Math.cos(pitch), b = Math.sin(pitch);
    return new Float32Array([c, -b * -s, -s * a, 0, a * scale, b * scale, s, -b * c, a * c]);
  };
  const place = (stop: Stop, which: "A" | "B", stacked: boolean) => {
    const pose = poses[stop.name], mirror = stop.side === "left" ? -1 : 1, quiet = pose.kind === "water";
    const sway = Math.sin(clock * 0.21) * pose.sway, tucked = stacked && stop.held;
    gl.uniformMatrix3fv(step.at(`turn${which}`), false, rotation(pose.yaw * mirror + sway + look.x * 0.14, pose.pitch - look.y * 0.1, pose.scale * (tucked ? 0.72 : 1)));
    const x = stacked || stop.side === "center" ? 0 : pose.x * mirror, y = stacked && !quiet ? (tucked ? 0.64 : 0.36) : pose.y;
    gl.uniform4f(step.at(`place${which}`), x, y, KINDS.indexOf(pose.kind ?? ""), pose.gain ?? 1);
  };
  const near = (value: number, goal: number, rate: number) => value + (goal - value) * rate;

  function frame(stamp: number) {
    raf = requestAnimationFrame(frame);
    const elapsed = now ? (stamp - now) / 1000 : 1 / 60;
    now = stamp;
    const next = options.where();
    if (shapes.has(next.from.name) && shapes.has(next.to.name)) {
      const progress = still ? Math.round(next.travel) : next.travel;
      if (next.from.name !== from.name || next.to.name !== to.name || next.to.side !== to.side || next.to.held !== to.held || progress !== travel) dirty = true;
      ({ from, to } = next);
      travel = progress;
      if (from.name === "pipedream" || to.name === "pipedream") loadFilm();
    }
    if (!shapes.has(from.name) || !shapes.has(to.name) || !width) return;
    if (still && !dirty) return;
    dirty = false;

    // If the machine cannot keep up, draw at a lower resolution, then with fewer particles.
    if (!still && elapsed < 0.2) slow = near(slow, elapsed > 0.024 ? 1 : 0, 0.02);
    if (slow > 0.7) {
      slow = 0;
      if (limit > 1) { limit = Math.max(1, Math.min(limit, ratio) - 0.5); resize(); }
      else drawn = Math.max(count * 0.4, drawn * 0.75) | 0;
    }

    const dt = Math.min(elapsed, 1 / 30), stacked = options.stacked(), aspect = width / height;
    const zoom = stacked ? 0.5 * Math.min(1, aspect * 1.9) : 0.8 * Math.min(1, aspect / 1.45);
    if (!still) clock += dt;
    // With no cursor to follow, the eye looks around by itself.
    const goal = aimed ? target : { x: Math.sin(clock * 0.6) * 0.7, y: Math.sin(clock * 0.43) * 0.4 };
    look.x = near(look.x, still ? 0 : goal.x, 1 - Math.exp(-dt * 4));
    look.y = near(look.y, still ? 0 : goal.y, 1 - Math.exp(-dt * 4));
    cursor.power *= Math.exp(-dt * 2.2);

    // Mood of the scene: colour of the smoke, size and depth of the particles.
    const a = poses[from.name], b = poses[to.name], rate = still ? 1 : 1 - Math.exp(-dt * 5);
    const between = (key: (p: Pose) => number) => near(key(a), key(b), travel);
    for (let i = 0; i < 3; i++) ambient.hue[i] = near(ambient.hue[i], between((p) => p.sky[i]), rate);
    ambient.size = near(ambient.size, between((p) => p.size ?? 2), rate);
    ambient.back = near(ambient.back, between((p) => p.back ?? 0.28), rate);
    ambient.drift = near(ambient.drift, scrollY / innerHeight * 0.35, rate);

    gl.disable(gl.BLEND);
    gl.bindVertexArray(blank);
    gl.bindFramebuffer(gl.FRAMEBUFFER, smokeTarget);
    const sw = Math.ceil(width / ratio / 3), sh = Math.ceil(height / ratio / 3);
    gl.viewport(0, 0, sw, sh);
    gl.useProgram(smoke.p);
    gl.uniform2f(smoke.at("size"), sw, sh);
    gl.uniform1f(smoke.at("time"), clock);
    gl.uniform1f(smoke.at("drift"), ambient.drift);
    gl.uniform3f(smoke.at("hue"), ambient.hue[0], ambient.hue[1], ambient.hue[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // Move the particles.
    const pair = `${from.name} ${to.name}`;
    if (pair !== bound) {
      bound = pair;
      const A = shapes.get(from.name)!, B = shapes.get(to.name)!;
      for (const vao of stepFrom) {
        gl.bindVertexArray(vao);
        attribute(4, A.seats, 4);
        attribute(5, A.tints, 4, 0, 0, true);
        attribute(6, B.seats, 4);
        attribute(7, B.tints, 4, 0, 0, true);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
    }
    gl.useProgram(step.p);
    gl.uniform1f(step.at("time"), clock);
    gl.uniform1f(step.at("dt"), dt);
    gl.uniform1f(step.at("travel"), travel);
    gl.uniform1f(step.at("snap"), still ? 1 : 0);
    gl.uniform1f(step.at("zoom"), zoom);
    gl.uniform1f(step.at("aspect"), aspect);
    gl.uniform3f(step.at("cursor"), (cursor.x * aspect) / zoom, cursor.y / zoom, cursor.power);
    gl.uniform1i(step.at("film"), 0);
    const shot = Math.floor(clock * FPS) % FRAMES;
    gl.uniform2f(step.at("frame"), shot % 20, Math.floor(shot / 20));
    // The eye turns toward the cursor from wherever it is on the page.
    const eyeX = to.side === "left" ? -0.42 : stacked ? 0 : 0.42;
    gl.uniformMatrix3fv(step.at("eye"), false, rotation((look.x - (aimed ? eyeX : 0)) * 0.55, -(look.y - (aimed && stacked ? 0.36 : 0)) * 0.4, 1));
    place(from, "A", stacked);
    place(to, "B", stacked);
    gl.bindVertexArray(stepFrom[flip]);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feedback);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, states[1 - flip]);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.beginTransformFeedback(gl.POINTS);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.endTransformFeedback();
    gl.disable(gl.RASTERIZER_DISCARD);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
    flip = 1 - flip;

    // Paint the smoke, then the particles over it.
    gl.viewport(0, 0, width, height);
    gl.bindVertexArray(blank);
    gl.useProgram(paste.p);
    gl.uniform1i(paste.at("smoke"), 1);
    gl.uniform2f(paste.at("size"), width, height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.useProgram(points.p);
    gl.uniform1f(points.at("time"), clock);
    gl.uniform1f(points.at("zoom"), zoom);
    gl.uniform1f(points.at("aspect"), aspect);
    // Fewer particles are drawn a little larger, so a shape stays as solid.
    gl.uniform1f(points.at("unit"), (height / 900) * 1.05 * Math.min(1.5, Math.pow(90000 / drawn, 0.3)));
    gl.uniform1f(points.at("size"), ambient.size);
    gl.uniform1f(points.at("back"), ambient.back);
    gl.bindVertexArray(drawFrom[flip]);
    gl.drawArrays(gl.POINTS, 0, drawn);
  }
  raf = requestAnimationFrame(frame);

  return {
    point(x, y) {
      if (still) return;
      const jump = Math.hypot(x - cursor.x, y - cursor.y);
      cursor.power = aimed ? Math.min(1, cursor.power + jump * 2.5) : 0;
      Object.assign(cursor, { x, y });
      Object.assign(target, { x, y });
      aimed = true;
    },
    destroy() {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      worker.terminate();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
