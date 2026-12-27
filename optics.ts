export type Matrix = [number, number, number, number];
export type Pair = [number, number];
export type Lens = { id: number; x: number; f: number };
export type Cavity = {
  L: number;
  left: number;
  right: number;
  lenses: Lens[];
  nm: number;
};
export const I: Matrix = [1, 0, 0, 1];
export function mul([a, b, c, d]: Matrix, [e, f, g, h]: Matrix): Matrix {
  return [a * e + b * g, a * f + b * h, c * e + d * g, c * f + d * h];
}
export const drift = (d: number): Matrix => [1, d, 0, 1];
export const bend = (power: number): Matrix => [1, 0, -power, 1];
export function ray([a, b, c, d]: Matrix, [x, y]: Pair): Pair {
  return [a * x + b * y, c * x + d * y];
}
export function propagate([a, b, c, d]: Matrix, [x, y]: Pair): Pair {
  const den = (c * x + d) ** 2 + (c * y) ** 2;
  // Real optical matrices have unit determinant. Avoid cancellation in Im(q).
  return [((a * x + b) * (c * x + d) + a * c * y * y) / den, y / den];
}
export const waist = (q: Pair, nm: number) =>
  Math.sqrt((q[1] * nm * 1e-9) / Math.PI);
export const width = (q: Pair, nm: number) =>
  waist(q, nm) * Math.hypot(1, q[0] / q[1]);
export const inputQ = (radiusMM: number, zMM: number, nm: number): Pair => [
  -zMM / 1000,
  (Math.PI * (radiusMM / 1000) ** 2) / (nm * 1e-9),
];
export type Leg = { from: number; to: number; step: Matrix };
export function path(c: Cavity, back = false): Leg[] {
  let x = back ? c.L : 0;
  const sorted = [...c.lenses].sort((a, b) => a.x - b.x);
  const R = back ? c.left : c.right;
  const stops = (back ? sorted.reverse() : sorted).map((l) => ({
    x: l.x,
    p: 1000 / l.f,
  }));
  // Along the local propagation axis, reflection has power 2/R. Zero denotes a plane.
  stops.push({ x: back ? 0 : c.L, p: R ? 2000 / R : 0 });
  return stops.map(({ x: to, p }) => {
    const from = x;
    x = to;
    return { from, to, step: mul(bend(p), drift(Math.abs(to - from) / 1000)) };
  });
}
export function solve(c: Cavity) {
  const legs = [path(c), path(c, true)];
  const M = legs.flat().reduce((m, l) => mul(l.step, m), I);
  const [a, b, k, d] = M,
    s = (a + d) / 2,
    L = c.L / 1000;
  const deg =
    Math.abs(Math.abs(s) - 1) < 1e-10 &&
    Math.max(Math.abs(a - d), Math.abs(b / L), Math.abs(k * L)) < 1e-9;
  const confocal = !c.lenses.length && c.left === c.L && c.right === c.L;
  const state = deg
    ? "简并"
    : Math.abs(Math.abs(s) - 1) < 1e-10
      ? "临界"
      : Math.abs(s) < 1
        ? "稳定"
        : "不稳定";
  const mode: Pair | null =
    state === "稳定"
      ? [(a - d) / (2 * k), Math.sqrt(1 - s * s) / Math.abs(k)]
      : confocal
        ? [-L / 2, L / 2]
        : null;
  return { legs, M, s, state, mode, confocal };
}
export function history(M: Matrix, q: Pair, n: number) {
  const out = [q];
  for (let i = 0; i < n; i++) out.push(propagate(M, out[i]));
  return out;
}
export function resize(c: Cavity, L: number, relative: boolean): Cavity {
  const min = relative
    ? Math.max(20, ...c.lenses.map((l) => c.L / Math.min(l.x, c.L - l.x)))
    : Math.max(20, ...c.lenses.map((l) => l.x + 1));
  L = Math.max(min, L);
  return {
    ...c,
    L,
    lenses: c.lenses.map((l) => ({
      ...l,
      x: relative ? (l.x * L) / c.L : l.x,
    })),
  };
}
export function sections(legs: Leg[], q: Pair) {
  return legs.map((l) => {
    const start = q;
    q = propagate(l.step, q);
    return { x: l.from - start[0] * 1000, q: start, from: l.from, to: l.to };
  });
}
