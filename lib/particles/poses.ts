/** How a shape is held: which way it faces, how big it is, and the light around it. */
export interface Pose {
  /** Turn about the upright axis, written for the right side of the page; mirrored on the left. */
  yaw: number;
  pitch: number;
  /** How far it rocks to either side of that, in radians. */
  sway: number;
  scale: number;
  /** Distance from the centre of the screen, where 1 is the edge. The side comes from the page. */
  x: number;
  y: number;
  /** Colour of the smoke behind it. */
  sky: [number, number, number];
  /** What moves inside it; see the simulation shader. */
  kind?: "film" | "bars" | "water" | "ridges" | "eye";
  /** Size of a particle, in pixels on a 900 pixel tall screen. */
  size?: number;
  /** Brightness of the far side against the near side. */
  back?: number;
  gain?: number;
}

const BLUE: Pose["sky"] = [0.05, 0.3, 0.72], TEAL: Pose["sky"] = [0.04, 0.36, 0.38];
const RUST: Pose["sky"] = [0.34, 0.19, 0.1], INDIGO: Pose["sky"] = [0.16, 0.16, 0.5], PLUM: Pose["sky"] = [0.3, 0.13, 0.32];

export const poses: Record<string, Pose> = {
  brain: { yaw: 1.15, pitch: 0.26, sway: 0.4, scale: 1.06, x: 0.31, y: 0.14, sky: BLUE, back: 0.05 },
  field: { yaw: 0, pitch: 0.42, sway: 0.03, scale: 1, x: 0, y: -0.62, sky: [0.03, 0.16, 0.36], kind: "water", gain: 0.62 },
  groundwork: { yaw: -0.34, pitch: 0.1, sway: 0.1, scale: 0.66, x: 0.41, y: 0, sky: TEAL },
  pipedream: { yaw: -0.4, pitch: 0.1, sway: 0.1, scale: 0.86, x: 0.41, y: 0, sky: RUST, kind: "film", size: 3.3 },
  lensrag: { yaw: -0.3, pitch: 0.08, sway: 0.16, scale: 0.72, x: 0.42, y: 0, sky: INDIGO },
  agentforge: { yaw: -0.3, pitch: 0.16, sway: 0.14, scale: 0.72, x: 0.42, y: 0, sky: INDIGO },
  spectra: { yaw: -0.5, pitch: 0.52, sway: 0.1, scale: 0.72, x: 0.4, y: 0.02, sky: RUST, kind: "ridges" },
  kube: { yaw: -0.42, pitch: 0.24, sway: 0.12, scale: 0.74, x: 0.4, y: 0, sky: BLUE },
  aeo: { yaw: -0.75, pitch: 0.2, sway: 0.14, scale: 0.68, x: 0.42, y: 0.04, sky: TEAL },
  "01": { yaw: -0.2, pitch: 0.1, sway: 0.16, scale: 0.68, x: 0.42, y: 0, sky: RUST },
  "02": { yaw: -0.24, pitch: 0.06, sway: 0.12, scale: 0.68, x: 0.42, y: 0, sky: TEAL },
  "03": { yaw: -0.6, pitch: 0.34, sway: 0.7, scale: 0.8, x: 0.42, y: 0, sky: BLUE, back: 0.08 },
  "04": { yaw: -0.3, pitch: 0.06, sway: 0.26, scale: 0.8, x: 0.42, y: 0, sky: INDIGO },
  "05": { yaw: -0.5, pitch: 0.3, sway: 0.3, scale: 0.74, x: 0.42, y: 0, sky: PLUM },
  "06": { yaw: -0.3, pitch: 0.06, sway: 0.24, scale: 0.8, x: 0.42, y: 0, sky: [0.08, 0.2, 0.42] },
  "07": { yaw: -0.14, pitch: 0.02, sway: 0.04, scale: 0.78, x: 0.42, y: 0, sky: TEAL, kind: "eye" },
  "08": { yaw: -0.5, pitch: 0.42, sway: 0.12, scale: 0.76, x: 0.42, y: -0.02, sky: PLUM, kind: "bars" },
  "09": { yaw: -0.4, pitch: 0.16, sway: 0.3, scale: 0.78, x: 0.42, y: 0, sky: [0.08, 0.34, 0.2] },
};
