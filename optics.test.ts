import test from "node:test";
import assert from "node:assert/strict";
import {
  solve,
  propagate,
  ray,
  drift,
  width,
  waist,
  history,
  resize,
  inputQ,
} from "./optics.ts";
const c = { L: 500, left: 0, right: 1000, nm: 632.8, lenses: [] };
function near(x: number, y: number, t = 1e-9) {
  assert.ok(Math.abs(x - y) < t, x + " vs " + y);
}
test("plane concave analytic mode", () => {
  const { mode: q, M } = solve(c);
  assert.ok(q);
  near(q[0], 0);
  near(q[1], 0.5);
  near(waist(q, c.nm) * 1000, 0.317, 0.001);
  near(width(propagate(drift(0.5), q), c.nm) * 1000, 0.449, 0.001);
  near(history(M, q, 80)[80][1], q[1]);
  near(inputQ(waist(q, c.nm) * 1000, 0, c.nm)[1], 0.5);
});
test("lens sweep and boundaries", () => {
  for (const [x, s, state] of [
    [300, -0.875, "稳定"],
    [200, -1, "临界"],
    [100, -1.375, "不稳定"],
  ] as const) {
    const out = solve({
      ...c,
      L: 600,
      right: 0,
      lenses: [{ id: 1, x, f: 400 }],
    });
    near(out.s, s);
    assert.equal(out.state, state);
    assert.equal(!!out.mode, state === "稳定");
  }
  assert.equal(solve({ ...c, right: 0 }).state, "临界");
  assert.equal(solve({ ...c, right: -800 }).state, "不稳定");
});
test("confocal degeneracy", () => {
  const { M, state } = solve({ ...c, left: 500, right: 500 });
  assert.equal(state, "简并");
  for (const q of [
    [-0.25, 0.25],
    [-0.25, 0.125],
    [-0.15, 0.3],
  ] as [number, number][]) {
    const z = propagate(M, q);
    near(z[0], q[0]);
    near(z[1], q[1]);
  }
});
test("two lenses, return order and restart at round 12", () => {
  const { M, legs } = solve({
    ...c,
    lenses: [
      { id: 0, x: 320, f: -500 },
      { id: 1, x: 110, f: 650 },
    ],
  });
  assert.deepEqual(
    legs.flat().map((l) => l.to),
    [110, 320, 500, 320, 110, 0],
  );
  near(M[0] * M[3] - M[1] * M[2], 1);
  let q: [number, number] = [-0.2, 0.3],
    r: [number, number] = [0.001, 0.002];
  const series = history(M, q, 12);
  for (let i = 1; i <= 12; i++) {
    const expected = ray(M, r);
    for (const l of legs.flat()) {
      q = propagate(l.step, q);
      r = ray(l.step, r);
    }
    near(q[0], series[i][0]);
    near(q[1], series[i][1]);
    near(r[0], expected[0]);
    near(r[1], expected[1]);
  }
});
test("position locks", () => {
  const v = { ...c, L: 600, lenses: [{ id: 0, x: 300, f: 400 }] };
  near(resize(v, 400, true).lenses[0].x, 200);
  near(resize(resize(v, 400, false), 600, true).lenses[0].x, 450);
  near(resize(v, 200, false).L, 301);
});
