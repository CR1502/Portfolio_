import { type Random } from "./random";

type Lobe = [x: number, y: number, z: number, rx: number, ry: number, rz: number];
const cerebellum: Lobe[] = [
  [0.2, -0.4, -0.56, 0.29, 0.2, 0.29],
  [-0.2, -0.4, -0.56, 0.29, 0.2, 0.29],
];
const within = (l: Lobe, x: number, y: number, z: number) =>
  ((x - l[0]) / l[3]) ** 2 + ((y - l[1]) / l[4]) ** 2 + ((z - l[2]) / l[5]) ** 2 < 1;

const bump = (dx: number, dy: number, dz: number, ax: number, ay: number, az: number, width: number, amount: number) =>
  amount * Math.exp((dx * ax + dy * ay + dz * az - 1) / width);

/** Radius of one hemisphere along a unit direction (x lateral, y up, z frontal): a long ellipsoid
 *  with a temporal lobe bulging down and forward, a raised crown, and a flat underside. */
function hemisphereRadius(dx: number, dy: number, dz: number) {
  return (
    (1 +
      bump(dx, dy, dz, 0.68, -0.68, 0.33, 0.07, 0.2) +
      bump(dx, dy, dz, 0, 0.94, -0.33, 0.18, 0.08) -
      bump(dx, dy, dz, 0, -0.98, -0.2, 0.12, 0.2)) /
    Math.hypot(dx / 0.42, dy / 0.6, dz / 0.96)
  );
}

/** A folded cortex, a cerebellum and a stem, as [x, y, z, brightness] for every point. */
export function brainPoints(random: Random) {
  // The zero set of a random wave field meanders like the sulci between gyri.
  const waves: number[] = [];
  for (let i = 0; i < 8; i++) {
    const u = random() * 2 - 1, a = random() * Math.PI * 2, r = Math.sqrt(1 - u * u), k = 15 + random() * 6;
    waves.push(r * Math.cos(a) * k, u * k, r * Math.sin(a) * k, random() * Math.PI * 2);
  }
  const fold = (x: number, y: number, z: number) => {
    let sum = 0;
    for (let i = 0; i < 32; i += 4) sum += Math.sin(waves[i] * x + waves[i + 1] * y + waves[i + 2] * z + waves[i + 3]);
    return sum / 2;
  };
  const points: number[] = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 190000; i++) {
      const u = random() * 2 - 1, a = random() * Math.PI * 2, ring = Math.sqrt(1 - u * u);
      const dx = ring * Math.cos(a), dy = u, dz = ring * Math.sin(a);
      const r = hemisphereRadius(side * dx, dy, dz);
      // Direction sampling crowds the short axes; thin it back toward an even surface density.
      if (random() > (r * r) / 0.92) continue;
      const groove = Math.abs(fold(side * 0.38 + dx * r, dy * r, dz * r));
      const gyrus = groove < 0.16 ? 0 : Math.min(1, (groove - 0.16) / 0.5);
      if (random() > 0.05 + 0.95 * gyrus) continue;
      const reach = r + 0.035 * (gyrus - 0.5);
      const x = side * 0.38 + dx * reach, y = 0.06 + dy * reach, z = dz * reach;
      if (side * x < 0.035 || within(cerebellum[0], x, y, z) || within(cerebellum[1], x, y, z)) continue;
      const inner = Math.min(1, Math.max(0, (-side * dx - 0.15) / 0.6));
      points.push(x, y, z, (0.32 + 0.68 * gyrus) * (1 - 0.7 * inner));
    }
  }
  cerebellum.forEach((l, index) => {
    for (let i = 0; i < 12000; i++) {
      const u = random() * 2 - 1, a = random() * Math.PI * 2, ring = Math.sqrt(1 - u * u);
      const x = l[0] + ring * Math.cos(a) * l[3], y = l[1] + u * l[4], z = l[2] + ring * Math.sin(a) * l[5];
      const folium = Math.abs(Math.sin(y * 62 + z * 9));
      if (within(cerebellum[1 - index], x, y, z) || random() > 0.1 + 0.9 * folium) continue;
      points.push(x, y, z, 0.3 + 0.6 * folium);
    }
  });
  for (let i = 0; i < 700; i++) {
    const t = random(), a = random() * Math.PI * 2, w = 0.085 - t * 0.02;
    points.push(Math.cos(a) * w, -0.4 - t * 0.48, -0.22 - t * 0.12 + Math.sin(a) * w, 0.5);
  }
  return points;
}
