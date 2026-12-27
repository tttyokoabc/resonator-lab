import { translator } from "./i18n.ts";
import {
  type Cavity,
  type Pair,
  type Leg,
  solve,
  ray,
  propagate,
  drift,
  width,
} from "./optics.ts";
export type Scene = {
  en: boolean;
  c: Cavity;
  model: ReturnType<typeof solve>;
  q: Pair;
  h: number;
  angle: number;
  count: number;
  t: number;
  zoom: number;
  split: boolean;
  show: boolean[];
  selected: number;
  trail: boolean;
};
export function geometry(
  w: number,
  h: number,
  split: boolean,
  zoom: number,
  L: number,
) {
  const pad = Math.min(70, w * 0.116),
    span = w - 2 * pad,
    H = h / (split ? 2 : 1);
  return {
    pad,
    span,
    H,
    mid: H / 2,
    unit: H * 0.31 * zoom,
    X: (x: number) => pad + (x / L) * span,
  };
}
export function draw(canvas: HTMLCanvasElement, v: Scene) {
  const tr = translator(v.en);
  const { c, model, q, angle, count, t, zoom, split, show } = v;
  const ctx = canvas.getContext("2d")!,
    w = canvas.clientWidth,
    h = canvas.clientHeight,
    r = devicePixelRatio;
  canvas.width = w * r;
  canvas.height = h * r;
  ctx.scale(r, r);
  const { H, mid, unit, X, pad, span } = geometry(w, h, split, zoom, c.L);
  const line = (
    x: number,
    y: number,
    a: number,
    b: number,
    color: string,
    size = 1,
    dash: number[] = [],
  ) => {
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const label = (
    s: string,
    x: number,
    y: number,
    color = "#8596aa",
    align: CanvasTextAlign = "center",
  ) => {
    ctx.fillStyle = color;
    ctx.font = '11px "Segoe UI",sans-serif';
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
  };
  let clipped = false;
  for (let panel = 0; panel < (split ? 2 : 1); panel++) {
    ctx.save();
    ctx.translate(0, H * panel);
    ctx.beginPath();
    ctx.rect(0, 0, w, H);
    ctx.clip();
    const Y = (a: number) => mid - a * 1000 * unit;
    const grid = span / 20;
    for (let i = -12; i <= 12; i++)
      line(w / 2 + i * grid, 0, w / 2 + i * grid, H, "#192535", 0.65);
    for (let i = -20; i <= 20; i++)
      line(0, mid + i * grid, w, mid + i * grid, "#192535", 0.65);
    line(0, mid, w, mid, "#64798b", 1, [6, 6]);
    const base = H - 24;
    line(pad, base, w - pad, base, "#415365");
    for (let i = 0; i <= 20; i++) {
      const x = pad + i * grid;
      line(x, base, x, base + (i % 5 ? 3 : 6), "#5f7389");
      if (i % 5 === 0)
        label(String(+((c.L * i) / 20).toFixed(1)), x, base + 18);
    }
    label("mm", w - 16, base + 18);
    const half = Math.floor(t),
      frac = t - half;
    // Return strokes use their own local coordinate. At an exact reflection show the completed pass.
    const current = Math.max(0, Math.ceil(t) - 1);
    const dir = current % 2;
    const limit = t === 0 ? 0 : frac || 1;
    const portion = (leg: Leg, back: number, progress: number) =>
      Math.max(
        0,
        Math.min(
          1,
          (c.L * (back ? 1 - progress : progress) - leg.from) /
            (leg.to - leg.from),
        ),
      );
    function envelope(
      start: Pair,
      color: string,
      fill: boolean,
      dash: number[],
      pass: number,
      progress: number,
    ) {
      let z = start;
      for (let n = 0; n < pass; n++)
        for (const leg of model.legs[n % 2]) z = propagate(leg.step, z);
      for (const l of model.legs[pass % 2]) {
        const f = portion(l, pass % 2, progress);
        if (!f) break;
        const x0 = X(l.from),
          x1 = X(l.from + (l.to - l.from) * f),
          N = Math.ceil(Math.abs(x1 - x0) / 2);
        const pts: Pair[] = [];
        for (let j = 0; j <= N; j++) {
          const p = j / N,
            x = x0 + p * (x1 - x0);
          const rad =
            width(
              propagate(drift((Math.abs(l.to - l.from) * f * p) / 1000), z),
              c.nm,
            ) *
            1000 *
            unit;
          if (!Number.isFinite(rad) || rad > mid - 30) clipped = true;
          if (!Number.isFinite(rad)) return;
          pts.push([x, Math.min(rad, H * 3)]);
          if (fill) {
            const radius = Math.min(H * 2, rad * 1.6);
            if (radius < 0.01) continue;
            const g = ctx.createLinearGradient(
              0,
              mid - radius,
              0,
              mid + radius,
            );
            for (const [s, alpha] of [
              [0, "00"],
              [0.18, "20"],
              [0.32, "61"],
              [0.45, "ae"],
              [0.5, "ec"],
              [0.55, "ae"],
              [0.68, "61"],
              [0.82, "20"],
              [1, "00"],
            ] as const)
              g.addColorStop(s, color + alpha);
            const pixel = Math.round(x);
            ctx.fillStyle = g;
            ctx.fillRect(
              pixel,
              mid - radius,
              Math.abs(Math.round(x0 + ((j + 1) * (x1 - x0)) / N) - pixel) *
                (x1 > x0 ? 1 : -1),
              2 * radius,
            );
          }
        }
        for (const sign of [-1, 1]) {
          ctx.beginPath();
          pts.forEach(([x, y], j) =>
            j ? ctx.lineTo(x, mid + sign * y) : ctx.moveTo(x, mid + sign * y),
          );
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.6;
          ctx.setLineDash(dash);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        z = propagate(l.step, z);
      }
    }
    if (!split || panel === 1) {
      if (show[1] && model.mode)
        envelope(model.mode, "#ff4964", true, [], 0, 1);
      if (show[2]) {
        if (model.confocal)
          envelope(
            [-c.L / 2000, c.L / 4000],
            "#b095ff",
            false,
            [3, 3],
            current,
            t === 0 ? 1 : limit,
          );
        envelope(
          q,
          "#41e4cc",
          !show[1] || !model.mode,
          [7, 4],
          current,
          t === 0 ? 1 : limit,
        );
      }
    }
    if (!panel && show[0]) {
      for (let j = 0; j < count; j++) {
        let p: Pair = [
          (v.h + (j - (count - 1) / 2) * 0.08) / 1000,
          angle / 1000,
        ];
        for (let n = 0; n <= current; n++) {
          const last = n === current;
          for (const l of model.legs[n % 2]) {
            const f = last ? portion(l, n % 2, limit) : 1;
            if (!f) break;
            const x = X(l.from + (l.to - l.from) * f),
              y = Y(p[0] + ((p[1] * Math.abs(l.to - l.from)) / 1000) * f);
            if (last || v.trail) {
              if (!Number.isFinite(y) || y < 0 || y > H) clipped = true;
              if (Number.isFinite(y))
                line(
                  X(l.from),
                  Y(p[0]),
                  x,
                  y,
                  last ? "#ffcd72" : count > 3 ? "#ffc45630" : "#ffc45673",
                  last ? 1.55 : 1,
                );
              if (last && f < 1) {
                ctx.fillStyle = "#ffdd95";
                ctx.beginPath();
                ctx.arc(x, y, 4, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            p = ray(l.step, p);
          }
        }
      }
    }
    function optic(pos: number, id: number, value: number, title: string) {
      const lens = id > 0,
        side = id === 0 ? 1 : -1,
        x = X(pos),
        a = Math.min(122, H * 0.32),
        active = v.selected === id;
      const curve = lens
        ? 0
        : Math.sign(value) *
          side *
          Math.min(24, (12 * c.L) / Math.abs(value || 1));
      const b = lens ? (value > 0 ? 12 : -7) : 0;
      ctx.save();
      ctx.translate(x, mid);
      const grad = ctx.createLinearGradient(-14, 0, 14, 0);
      ["#397d9e", "#b5edff", "#417998", "#15364f", "#8cd8ff"].forEach(
        (col, i) => grad.addColorStop(i / 4, col),
      );
      ctx.fillStyle = grad;
      ctx.strokeStyle = active ? "#51f2e4" : "#99daff";
      ctx.lineWidth = active ? 2 : 1.2;
      ctx.beginPath();
      if (lens) {
        const edge = b > 0 ? 2 : 10;
        ctx.moveTo(-edge, -a);
        ctx.quadraticCurveTo(-edge - 2 * b, 0, -edge, a);
        ctx.lineTo(edge, a);
        ctx.quadraticCurveTo(edge + 2 * b, 0, edge, -a);
      } else {
        ctx.moveTo(curve, -a);
        ctx.quadraticCurveTo(-curve, 0, curve, a);
        ctx.lineTo(curve - 10 * side, a);
        ctx.quadraticCurveTo(-curve - 10 * side, 0, curve - 10 * side, -a);
      }
      ctx.closePath();
      ctx.globalAlpha = lens ? 0.48 : 0.93;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.stroke();
      ctx.restore();
      label(
        title,
        x,
        Math.max(15, mid - a - 14),
        active ? "#55e6d9" : "#bdcfdf",
      );
      if (H > 315)
        label(
          (lens ? "f " : "R ") + (value ? Number(value.toFixed(1)) : "∞"),
          x,
          mid + a + 18,
        );
    }
    optic(0, 0, c.left, "M₁");
    optic(c.L, -1, c.right, "M₂");
    c.lenses.forEach((l) => optic(l.x, l.id, l.f, "L" + l.id));
    if (show[0] && !panel) {
      const y = Y(v.h / 1000),
        x = pad + span * 0.16,
        ay = Y((v.h + angle * c.L * 0.00016) / 1000);
      line(pad, y, x, ay, "#ffd27a", 2);
      for (const [u, z] of [
        [pad, y],
        [x, ay],
      ]) {
        ctx.beginPath();
        ctx.arc(u, z, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ffcf70";
        ctx.fill();
        ctx.strokeStyle = "#583609";
        ctx.stroke();
      }
    }
    if (split) {
      label(panel ? tr("高斯光束") : tr("几何光线"), 10, 16, "#a4b9cc", "left");
      line(0, 0, w, 0, "#39495b");
    }
    if (panel === (split ? 1 : 0))
      label(
        (dir ? tr("← 返程") : tr("去程 →")) +
          "   ·   y ±" +
          (mid / unit).toFixed(2) +
          " mm",
        w - 12,
        16,
        "#93a9bf",
        "right",
      );
    ctx.restore();
  }
  if (clipped)
    label(tr("部分光路超出视野 · 可缩小纵向比例"), w / 2, 32, "#f9b46b");
}
