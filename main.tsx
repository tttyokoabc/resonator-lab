import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  type Cavity,
  type Pair,
  history,
  inputQ,
  resize,
  sections,
  solve,
  waist,
  width,
} from "./optics.ts";
import { draw, geometry } from "./canvas.ts";
import { translator, savedEnglish, type Label } from "./i18n.ts";
import { Dialog, Guide, type Topic } from "./Guide.tsx";
import Theory from "./Theory.tsx";
const initial: Cavity = {
  L: 600,
  left: 400,
  right: 400,
  nm: 632.8,
  lenses: [{ id: 1, x: 300, f: 800 }],
};
const presets: Record<string, Cavity> = {
  "双凹腔 · 单透镜": initial,
  平凹腔: { ...initial, L: 500, left: 0, right: 1000, lenses: [] },
  "对称共焦 · 简并演示": { ...initial, left: 600, right: 600, lenses: [] },
  "平平腔 · 移动透镜": {
    ...initial,
    left: 0,
    right: 0,
    lenses: [{ id: 1, x: 300, f: 400 }],
  },
  共心腔: { ...initial, left: 300, right: 300, lenses: [] },
  平平腔: { ...initial, left: 0, right: 0, lenses: [] },
  非稳定腔: { ...initial, left: 0, right: 400, lenses: [] },
};
const clamp = (x: number, min: number, max: number) =>
  Math.min(max, Math.max(min, x));
const fmt = (x: number, d = 3) =>
  !Number.isFinite(x)
    ? "—"
    : Math.abs(x) > 1e4
      ? x.toExponential(2)
      : x.toFixed(d);
function Num({
  name,
  v,
  set,
  min,
  max,
  u = "mm",
  step = 1,
}: {
  name: string;
  v: number;
  set: (n: number) => void;
  min: number;
  max: number;
  u?: string;
  step?: number;
}) {
  const [val, edit] = useState<string>();
  return (
    <label className="num">
      <span>{name}</span>
      <div>
        <input
          type="number"
          aria-label={name}
          step={step}
          min={min}
          max={max}
          value={val ?? +v.toFixed(5)}
          onChange={(e) => {
            const s = e.target.value;
            edit(s);
            if (s && +s >= min && +s <= max) set(+s);
          }}
          onBlur={() => edit(undefined)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <small>{u}</small>
      </div>
    </label>
  );
}
const paths: Record<string, string> = {
  play: "M7 4L20 12 7 20Z",
  pause: "M7 5V19M17 5V19",
  next: "M4 5L15 12 4 19Z M19 5V19",
  reset: "M4 10A8.5 8.5 0 1 1 6 18 M4 4V10H10",
  layer: "M2 8L12 3 22 8 12 13Z M2 13L12 18 22 13 M2 17L12 22 22 17",
  split: "M3 4H21V20H3Z M3 12H21",
  wave: "M2 12Q7 -6 12 12T22 12",
  book: "M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20",
  chart: "M3 3V21H22 M6 16L11 10 15 13 21 5",
  tune: "M3 7H8M12 7H21M3 17H13M17 17H21 M8 4H12V10H8Z M13 14H17V20H13Z",
  remove: "M5 6H19M9 3H15M7 6L8 21H16L17 6",
  back: "M19 5L8 12 19 19Z M5 5V19",
};
function Icon({ n }: { n: string }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill={n === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={n === "pause" ? 4 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[n]} />
    </svg>
  );
}
function App() {
  const [en, language] = useState(savedEnglish),
    [guide, help] = useState<Topic | null>(null);
  const tr = translator(en);
  useEffect(() => {
    const lang = en ? "en" : "zh-CN";
    document.documentElement.lang = lang;
    document.title = tr("光腔实验室");
    try {
      localStorage.setItem("resonator-language", lang);
    } catch {
      /* Storage may be disabled for local files. */
    }
  }, [en]);
  const Hint = ({ topic }: { topic: Topic }) => (
    <button
      className="hint"
      aria-label={
        tr(
          (
            {
              setup: "实验参数",
              path: "光路仿真",
              chart: "光斑半径",
              analysis: "实时分析",
              start: "使用说明",
            } as const
          )[topic],
        ) +
        " · " +
        tr("使用说明")
      }
      title={tr("使用说明")}
      onClick={() => help(topic)}
    >
      ?
    </button>
  );

  const [c, change] = useState(initial),
    [preset, setPreset] = useState(Object.keys(presets)[0]),
    [sel, select] = useState(1);
  const [rel, lock] = useState(false),
    [split, layout] = useState(false),
    [zoom, scale] = useState(1);
  const [t, seek] = useState(4),
    [max, total] = useState(24),
    [playing, play] = useState(false),
    [speed, rate] = useState(1);
  const [h, height] = useState(0.48),
    [angle, tilt] = useState(-0.85),
    [count, rays] = useState(1);
  const [radius, size] = useState(0.23),
    [z, position] = useState(220),
    [show, layers] = useState([true, true, true]),
    [trail, traces] = useState(true);
  const [theory, read] = useState(false),
    [drag, grip] = useState<string>(""),
    [tab, panel] = useState(0);
  const cv = useRef<HTMLCanvasElement>(null);
  const model = solve(c),
    { M, mode, state, s, confocal } = model,
    q = inputQ(radius, z, c.nm);
  const st = state === "稳定" ? "ok" : state === "不稳定" ? "bad" : "warn",
    i = Math.floor(t / 2);
  const lens = c.lenses.find((l) => l.id === sel);
  const data = history(M, q, max).map((a) => width(a, c.nm) * 1000);
  const ref = mode ? width(mode, c.nm) * 1000 : 0;
  const top = Math.max(0.01, ref, ...data.filter(Number.isFinite)) * 1.12;
  const base = mode ?? q;
  const parts = sections(model.legs[0], base);
  const update = (patch: Partial<Cavity>) => {
    change({ ...c, ...patch });
    setPreset("");
  };
  function load(name: string) {
    const a = presets[name] ?? initial;
    change(a);
    setPreset(name);
    select(a.lenses[0]?.id ?? 0);
    play(false);
    seek(4);
    scale(1);
    lock(false);
    panel(0);
    height(0.48);
    tilt(-0.85);
    rays(1);
    size(0.23);
    position(a === initial ? 220 : a.L * 0.36);
    layers([true, true, true]);
  }
  function editLens(id: number, patch: { x?: number; f?: number }) {
    update({
      lenses: c.lenses.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    });
  }
  function add(f: number) {
    const xs = [0, ...c.lenses.map((l) => l.x).sort((a, b) => a - b), c.L];
    let x = 0,
      g = 0;
    xs.slice(1).forEach((a, j) => {
      if (a - xs[j] > g) {
        g = a - xs[j];
        x = a - g / 2;
      }
    });
    if (g < 2) return;
    const id = Math.max(0, ...c.lenses.map((l) => l.id)) + 1;
    update({ lenses: [...c.lenses, { x, id, f }] });
    select(id);
  }
  function jump(n: number) {
    play(false);
    seek(clamp(n, 0, max * 2));
  }
  useEffect(() => {
    if (!playing || drag || guide || theory) return;
    let last = performance.now(),
      id = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      seek((x) => Math.min(max * 2, x + dt * speed));
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [playing, drag, max, speed, guide, theory]);
  useEffect(() => {
    if (t >= max * 2) play(false);
  }, [t, max]);
  useLayoutEffect(() => {
    const el = cv.current!;
    const render = () =>
      draw(el, {
        en,
        c,
        model,
        q,
        h,
        angle,
        count,
        t,
        zoom,
        split,
        show,
        selected: sel,
        trail,
      });
    render();
    const ro = new ResizeObserver(render);
    ro.observe(el);
    return () => ro.disconnect();
  }, [c, h, angle, count, t, zoom, split, sel, trail, radius, z, show, en]);
  const start = useRef({ x: 0, L: 0 });
  function pointer(e: React.PointerEvent<HTMLCanvasElement>, down = false) {
    const el = e.currentTarget,
      rect = el.getBoundingClientRect(),
      x = e.clientX - rect.left,
      y = e.clientY - rect.top;
    const { pad, span, H, mid, unit, X } = geometry(
      rect.width,
      rect.height,
      split,
      zoom,
      c.L,
    );
    const spot = (mid - y) / unit;
    if (down) {
      el.setPointerCapture(e.pointerId);
      start.current = { x, L: c.L };
      if (show[0] && Math.hypot(x - pad, y - mid + h * unit) < 11)
        return grip("h");
      if (
        show[0] &&
        Math.hypot(
          x - pad - span * 0.16,
          y - mid + (h + angle * c.L * 0.00016) * unit,
        ) < 11
      )
        return grip("angle");
      if (Math.abs((y % H) - mid) > H * 0.43) return;
      const l = c.lenses.find((a) => Math.abs(X(a.x) - x) < 16);
      if (l) {
        select(l.id);
        grip("lens");
      } else if (Math.abs(x - pad) < 25 || Math.abs(x - X(c.L)) < 25) {
        select(x < rect.width / 2 ? 0 : -1);
        if (x > rect.width / 2) grip("L");
      }
      panel(0);
      return;
    }
    if (drag === "lens")
      editLens(sel, {
        x: clamp(Math.round(((x - pad) / span) * c.L), 1, c.L - 1),
      });
    if (drag === "L")
      update(
        resize(
          c,
          clamp(
            Math.round(start.current.L * (1 + (x - start.current.x) / span)),
            20,
            5000,
          ),
          rel,
        ),
      );
    if (drag === "h") height(clamp(spot, -5, 5));
    if (drag === "angle") tilt(clamp((spot - h) / (c.L * 0.00016), -30, 30));
  }
  const mirror = sel === 0 ? "left" : "right",
    R = c[mirror];
  const values = [tr("几何光线"), tr("自洽基模"), tr("动态光束")];
  const colors = ["#ffc16b", "#ff6177", "#47decb"];
  return (
    <>
      <header>
        <div className="mark">
          <svg
            width="34"
            height="34"
            viewBox="0 0 36 36"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M7 4Q-1 18 7 32M29 4Q37 18 29 32M6 9C19 9 17 27 30 27M6 27C19 27 17 9 30 9M3 18H33" />
          </svg>
        </div>
        <strong>{tr("光腔实验室")}</strong>
        {!en && <small className="eng">RESONATOR LAB</small>}
        <span className="grow" />
        <select
          aria-label={tr("腔型预设")}
          value={preset}
          onChange={(e) => load(e.target.value)}
        >
          <option disabled value="">
            {tr("自定义光腔")}
          </option>
          {Object.keys(presets).map((n) => (
            <option key={n} value={n}>
              {tr(n as Label)}
            </option>
          ))}
        </select>
        <button onClick={() => load(preset || Object.keys(presets)[0])}>
          <Icon n="reset" />
          {tr("重置")}
        </button>
        <button onClick={() => help("start")}>{tr("使用说明")}</button>
        <button onClick={() => language(!en)}>{en ? "中文" : "English"}</button>
        <button className="primary" onClick={() => read(true)}>
          <Icon n="book" />
          {tr("理论推导")}
        </button>
      </header>
      <main>
        <aside className="controls">
          <h2>
            <Icon n="tune" />
            {tr("实验参数")}
            <Hint topic="setup" />
          </h2>
          <div className="tabs">
            {[tr("光学元件"), tr("入射条件")].map((a, j) => (
              <button
                key={a}
                className={tab === j ? "on" : ""}
                onClick={() => panel(j)}
              >
                {a}
              </button>
            ))}
          </div>
          {tab === 0 ? (
            <>
              <section>
                <h3>{tr("谐振腔")}</h3>
                <Num
                  name={tr("腔长 L")}
                  v={c.L}
                  set={(L) => update(resize(c, L, rel))}
                  min={20}
                  max={5000}
                />
                <Num
                  name={tr("波长 λ")}
                  v={c.nm}
                  set={(nm) => update({ nm })}
                  min={200}
                  max={5000}
                  u="nm"
                  step={0.1}
                />
                <label className="check">
                  <input
                    type="checkbox"
                    checked={rel}
                    onChange={() => lock(!rel)}
                  />
                  {tr("锁定透镜相对位置")}
                </label>
              </section>
              <section>
                <h3>
                  {tr("光路元件")} <small>{2 + c.lenses.length}</small>
                </h3>
                {[
                  { id: 0, x: 0, f: c.left },
                  ...[...c.lenses].sort((a, b) => a.x - b.x),
                  { id: -1, x: c.L, f: c.right },
                ].map((l) => (
                  <button
                    className={"item " + (sel === l.id ? "active" : "")}
                    key={l.id}
                    onClick={() => select(l.id)}
                  >
                    <b>
                      {l.id > 0
                        ? l.f > 0
                          ? "()"
                          : ")("
                        : !l.f
                          ? "│"
                          : (l.id === 0) === l.f > 0
                            ? "("
                            : ")"}
                    </b>
                    {l.id > 0
                      ? "L" +
                        l.id +
                        "  " +
                        (l.f > 0 ? tr("会聚透镜") : tr("发散透镜"))
                      : (l.id === 0 ? "M₁  " : "M₂  ") +
                        (l.f > 0
                          ? tr("凹面镜")
                          : l.f < 0
                            ? tr("凸面镜")
                            : tr("平面镜"))}
                    <small>{+l.x.toFixed(1)} mm</small>
                  </button>
                ))}
                <div className="row">
                  {[1, -1].map((n) => (
                    <button key={n} onClick={() => add(n * 600)}>
                      ＋ {n > 0 ? tr("会聚") : tr("发散")}
                    </button>
                  ))}
                </div>
              </section>
              <section>
                <h3>
                  {lens
                    ? "L" + sel + tr(" · 透镜属性")
                    : (sel === 0 ? "M₁" : "M₂") + tr(" · 腔镜属性")}
                  {lens && (
                    <button
                      aria-label={tr("删除透镜")}
                      onClick={() => {
                        update({
                          lenses: c.lenses.filter((a) => a.id !== sel),
                        });
                        select(0);
                      }}
                    >
                      <Icon n="remove" />
                    </button>
                  )}
                </h3>
                {lens ? (
                  <>
                    <Num
                      name={tr("位置 x")}
                      v={lens.x}
                      min={1}
                      max={c.L - 1}
                      set={(x) => editLens(sel, { x })}
                    />
                    <input
                      type="range"
                      aria-label={tr("移动透镜")}
                      min="1"
                      max={c.L - 1}
                      value={lens.x}
                      onChange={(e) => editLens(sel, { x: +e.target.value })}
                    />
                    <Num
                      name={tr("焦距 f")}
                      v={lens.f}
                      min={-10000}
                      max={10000}
                      set={(f) => {
                        if (Math.abs(f) >= 1) editLens(sel, { f });
                      }}
                    />
                    <div className="row">
                      <button onClick={() => editLens(sel, { x: c.L / 2 })}>
                        {tr("居中")}
                      </button>
                      <button onClick={() => editLens(sel, { f: -lens.f })}>
                        {tr("切换正负")}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <select
                      aria-label={tr("镜面类型")}
                      value={Math.sign(R)}
                      onChange={(e) =>
                        update({
                          [mirror]: +e.target.value * (Math.abs(R) || 1000),
                        })
                      }
                    >
                      <option value={1}>{tr("凹面镜")}</option>
                      <option value={0}>{tr("平面镜")}</option>
                      <option value={-1}>{tr("凸面镜")}</option>
                    </select>
                    {R !== 0 && (
                      <Num
                        name={tr("曲率半径 R")}
                        v={R}
                        set={(r) => update({ [mirror]: r })}
                        min={-20000}
                        max={20000}
                      />
                    )}
                    <p>
                      {tr("凹镜取正，凸镜取负。平面镜的曲率半径为无穷大。")}
                    </p>
                  </>
                )}
              </section>
            </>
          ) : (
            <>
              <section>
                <h3>{tr("几何光线")}</h3>
                <Num
                  name={tr("光线数量")}
                  min={1}
                  max={15}
                  u={tr("条")}
                  v={count}
                  set={(n) => rays(Math.round(n))}
                />
                <Num
                  name={tr("初始高度")}
                  min={-5}
                  max={5}
                  step={0.01}
                  v={h}
                  set={height}
                />
                <Num
                  name={tr("初始倾角")}
                  min={-30}
                  max={30}
                  step={0.05}
                  u="mrad"
                  v={angle}
                  set={tilt}
                />
                <p>
                  {tr(
                    "拖动左镜上的金色圆点改变高度，拖动第二个圆点调整倾角。多条光线初始间隔 0.08 mm。",
                  )}
                </p>
              </section>
              <section>
                <h3>{tr("自定义高斯光束")}</h3>
                <Num
                  name={tr("束腰半径")}
                  v={radius}
                  min={0.001}
                  max={10}
                  step={0.01}
                  set={size}
                />
                <Num
                  name={tr("束腰位置")}
                  v={z}
                  min={-50000}
                  max={50000}
                  set={position}
                />
                <p>
                  {tr("位置以左镜为原点，指入射光束在自由空间中的束腰位置。")}
                </p>
                <button
                  disabled={!mode}
                  onClick={() => {
                    if (mode) {
                      size(waist(mode, c.nm) * 1000);
                      position(-mode[0] * 1000);
                      layers([show[0], true, true]);
                    }
                  }}
                >
                  {confocal ? tr("匹配参考解") : tr("匹配基模")}
                </button>
              </section>
              <section>
                <Num
                  name={tr("往返次数")}
                  v={max}
                  min={1}
                  max={200}
                  u={tr("次")}
                  set={(n) => {
                    n = Math.round(n);
                    total(n);
                    jump(Math.min(t, n * 2));
                  }}
                />
              </section>
            </>
          )}
        </aside>
        <article>
          <div className="stage">
            <div className="bar">
              <h2>
                <Icon n="wave" />
                {tr("光路仿真")}
                <Hint topic="path" />
              </h2>
              <span className={"pill " + st}>
                ● {tr(state as Label)}
                {!en && state === tr("稳定") ? "腔" : ""}
              </span>
              <span className="grow" />
              <div className="tabs">
                {[tr("叠加"), tr("分屏")].map((a, j) => (
                  <button
                    key={a}
                    className={+split === j ? "on" : ""}
                    onClick={() => layout(!!j)}
                  >
                    <Icon n={j ? "split" : "layer"} />
                    {a}
                  </button>
                ))}
              </div>
            </div>
            <div className="screen">
              <canvas
                ref={cv}
                aria-label={tr("谐振腔光路")}
                onPointerDown={(e) => pointer(e, true)}
                onPointerMove={(e) => {
                  if (drag) pointer(e);
                }}
                onLostPointerCapture={() => grip("")}
                onPointerUp={() => grip("")}
              />
            </div>
            <div className="legend">
              {values.map((a, j) => (
                <button
                  key={a}
                  style={{ opacity: show[j] ? 1 : 0.42 }}
                  aria-pressed={show[j]}
                  onClick={() => layers(show.map((k, n) => (j === n ? !k : k)))}
                >
                  <i style={{ background: colors[j] }} />
                  {confocal && j === 1 ? tr("对称解") : a}
                </button>
              ))}
              <span className="grow" />
              <button
                aria-label={tr("缩小纵向比例")}
                onClick={() => scale(Math.max(0.01, zoom / 1.4))}
              >
                −
              </button>
              <button onClick={() => scale(1)}>
                {Math.round(zoom * 100)}%
              </button>
              <button
                aria-label={tr("放大纵向比例")}
                onClick={() => scale(Math.min(10, zoom * 1.4))}
              >
                ＋
              </button>
            </div>
            <div className="player">
              <button title={tr("重新开始")} onClick={() => jump(0)}>
                <Icon n="reset" />
              </button>
              <button
                title={tr("上一次反射")}
                onClick={() => jump(Math.ceil(t) - 1)}
              >
                <Icon n="back" />
              </button>
              <button
                className="play"
                aria-label={playing ? tr("暂停") : tr("播放")}
                onClick={() => {
                  if (t >= max * 2) seek(0);
                  play(!playing);
                }}
              >
                <Icon n={playing ? "pause" : "play"} />
              </button>
              <button
                title={tr("下一次反射")}
                onClick={() => jump(Math.floor(t) + 1)}
              >
                <Icon n="next" />
              </button>
              <input
                aria-label={tr("播放进度")}
                type="range"
                min="0"
                max={max * 2}
                step=".01"
                value={t}
                onChange={(e) => jump(+e.target.value)}
              />
              <small>
                {i} / {max} {tr("往返")}
              </small>
              <select
                aria-label={tr("播放速度")}
                value={speed}
                onChange={(e) => rate(+e.target.value)}
              >
                {[0.1, 0.5, 1, 2, 5].map((a) => (
                  <option key={a} value={a}>
                    {a}×
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="chart">
            <div className="bar">
              <h2>
                <Icon n="chart" />
                {tr("光斑半径")}
                <Hint topic="chart" />
              </h2>
              <small>{tr("左镜处 · mm")}</small>
              <span className="grow" />
              <em>
                {en ? "Trip " + i : "第 " + i + " 次"}　{fmt(data[i])} mm
              </em>
            </div>
            <svg
              viewBox="0 0 600 120"
              preserveAspectRatio="none"
              role="img"
              aria-label={tr("光斑半径随往返次数变化")}
              onClick={(e) =>
                jump(
                  2 *
                    Math.round(
                      ((((e.clientX -
                        e.currentTarget.getBoundingClientRect().left) /
                        e.currentTarget.clientWidth) *
                        600 -
                        53) /
                        525) *
                        max,
                    ),
                )
              }
            >
              {Array.from({ length: 4 }, (_, j) => (
                <g key={j}>
                  <path
                    d={"M53 " + (10 + j * 29) + " H578"}
                    stroke="#273647"
                    strokeDasharray="4 4"
                  />
                  <text x="46" y={14 + j * 29} textAnchor="end">
                    {fmt(top * (1 - j / 3), 2)}
                  </text>
                </g>
              ))}
              {Array.from({ length: Math.min(max, 6) + 1 }, (_, j) =>
                Math.round((j * max) / Math.min(max, 6)),
              ).map((n) => (
                <text
                  key={n}
                  x={53 + (525 * n) / max}
                  y="115"
                  textAnchor="middle"
                >
                  {n}
                </text>
              ))}
              {mode && (
                <path
                  d={"M53 " + (97 - (ref / top) * 87) + " H578"}
                  stroke="#ff6177"
                  strokeDasharray="6 4"
                />
              )}
              <polyline
                points={data
                  .map((v, j) =>
                    Number.isFinite(v)
                      ? 53 + (525 * j) / max + "," + (97 - (v / top) * 87)
                      : "",
                  )
                  .join(" ")}
                stroke="#4bddcd"
                fill="none"
                strokeWidth="2"
              />
              <path
                d={"M" + (53 + (525 * i) / max) + " 5v94"}
                stroke="#afc7d7"
                opacity=".6"
              />
              {Number.isFinite(data[i]) && (
                <circle
                  cx={53 + (525 * i) / max}
                  cy={97 - (data[i] / top) * 87}
                  r="4"
                  fill="#57f5df"
                />
              )}
            </svg>
            <div className="foot">
              <span>{tr("往返次数 · 点击曲线跳转")}</span>
              <label>
                <input
                  type="checkbox"
                  checked={trail}
                  onChange={() => traces(!trail)}
                />
                {tr("保留光线轨迹")}
              </label>
            </div>
          </div>
        </article>
        <aside className="analysis">
          <h2>
            <Icon n="chart" />
            {tr("实时分析")}
            <Hint topic="analysis" />
          </h2>
          <section>
            <h3>
              {tr("稳定性判据")} <em className={st}>{tr(state as Label)}</em>
            </h3>
            <div className="big">
              {fmt(s, 4)} <small> (A + D) / 2</small>
            </div>
            <div className="meter">
              <b style={{ left: clamp(50 + s * 35, 0, 100) + "%" }} />
            </div>
            <div className="ticks">
              <span>−1</span>
              <span>0</span>
              <span>+1</span>
            </div>
            <p>
              {confocal
                ? tr(
                    "共焦简并 · 红色为对称参考解，紫色为另一自洽解，青色为自定义光束。",
                  )
                : state === "简并"
                  ? tr("往返矩阵为 ±I，自洽解不唯一。")
                  : mode
                    ? tr("半迹绝对值小于 1，存在唯一的自洽基模。")
                    : tr("无有限自洽基模，保留自定义传播。")}
            </p>
          </section>
          {confocal && (
            <section>
              <h3>{tr("简并验证 · 左镜出发")}</h3>
              {([mode!, [-c.L / 2000, c.L / 4000], q] as Pair[]).map((u, j) => {
                const out = history(M, u, 1)[1];
                const showQ = (p: Pair) => fmt(p[0]) + " + " + fmt(p[1]) + "i";
                return (
                  <p key={j}>
                    <span
                      style={{ color: ["#ff697d", "#bb9cff", "#51dfce"][j] }}
                    >
                      {[tr("对称解"), tr("第二组解"), tr("自定义")][j]}
                    </span>{" "}
                    · m<br />
                    q　{showQ(u)}
                    <br />
                    q′　{showQ(out)}
                  </p>
                );
              })}
              <p>
                {tr("每束光各自复现。调整入射条件，再对照一次往返后的 q′。")}
              </p>
            </section>
          )}
          <section>
            <h3>
              {tr("往返矩阵")} <small>ABCD</small>
            </h3>
            <div className="matrix">
              {M.map((n, j) => (
                <span key={j}>{fmt(n, 4)}</span>
              ))}
            </div>
            <p>{tr("B 的单位为 m，C 的单位为 m⁻¹")}</p>
          </section>
          <section>
            <h3>
              {confocal
                ? tr("对称参考解")
                : mode
                  ? tr("基模参数")
                  : tr("自定义光束 · 初始")}
            </h3>
            {parts.map(({ x, q, from, to }, j) => (
              <div className="part" key={j}>
                {parts.length > 1 && (
                  <small>
                    {en ? "Segment " + (j + 1) : "第 " + (j + 1) + " 段"}　
                    {+from.toFixed(1)} – {+to.toFixed(1)} mm
                  </small>
                )}
                <div>
                  {tr("束腰半径 w₀")}{" "}
                  <b>
                    {fmt(waist(q, c.nm) * 1000)} <small>mm</small>
                  </b>
                </div>
                <div>
                  {tr("束腰位置 z₀")}{" "}
                  <b>
                    {fmt(x, 1)} <small>mm</small>
                  </b>
                </div>
                <div>
                  {tr("瑞利长度 zᴿ")}{" "}
                  <b>
                    {fmt(q[1] * 1000, 1)} <small>mm</small>
                  </b>
                </div>
                {(x < from - 1e-6 || x > to + 1e-6) && (
                  <small>{tr("束腰位于该段延长线上")}</small>
                )}
              </div>
            ))}
          </section>
          <section>
            <button className="wide" onClick={() => read(true)}>
              <Icon n="book" />
              {tr("查看计算与推导")}　→
            </button>
          </section>
        </aside>
      </main>
      {(guide || theory) && (
        <Dialog
          en={en}
          toggle={() => language(!en)}
          close={() => {
            help(null);
            read(false);
          }}
          title={
            guide
              ? tr("使用说明")
              : en
                ? "Theory and live calculations"
                : "理论推导与当前算例"
          }
        >
          {guide ? (
            <Guide en={en} topic={guide} />
          ) : (
            <Theory en={en} c={c} q={base} />
          )}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
