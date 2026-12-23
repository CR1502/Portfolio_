import { brainPoints } from "./brain";
import { isLand } from "./land";
import { rng, type Random } from "./random";

/** Where every particle sits in one shape, and what it looks like there. */
export interface Shape {
  /** x, y, z, light */
  seats: Float32Array;
  /** r, g, b, and a place along a path (0 means it is not on one) that light travels over */
  tints: Uint8Array;
}

type V = [number, number, number];
type Particle = { at: V; light: number; tint: V; along?: number };
/** A shape is something that can be asked for one more particle, as often as needed. */
type Sampler = () => Particle;

const TAU = Math.PI * 2;
const ICE: V = [0.62, 0.8, 1], PALE: V = [0.8, 0.86, 1], DEEP: V = [0.24, 0.38, 0.82];
const SEA: V = [0.2, 0.84, 0.74], MINT: V = [0.36, 0.95, 0.66];
const AMBER: V = [1, 0.74, 0.38], EMBER: V = [1, 0.55, 0.32], ROSE: V = [0.98, 0.52, 0.58];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: V, b: V, t: number): V => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => t * t * (3 - 2 * t);
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const pick = <T,>(R: Random, list: readonly T[]) => list[Math.floor(R() * list.length)];
/** Spread around zero, roughly bell shaped, within plus or minus one. */
const bell = (R: Random) => (R() + R() + R()) / 1.5 - 1;
const jitter = (R: Random, p: V, d: number): V => [p[0] + bell(R) * d, p[1] + bell(R) * d, p[2] + bell(R) * d];

function onSphere(R: Random): V {
  const u = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - u * u);
  return [q * Math.cos(a), u, q * Math.sin(a)];
}
/** A glowing ball: mostly skin, with a little inside. */
const ball = (R: Random, c: V, r: number): V => add(c, onSphere(R), r * (R() < 0.75 ? 1 : Math.cbrt(R())));
/** The outline of a rectangle, as x and y in plus or minus one. */
function edge(R: Random, w: number, h: number): [number, number] {
  const t = R() * 2 - 1;
  return R() * (w + h) < w ? [t, R() < 0.5 ? 1 : -1] : [R() < 0.5 ? 1 : -1, t];
}
/** The surface of a rod from a to b. */
function rod(R: Random, a: V, b: V, r: number, t = R()): V {
  const d = add(b, a, -1), n = Math.hypot(...d) || 1, w: V = [d[0] / n, d[1] / n, d[2] / n];
  const u: V = Math.abs(w[2]) < 0.9 ? [-w[1], w[0], 0] : [0, -w[2], w[1]], m = Math.hypot(...u);
  const side: V = [u[0] / m, u[1] / m, u[2] / m];
  const up: V = [w[1] * side[2] - w[2] * side[1], w[2] * side[0] - w[0] * side[2], w[0] * side[1] - w[1] * side[0]];
  const s = R() * TAU;
  return add(add(add(a, d, t), side, Math.cos(s) * r), up, Math.sin(s) * r);
}
/** A level start, a level end, and a smooth rise between them. */
const sweep = (a: V, b: V, t: number): V => [mix(a[0], b[0], t), mix(a[1], b[1], ease(t)), mix(a[2], b[2], ease(t))];
/** Choose between parts of a shape by weight. */
function parts(R: Random, list: [number, Sampler][]): Sampler {
  const total = list.reduce((sum, [w]) => sum + w, 0);
  return () => {
    let r = R() * total;
    for (const [w, sample] of list) if ((r -= w) < 0) return sample();
    return list[0][1]();
  };
}

const samplers: Record<string, (R: Random) => Sampler> = {
  brain(R) {
    const p = brainPoints(rng(7)), n = p.length / 4;
    // Shuffled once and dealt in turn, so no fold is drawn twice while another is missed.
    const order = Uint32Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(R() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let next = 0;
    return () => {
      const k = order[next++ % n] * 4, y = p[k + 1];
      return {
        at: [p[k] * 1.06, y * 1.06 + 0.05, p[k + 2] * 1.06],
        light: Math.pow(p[k + 3], 2.6) * 2.6,
        tint: blend([0.16, 0.85, 0.72], [0.55, 0.86, 1], clamp(0.53 + y * 0.74 + (R() - 0.5) * 0.5)),
      };
    };
  },

  /** A quiet sheet of water, for the parts of the page that are for reading. */
  field(R) {
    return () => {
      const x = (R() * 2 - 1) * 3.4, z = 1.4 - R() * 4.2;
      return { at: [x, 0, z], light: 0.5 + R() * 0.3, tint: blend(DEEP, SEA, clamp(0.5 + x * 0.16 + bell(R) * 0.3)) };
    };
  },

  /** A note on the right, its source on the left. A thread ties each line to the one that backs
   *  it up; one line has nothing behind it, and its thread goes nowhere. */
  groundwork(R) {
    const rows = 9, widths = [0.9, 0.72, 0.84, 0.6, 0.88, 0.78, 0.5, 0.82, 0.66], source = [0, 2, 1, 3, 5, -1, 4, 7, 6];
    const sheet = (s: number, u: number, v: number, z = 0): V => [s * 0.92 + u * 0.62, v * 0.86, z + s * u * 0.16];
    const side = () => (R() < 0.5 ? -1 : 1), row = () => Math.floor(R() * rows), level = (k: number) => 0.78 - k * 0.195;
    return parts(R, [
      [0.16, () => { const [u, v] = edge(R, 0.62, 0.86); return { at: sheet(side(), u, v, bell(R) * 0.02), light: 0.94, tint: ICE }; }],
      [0.1, () => ({ at: sheet(side(), R() * 2 - 1, R() * 2 - 1, -0.05), light: 0.2, tint: ICE })],
      [0.52, () => {
        const s = side(), k = row(), w = widths[s > 0 ? k : (k * 4 + 3) % rows];
        return {
          at: sheet(s, -0.84 + R() * 1.68 * w, level(k) + (R() - 0.5) * 0.062, (R() - 0.5) * 0.05),
          light: 1.25,
          tint: s < 0 ? ICE : source[k] < 0 ? EMBER : MINT,
        };
      }],
      [0.22, () => {
        const k = row(), b = source[k], t = R(), a = sheet(1, -0.86, level(k));
        if (b < 0) {
          const f = t * 0.42;
          return { at: jitter(R, [a[0] - f * 0.9, a[1] - f * f * 1.6, a[2] + f * 0.5], 0.008), light: 0.9, tint: EMBER };
        }
        const c = sheet(-1, -0.8 + 1.7 * widths[(b * 4 + 3) % rows], level(b)), p = sweep(a, c, t);
        p[2] = mix(a[2], c[2], t) + Math.sin(t * Math.PI) * 0.34;
        return { at: jitter(R, p, 0.007), light: 0.72, tint: MINT, along: 1 - t + k * 0.11 };
      }],
    ]);
  },

  /** A wall of 64 by 64 pixels. Its colours come from the dreamed frames, not from here. */
  pipedream(R) {
    let i = 0;
    return () => {
      const c = i++ % 4096;
      return {
        at: [((c % 64) + 0.5 + (R() - 0.5) * 0.78) / 32 - 1, 1 - ((c >> 6) + 0.5 + (R() - 0.5) * 0.78) / 32, (R() - 0.5) * 0.05],
        light: 1.35,
        tint: SEA,
      };
    };
  },

  /** Pictures and captions in one space. A search in the middle lights the nearest five. */
  lensrag(R) {
    const cards: { c: V; w: number; h: number; picture: boolean; hue: V; hit: number }[] = [];
    for (let r = 0; r < 7; r++)
      for (let q = 0; q < 7; q++) {
        const x = (q - 3) * 0.4 + (r % 2 ? 0.1 : -0.1) + bell(R) * 0.05, y = (r - 3) * 0.285 + bell(R) * 0.03;
        if (Math.hypot(x / 1.35, y / 1.02) > 1 || Math.hypot(x, y) < 0.2) continue;
        const picture = (q + r) % 3 !== 0;
        cards.push({
          c: [x, y, bell(R) * 0.75], w: picture ? 0.13 : 0.15, h: picture ? 0.095 : 0.05, picture,
          hue: pick(R, [ICE, DEEP, SEA, [0.55, 0.5, 0.95], [0.85, 0.6, 0.55]] as V[]), hit: 0,
        });
      }
    const query: V = [0, 0, 0.5];
    const near = cards.filter((c) => c.picture).sort((a, b) => Math.hypot(...add(a.c, query, -1)) - Math.hypot(...add(b.c, query, -1)));
    near.slice(0, 5).forEach((c) => { c.hit = 1; });
    const hits = cards.filter((c) => c.hit), rest = cards.filter((c) => !c.hit);
    const card = (c: (typeof cards)[number]): Particle => {
      const glow = c.hit ? 1.25 : 0.8, tint = c.hit ? MINT : c.hue, at = (u: number, v: number): V => [c.c[0] + u * c.w, c.c[1] + v * c.h, c.c[2]];
      if (!c.picture) {
        const k = Math.floor(R() * 3);
        return { at: at(-1 + R() * [2, 1.7, 1.1][k], 0.8 - k * 0.8 + bell(R) * 0.14), light: glow * 1.2, tint: PALE };
      }
      if (R() < 0.36) return { at: at(...edge(R, c.w, c.h)), light: glow * 1.3, tint };
      // A small landscape: a sun over two hills.
      const u = R() * 1.8 - 0.9, v = R() * 1.8 - 0.9, sun = Math.hypot(u - 0.4, (v - 0.35) * 0.75) < 0.22;
      const land = v < -0.25 + 0.4 * Math.sin(u * 2.6 + c.c[0] * 9) * 0.6;
      return { at: at(u, v), light: glow * (sun ? 1.5 : land ? 0.95 : 0.3), tint: sun ? AMBER : tint };
    };
    return parts(R, [
      [0.62, () => card(pick(R, rest))],
      [0.16, () => card(pick(R, hits))],
      [0.05, () => {
        // The search itself: a line of text in a rounded field.
        if (R() < 0.55) {
          const a = R() * TAU, right = Math.cos(a) > 0;
          return R() < 0.5
            ? { at: [(R() * 2 - 1) * 0.2, (R() < 0.5 ? 1 : -1) * 0.075, 0.5], light: 1.5, tint: PALE }
            : { at: [(right ? 0.2 : -0.2) + Math.cos(a) * 0.075, Math.sin(a) * 0.075, 0.5], light: 1.5, tint: PALE };
        }
        return { at: [-0.17 + R() * 0.26, bell(R) * 0.022, 0.5], light: 1.8, tint: PALE };
      }],
      [0.12, () => {
        const k = Math.floor(R() * hits.length), t = R(), p = blend(query, hits[k].c, t);
        p[2] += Math.sin(t * Math.PI) * 0.12;
        return { at: jitter(R, p, 0.006), light: 0.95, tint: MINT, along: t + k * 0.2 };
      }],
    ]);
  },

  /** A router, three specialists, and the memory they share. */
  agentforge(R) {
    const hub: V = [-1.05, 0, 0], memory: V = [1.22, 0, 0];
    const team: V[] = [[0.15, 0.78, 0.25], [0.32, 0, -0.3], [0.15, -0.78, 0.25]], hues = [SEA, AMBER, ROSE];
    return parts(R, [
      [0.24, () => ({ at: ball(R, hub, 0.36), light: 1, tint: PALE })],
      [0.39, () => { const k = Math.floor(R() * 3); return { at: ball(R, team[k], 0.27), light: 1, tint: hues[k] }; }],
      [0.15, () => {
        const a = R() * TAU, y = R() < 0.55 ? -0.34 + Math.floor(R() * 5) * 0.17 : -0.34 + R() * 0.68;
        return { at: [memory[0] + Math.cos(a) * 0.25, y, Math.sin(a) * 0.25], light: 0.88, tint: PALE };
      }],
      [0.22, () => {
        const k = Math.floor(R() * 3), first = R() < 0.55, t = R();
        const p = first ? sweep(hub, team[k], t) : sweep(team[k], memory, t);
        return { at: jitter(R, p, 0.013), light: 0.7, tint: [0.32, 0.44, 0.84], along: (first ? 0 : 0.5) + t * 0.5 + k * 0.17 };
      }],
    ]);
  },

  /** Sensor readings, one ridge each. Partway along, the process drifts and they turn. */
  spectra(R) {
    const rows = 26, onset = 0.12;
    const waves = Array.from({ length: rows }, () => [R() * TAU, R() * TAU, 5 + R() * 7, 11 + R() * 14, 0.5 + R()]);
    return parts(R, [
      [0.93, () => {
        const k = Math.floor(R() * rows), x = R() * 2.6 - 1.3, z = 1 - (k / (rows - 1)) * 2, w = waves[k];
        const drift = ease(clamp((x - onset) / 0.75));
        const calm = 0.028 * Math.sin(x * w[2] + w[0]) + 0.02 * Math.sin(x * w[3] + w[1]);
        const wild = drift * (0.2 * w[4] + 0.17 * Math.sin(x * w[2] * 1.3 + w[1]) + 0.09 * Math.sin(x * w[3] * 1.4 + w[0]));
        return {
          at: [x, calm + wild - 0.12 + bell(R) * 0.006, z],
          light: 0.62 + drift * 0.55,
          tint: drift < 0.02 ? ICE : blend(AMBER, EMBER, clamp(drift * 1.3 - 0.3)),
          along: (x + 1.3) / 2.6,
        };
      }],
      [0.07, () => {
        // The moment it is caught: one line across every sensor.
        const z = R() * 2.2 - 1.1;
        return { at: [onset + 0.09, -0.14 + bell(R) * 0.006, z], light: 1.6, tint: PALE };
      }],
    ]);
  },

  /** Sixteen requests at once, into a small cluster of pods. */
  kube(R) {
    const pods: V[] = [];
    for (const x of [0, 1]) for (const y of [0, 1, 2]) for (const z of [0, 1]) pods.push([0.42 + x * 0.5, (y - 1) * 0.5, (z - 0.5) * 0.5]);
    const cube = (c: V, s: number, skin: number): Particle => {
      const p: V = [R() * 2 - 1, R() * 2 - 1, R() * 2 - 1], axis = Math.floor(R() * 3);
      p[axis] = R() < 0.5 ? -1 : 1;
      if (R() > skin) p[(axis + 1) % 3] = R() < 0.5 ? -1 : 1;
      const rim = Math.abs(p[(axis + 1) % 3]) === 1;
      return { at: add(c, p, s), light: rim ? 1.7 : 0.4, tint: rim ? ICE : SEA };
    };
    const streams = Array.from({ length: 16 }, (_, i) => ({
      from: [-1.55, ((i % 8) - 3.5) * 0.27, i < 8 ? 0.42 : -0.42] as V, to: pods[(i * 5) % 6], shift: R(),
    }));
    return parts(R, [
      [0.6, () => cube(pick(R, pods), 0.17, 0.3)],
      [0.1, () => ({ at: jitter(R, pick(R, pods), 0.07), light: 1.7, tint: AMBER })],
      [0.34, () => {
        const s = pick(R, streams), t = R();
        return { at: jitter(R, sweep(s.from, add(s.to, [-0.17, 0, 0]), t), 0.007), light: 0.66, tint: [0.3, 0.56, 0.95], along: t + s.shift };
      }],
      [0.06, () => {
        const s = pick(R, streams);
        return { at: ball(R, s.from, 0.035), light: 1.3, tint: PALE };
      }],
    ]);
  },

  /** Drafts on their way to being published. Each has to pass the gate; one is held back. */
  aeo(R) {
    const ring = 0.92, drafts: { c: V; hue: V; tilt: number }[] = [
      { c: [-1.25, 0, 0], hue: ICE, tilt: 0 }, { c: [-0.7, 0, 0], hue: ICE, tilt: 0 },
      { c: [0.66, 0, 0], hue: MINT, tilt: 0 }, { c: [1.2, 0, 0], hue: MINT, tilt: 0 },
      { c: [0.12, -1.02, 0.42], hue: EMBER, tilt: 0.7 },
    ];
    return parts(R, [
      [0.3, () => {
        const a = R() * TAU, b = R() * TAU, r = 0.045;
        return { at: [Math.cos(b) * r, Math.sin(a) * (ring + Math.sin(b) * r), Math.cos(a) * (ring + Math.sin(b) * r)], light: 1.05, tint: PALE, along: a / TAU };
      }],
      [0.62, () => {
        const d = pick(R, drafts), w = 0.42, h = 0.55;
        let u: number, v: number, light = 1.1;
        if (R() < 0.3) [u, v] = edge(R, w, h);
        else {
          const k = Math.floor(R() * 7);
          u = -0.78 + R() * 1.56 * [0.6, 1, 0.92, 1, 0.8, 0.95, 0.5][k];
          v = 0.76 - k * 0.25 + (R() - 0.5) * (k ? 0.07 : 0.13);
          light = 1.3;
        }
        // The sheets face along the path, so they are seen passing through the ring edge first.
        const y = v * h, z = u * w, c = Math.cos(d.tilt), s = Math.sin(d.tilt);
        return { at: add(d.c, [y * s, y * c, z]), light, tint: d.hue };
      }],
      [0.08, () => { const t = R(); return { at: jitter(R, [mix(-1.5, 1.5, t), 0, 0], 0.012), light: 0.6, tint: DEEP, along: t }; }],
    ]);
  },

  /** Two agents, one for the viewer and one for the advertiser, arguing over a single ad. */
  "01"(R) {
    const sides: { c: V; hue: V }[] = [{ c: [-1.12, 0.02, 0], hue: SEA }, { c: [1.12, 0.02, 0], hue: AMBER }];
    return parts(R, [
      [0.46, () => { const s = pick(R, sides); return { at: ball(R, s.c, 0.4), light: 0.95, tint: s.hue }; }],
      [0.3, () => {
        const s = pick(R, sides), k = Math.floor(R() * 7) - 3, t = R(), from = add(s.c, [s.c[0] < 0 ? 0.36 : -0.36, k * 0.05, 0]);
        const to: V = [s.c[0] < 0 ? -0.33 : 0.33, k * 0.12, 0], p = sweep(from, to, t);
        p[1] += Math.sin(t * Math.PI) * k * 0.09;
        return { at: jitter(R, p, 0.007), light: 0.7, tint: s.hue, along: t + k * 0.13 + (s.c[0] < 0 ? 0 : 0.5) };
      }],
      [0.24, () => {
        // The ad: a frame, a play button, two lines of text.
        const r = R();
        if (r < 0.4) { const [u, v] = edge(R, 0.33, 0.46); return { at: [u * 0.33, v * 0.46, bell(R) * 0.01], light: 1.5, tint: PALE }; }
        if (r < 0.75) {
          let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
          return { at: [-0.09 + u * 0.21, 0.26 - u * 0.12 - v * 0.24 + 0, 0], light: 1.2, tint: PALE };
        }
        const k = Math.floor(R() * 2);
        return { at: [-0.23 + R() * (k ? 0.28 : 0.46), -0.17 - k * 0.12 + bell(R) * 0.016, 0], light: 1.4, tint: PALE };
      }],
    ]);
  },

  /** One job, and the five résumés closest to it, best match first. */
  "02"(R) {
    const job: V = [-0.98, 0, 0], people = Array.from({ length: 5 }, (_, i) => ({
      c: [0.86 + i * 0.06, 0.84 - i * 0.42, 0.3 - i * 0.13] as V, match: 1 - i * 0.17,
    }));
    const weight = people.reduce((sum, p) => sum + p.match, 0);
    const byMatch = () => { let r = R() * weight; return people.find((p) => (r -= p.match) < 0) ?? people[0]; };
    return parts(R, [
      [0.24, () => {
        if (R() < 0.38) { const [u, v] = edge(R, 0.42, 0.62); return { at: add(job, [u * 0.42, v * 0.62, 0]), light: 1.2, tint: ICE }; }
        const k = Math.floor(R() * 8), w = [0.55, 0.9, 1, 0.84, 0.95, 0.7, 1, 0.5][k];
        return { at: add(job, [-0.33 + R() * 0.66 * w, 0.48 - k * 0.135 + bell(R) * (k ? 0.014 : 0.03), 0]), light: 1.2, tint: k ? ICE : PALE };
      }],
      [0.48, () => {
        const p = byMatch(), hue = blend(DEEP, MINT, p.match), light = 0.5 + p.match * 0.8, r = R();
        if (r < 0.34) { const [u, v] = edge(R, 0.5, 0.17); return { at: add(p.c, [u * 0.5, v * 0.17, 0]), light, tint: hue }; }
        if (r < 0.52) { const a = R() * TAU, q = Math.sqrt(R()) * 0.09; return { at: add(p.c, [-0.34 + Math.cos(a) * q, Math.sin(a) * q, 0]), light, tint: hue }; }
        const k = Math.floor(R() * 3);
        return { at: add(p.c, [-0.18 + R() * [0.36, 0.56, 0.46][k], 0.08 - k * 0.08 + bell(R) * 0.013, 0]), light, tint: hue };
      }],
      [0.28, () => {
        const p = byMatch(), t = R();
        return { at: jitter(R, sweep(add(job, [0.44, 0, 0]), add(p.c, [-0.52, 0, 0]), t), 0.004 + p.match * 0.012), light: 0.3 + p.match * 0.55, tint: blend(DEEP, MINT, p.match), along: t };
      }],
    ]);
  },

  /** The world, with twenty-five places on it. */
  "03"(R) {
    const point = (lon: number, lat: number, r = 1): V => {
      const a = (lon * Math.PI) / 180, b = (lat * Math.PI) / 180;
      return [Math.sin(a) * Math.cos(b) * r, Math.sin(b) * r, Math.cos(a) * Math.cos(b) * r];
    };
    const anywhere = (): [number, number] => [R() * 360 - 180, (Math.asin(R() * 2 - 1) * 180) / Math.PI];
    const ashore = () => { for (;;) { const p = anywhere(); if (isLand(...p)) return p; } };
    const places: [number, number][] = [];
    while (places.length < 25) {
      const p = ashore();
      if (Math.abs(p[1]) < 58 && places.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 14)) places.push(p);
    }
    const trips = places.slice(0, 14).map((from, i) => [from, places[(i * 7 + 5) % 25]] as const);
    return parts(R, [
      [0.62, () => ({ at: point(...ashore(), 1 + bell(R) * 0.006), light: 1, tint: SEA })],
      [0.14, () => ({ at: point(...anywhere(), 0.99), light: 0.22, tint: DEEP })],
      [0.1, () => {
        const p = pick(R, places), up = R();
        return up < 0.45
          ? { at: point(...p, 1 + up * 0.3), light: 1.3, tint: AMBER }
          : { at: ball(R, point(...p, 1.14), 0.028), light: 1.7, tint: AMBER };
      }],
      [0.14, () => {
        const [a, b] = pick(R, trips), t = R(), p = blend(point(...a), point(...b), t), n = Math.hypot(...p) || 1;
        const h = (1 + Math.sin(t * Math.PI) * 0.24) / n;
        return { at: jitter(R, [p[0] * h, p[1] * h, p[2] * h], 0.004), light: 0.75, tint: ICE, along: t + a[0] / 90 };
      }],
    ]);
  },

  /** An open hand, with the 21 joints the camera tracks. */
  "04"(R) {
    const joints: V[] = [
      [0.02, -1, 0], [-0.27, -0.84, 0.08], [-0.5, -0.56, 0.14], [-0.7, -0.3, 0.18], [-0.86, -0.08, 0.2],
      [-0.3, -0.08, 0.02], [-0.38, 0.34, 0.06], [-0.42, 0.6, 0.1], [-0.45, 0.82, 0.14],
      [-0.04, -0.01, 0], [-0.05, 0.46, 0.03], [-0.05, 0.76, 0.07], [-0.05, 1.02, 0.11],
      [0.2, -0.07, 0], [0.27, 0.36, 0.03], [0.31, 0.64, 0.07], [0.34, 0.88, 0.11],
      [0.42, -0.2, 0.02], [0.56, 0.1, 0.05], [0.64, 0.3, 0.09], [0.71, 0.49, 0.13],
    ];
    const bones: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12],
      [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
    ];
    const long = bones.map(([a, b]) => Math.hypot(...add(joints[b], joints[a], -1)));
    const bone = (list: number[]) => { let r = R() * list.reduce((sum, i) => sum + long[i], 0); return list.find((i) => (r -= long[i]) < 0) ?? list[0]; };
    const fingers = bones.map((_, i) => i).filter((i) => ![4, 8, 12, 16, 20].includes(i)), every = bones.map((_, i) => i);
    // The palm, as the outline between the wrist, the thumb and the knuckles.
    const palm = [[-0.2, -1.05], [0.24, -1.05], [0.42, -0.72], [0.52, -0.2], [0.24, -0.02], [-0.04, 0.05], [-0.36, -0.02], [-0.46, -0.44], [-0.36, -0.86]];
    const inPalm = (x: number, y: number) => {
      let inside = false;
      for (let i = 0, j = palm.length - 1; i < palm.length; j = i++)
        if (palm[i][1] > y !== palm[j][1] > y && x < ((palm[j][0] - palm[i][0]) * (y - palm[i][1])) / (palm[j][1] - palm[i][1]) + palm[i][0]) inside = !inside;
      return inside;
    };
    return parts(R, [
      [0.4, () => {
        const i = bone(fingers), [a, b] = bones[i], r = i < 4 ? 0.105 : 0.088, tip = b % 4 === 0 && R() < 0.2;
        const at = tip ? add(joints[b], onSphere(R), r * 0.92) : rod(R, joints[a], joints[b], r * (b % 4 === 0 ? 0.96 : 1));
        return { at, light: 0.34, tint: ICE };
      }],
      [0.22, () => {
        for (;;) {
          const x = R() * 1.1 - 0.52, y = R() * 1.12 - 1.06;
          if (inPalm(x, y)) return { at: [x, y, (R() < 0.5 ? 1 : -1) * 0.1 * Math.sqrt(1 - (x * 1.5) ** 2 * 0.6) + bell(R) * 0.01], light: 0.26, tint: ICE };
        }
      }],
      [0.2, () => { const [a, b] = bones[bone(every)], t = R(); return { at: jitter(R, blend(joints[a], joints[b], t), 0.007), light: 0.95, tint: SEA, along: 0.3 * t + (joints[a][1] + 1) * 0.35 }; }],
      [0.18, () => ({ at: ball(R, pick(R, joints), 0.045), light: 1.7, tint: AMBER })],
    ]);
  },

  /** A capsule with two halves: what holds up, and what does not. */
  "05"(R) {
    const r = 0.44, half = 0.62, gap = 0.12;
    return parts(R, [
      [0.84, () => {
        const s = R() < 0.5 ? -1 : 1, a = R() * TAU, cap = R() < 0.46;
        const skin: V = cap
          ? (() => { const p = onSphere(R); return [s * (half + gap + Math.abs(p[0]) * r), p[1] * r, p[2] * r] as V; })()
          : [s * (gap + R() * half), Math.cos(a) * r, Math.sin(a) * r];
        const rim = !cap && Math.abs(skin[0]) < gap + 0.03;
        const shine = clamp(0.35 + skin[1] / r * 0.5 + skin[2] / r * 0.35);
        return { at: skin, light: rim ? 1.5 : 0.3 + shine * 0.85, tint: s < 0 ? SEA : ROSE };
      }],
      [0.06, () => { const s = R() < 0.5 ? -1 : 1, a = R() * TAU; return { at: [s * gap, Math.cos(a) * r, Math.sin(a) * r], light: 1.5, tint: s < 0 ? SEA : ROSE }; }],
      [0.1, () => {
        // Loose grains where the halves have been pulled apart.
        const a = R() * TAU, q = Math.sqrt(R()) * r * 0.86, x = bell(R) * 0.3;
        return { at: [x, Math.cos(a) * q, Math.sin(a) * q], light: 1.1, tint: x < 0 ? SEA : ROSE };
      }],
    ]);
  },

  /** A chest X-ray, with the region the model looked at glowing warm. */
  "06"(R) {
    const width = [0.4, 0.53, 0.62, 0.68, 0.72, 0.74, 0.74, 0.72, 0.67, 0.6], reach = [1, 1, 1, 1, 1, 0.98, 0.94, 0.86, 0.74, 0.62];
    const spot: V = [0.36, -0.22, 0.12];
    const warm = (p: V, light: number, tint: V): Particle => {
      const heat = Math.exp(-((p[0] - spot[0]) ** 2 + (p[1] - spot[1]) ** 2) * 16);
      return { at: p, light: light * (1 + heat * 1.6), tint: heat > 0.03 ? blend(tint, heat > 0.6 ? AMBER : EMBER, clamp(heat * 1.7)) : tint };
    };
    return parts(R, [
      [0.5, () => {
        const i = Math.floor(R() * 10), s = R() < 0.5 ? -1 : 1, a = R() * reach[i], w = width[i];
        const at = (t: number): V => [s * (0.06 + Math.sin(t * Math.PI * 0.96) * w), 0.86 - i * 0.165 - Math.pow(t, 1.25) * 0.34, -0.42 * Math.cos(t * Math.PI)];
        return warm(rod(R, at(a), at(Math.min(1, a + 0.02)), 0.026), 0.95, ICE);
      }],
      [0.1, () => { const k = Math.floor(R() * 14), p = onSphere(R); return warm([p[0] * 0.075, 0.94 - k * 0.142 + p[1] * 0.052, -0.42 + p[2] * 0.075], 0.9, PALE); }],
      [0.035, () => { const t = R(), w = t < 0.22 ? 0.085 - t * 0.14 : 0.05 - Math.max(0, t - 0.86) * 0.28; return warm([(R() * 2 - 1) * w, 0.68 - t * 0.86, 0.42 + bell(R) * 0.012], 0.55, PALE); }],
      [0.07, () => { const s = R() < 0.5 ? -1 : 1; const at = (t: number): V => [s * (0.07 + t * 0.64), 0.79 + t * 0.15 + Math.sin(t * TAU) * 0.035, 0.36 - t * 0.3 + Math.sin(t * TAU) * 0.05], t = R(); return warm(rod(R, at(t), at(t + 0.03), 0.022 + 0.01 * Math.abs(t - 0.5)), 0.9, PALE); }],
      [0.18, () => {
        const s = R() < 0.5 ? -1 : 1, p = onSphere(R), q = Math.cbrt(R());
        return warm([s * 0.35 + p[0] * 0.25 * q, 0.06 + p[1] * 0.7 * q, p[2] * 0.26 * q], 0.55, DEEP);
      }],
      [0.1, () => warm(jitter(R, spot, 0.3), 0.55, EMBER)],
    ]);
  },

  /** An eye that follows the cursor. Particles with a place along a path belong to the eyeball. */
  "07"(R) {
    const top = (x: number) => 0.56 * Math.pow(Math.max(0, 1 - (x / 1.2) ** 2), 0.85), low = (x: number) => -0.44 * Math.pow(Math.max(0, 1 - (x / 1.2) ** 2), 0.95);
    const r = 0.72, iris = 0.5;
    const onBall = (angle: number, round: number): V => [Math.sin(angle) * Math.cos(round) * r, Math.sin(angle) * Math.sin(round) * r, Math.cos(angle) * r];
    const fibres = Array.from({ length: 90 }, () => R());
    return parts(R, [
      [0.3, () => {
        const x = (R() * 2 - 1) * 1.2, up = R() < 0.55, k = Math.floor(Math.pow(R(), 1.7) * 6), y = up ? top(x) + k * 0.052 : low(x) - k * 0.048;
        return { at: [x * (1 + k * 0.012), y + bell(R) * 0.007, 0.36 - (x * x) * 0.3 - k * 0.03], light: k ? 0.62 / (k * 0.8) : 1.5, tint: k ? DEEP : PALE };
      }],
      [0.1, () => {
        const i = Math.floor(R() * 34), x = -1.08 + (i / 33) * 2.16, t = R(), l = 0.15 + 0.1 * Math.cos(x * 1.2);
        return { at: [x + x * 0.17 * t, top(x) + l * t + 0.02 * t * t, 0.36 - x * x * 0.3 + 0.12 * t], light: 1.05 * (1 - t * 0.7), tint: ICE };
      }],
      [0.4, () => {
        // The iris: fibres that run from the pupil out to a dark ring.
        const f = Math.floor(R() * 90), t = Math.sqrt(mix(0.17, 1, R())), long = 0.45 + fibres[f] * 0.55, a = ((f + (R() - 0.5) * 0.7) / 90) * TAU;
        return { at: onBall(t * iris, a), light: t < long ? 1.35 : 0.5, tint: blend(AMBER, SEA, clamp((t - 0.42) * 3.2)), along: 1 };
      }],
      [0.07, () => ({ at: onBall(iris * (1.02 + bell(R) * 0.02), R() * TAU), light: 1.3, tint: ICE, along: 1 })],
      [0.03, () => { const a = R() * TAU, q = Math.sqrt(R()) * 0.055; return { at: [0.12 + Math.cos(a) * q, 0.14 + Math.sin(a) * q, r + 0.02], light: 2, tint: PALE, along: 1 }; }],
      [0.1, () => ({ at: onBall(iris + R() * 1, R() * TAU), light: 0.32, tint: ICE, along: 1 })],
    ]);
  },

  /** Sound, as a city of bars. The height of each one is set while it plays. */
  "08"(R) {
    const across = 30, deep = 9;
    return () => {
      const i = Math.floor(R() * across), j = Math.floor(R() * deep), y = Math.sqrt(R()), cap = R() < 0.22;
      const x = (i / (across - 1)) * 2.5 - 1.25, z = 0.7 - (j / (deep - 1)) * 1.4, w = 0.026;
      return {
        at: [x + (R() * 2 - 1) * w, cap ? 1 : y, z + (R() * 2 - 1) * w],
        light: cap ? 2.1 : 0.45 + y * 0.75,
        tint: blend(blend([0.36, 0.4, 1], SEA, clamp(i / 15)), ROSE, clamp(i / 14 - 1.05)),
      };
    };
  },

  /** A seedling in watered soil. */
  "09"(R) {
    const stem = (t: number): V => [0.1 * Math.sin(t * 2.4), -0.62 + t * 1.12, 0.05 * Math.sin(t * 3)];
    const leaves: { t: number; turn: number; long: number; wide: number; rise: number }[] = [
      { t: 1, turn: 0.25, long: 0.98, wide: 0.29, rise: 0.62 }, { t: 0.98, turn: Math.PI - 0.2, long: 0.86, wide: 0.26, rise: 0.72 },
      { t: 0.56, turn: -0.5, long: 0.46, wide: 0.14, rise: 0.34 }, { t: 0.46, turn: Math.PI + 0.5, long: 0.42, wide: 0.13, rise: 0.3 },
    ];
    const LEAF: V = [0.42, 0.94, 0.5];
    const onLeaf = (l: (typeof leaves)[number], s: number, w: number): V => {
      const base = stem(l.t), half = l.wide * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.82)), 0.9) * w, out = s * l.long;
      const c = Math.cos(l.turn), d = Math.sin(l.turn);
      return [base[0] + out * c - half * d, base[1] + l.rise * Math.sin(s * 2.05) - 0.24 * s * s + Math.abs(half) * 0.35, base[2] + out * d * 0.8 + half * c];
    };
    return parts(R, [
      [0.56, () => {
        const l = R() < 0.82 ? leaves[R() < 0.53 ? 0 : 1] : leaves[R() < 0.53 ? 2 : 3], s = R(), w = R() * 2 - 1;
        const vein = Math.abs(((s * 9 - Math.abs(w) * 1.6) % 1 + 1) % 1 - 0.5) < 0.09;
        return { at: onLeaf(l, s, w), light: Math.abs(w) > 0.94 ? 1.2 : vein ? 1.15 : 0.42, tint: blend(LEAF, SEA, clamp(s * 0.8 - 0.1)) };
      }],
      [0.06, () => { const l = pick(R, leaves); return { at: jitter(R, onLeaf(l, R(), 0), 0.006), light: 1.4, tint: [0.75, 1, 0.7] }; }],
      [0.07, () => { const t = R(); return { at: rod(R, stem(t), stem(t + 0.02), 0.03 - t * 0.012), light: 1, tint: LEAF }; }],
      [0.24, () => {
        const a = R() * TAU, q = Math.sqrt(R()), y = 0.13 * (1 - q * q);
        return { at: [Math.cos(a) * q * 0.95, -0.74 + y + bell(R) * 0.035, Math.sin(a) * q * 0.7], light: 0.35 + R() * 0.55, tint: blend(EMBER, AMBER, R()) };
      }],
      [0.07, () => {
        const k = Math.floor(R() * 14), t = R(), x = Math.sin(k * 12.9) * 0.82, z = Math.cos(k * 7.7) * 0.5;
        return { at: [x + bell(R) * 0.004, mix(1.05, -0.62, t), z], light: 0.36, tint: ICE, along: t + ((k * 0.37) % 1) };
      }],
    ]);
  },
};

export const shapeNames = Object.keys(samplers);

export function buildShape(name: string, count: number): Shape {
  const next = samplers[name](rng(11)), seats = new Float32Array(count * 4), tints = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    const p = next();
    seats.set([...p.at, p.light], i * 4);
    const along = p.along === undefined ? 0 : 1 + Math.round((((p.along % 1) + 1) % 1) * 254);
    tints.set([p.tint[0] * 255, p.tint[1] * 255, p.tint[2] * 255, along], i * 4);
  }
  return { seats, tints };
}
