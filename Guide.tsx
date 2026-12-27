import React, { useEffect, useRef, useState } from "react";
import { translator } from "./i18n.ts";
export function Dialog({
  en,
  toggle,
  close,
  title,
  children,
}: {
  en: boolean;
  toggle: () => void;
  close: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="theory"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="bar">
        <h2>{title}</h2>
        <span className="grow" />
        <button onClick={toggle}>{en ? "中文" : "English"}</button>
        <button autoFocus onClick={close}>
          {translator(en)("关闭 ×")}
        </button>
      </div>
      {children}
    </dialog>
  );
}
const topics = {
  start: [
    ["快速上手", "Quick start"],
    ["观察稳定性变化", "Explore stability"],
    [
      "在顶部选择「平平腔 · 移动透镜」。把透镜位置从 300 mm 改为 200 mm，再改为 100 mm。观察右侧状态依次变为稳定、临界、不稳定。",
      "Select “Plane mirrors · Movable lens”. Change the lens position from 300 mm to 200 mm, then to 100 mm. Watch the state change from stable to marginal to unstable.",
    ],
    ["试试模式匹配", "Try mode matching"],
    [
      "选择「平凹腔」，进入「入射条件」，点击「匹配基模」再播放。此时青色与红色包络重合。将束腰半径改为 0.2 mm，观察下方曲线开始振荡。",
      "Select “Plano-concave”, open Input, click Match mode and press Play. The teal and red envelopes overlap. Set the waist radius to 0.2 mm and watch the curve oscillate.",
    ],
    ["返回实验", "Return to the experiment"],
    [
      "关闭说明或按 Esc 恢复操作。顶部重置会重新载入当前预设，自定义光腔则回到默认示例。切换语言会保留参数与进度。",
      "Close this guide or press Esc to resume. Reset reloads the preset or restores the default example for a custom cavity. Switching languages keeps your settings and progress.",
    ],
  ],
  setup: [
    ["实验参数", "Setup"],
    ["调整腔长与镜面", "Length and mirrors"],
    [
      "左镜是原点。拖动右镜或输入腔长。点击 M₁ 或 M₂ 选择平面、凹面或凸面。凹镜半径为正，凸镜为负。波长只影响高斯束计算。",
      "The left mirror is the origin. Drag the right mirror or enter a length. Select M₁ or M₂ to choose a plane, concave (positive radius) or convex (negative radius) mirror. Wavelength affects the Gaussian beam only.",
    ],
    ["添加与定位透镜", "Place a lens"],
    [
      "点击「＋ 会聚」或「＋ 发散」在最大空隙中添加透镜。选中透镜后拖动或输入位置，焦距正负决定会聚或发散。用垃圾桶删除。默认保持绝对位置，勾选相对锁定后按腔长等比例移动。",
      "Use + Convex or + Concave to insert a lens in the largest gap. Drag it or enter its position. Positive focal lengths converge, negative ones diverge. The bin removes it. Lock relative positions to scale distances with cavity length.",
    ],
    ["入射条件", "Input"],
    [
      "光线数量、高度和倾角只影响金色光线。自定义光束的束腰位置按入射侧自由空间延伸计算，负值表示左镜之前。可在此设置 1 至 200 次往返。",
      "Ray count, height and angle affect only the gold rays. Input waist position assumes free propagation before the first element. Negative values place it before the left mirror. Set 1 to 200 round trips here.",
    ],
  ],
  path: [
    ["光路仿真", "Optical path"],
    ["识别图层", "Read the layers"],
    [
      "金色表示几何光线，红色表示腔的自洽基模，青色为自定义光束。点击图例开关各层。分屏后上方看光线，下方看光束。纵向经过放大，点击百分比恢复默认。",
      "Gold traces rays, red shows the cavity eigenmode and teal shows your beam. Click each legend item to toggle it. Split places rays above beams. The vertical scale is magnified. Click the percentage to reset it.",
    ],
    ["播放和单步", "Play and step"],
    [
      "拖动左镜上的金色点改变高度，拖动第二点改变角度。播放器每一步至下一面镜，两步为一次往返。拖动进度条跳转，倍速只改变演示速度。修改参数后按新条件重算至同一进度。",
      "Drag the first gold dot for height and the second for angle. One step reaches the next mirror. Two steps make a round trip. Scrub to seek. Speed affects playback only. Parameter changes recompute the path up to the same point.",
    ],
  ],
  chart: [
    ["光斑曲线", "Spot radius"],
    ["在同一截面比较", "Compare at one plane"],
    [
      "每次往返后在左镜反射处采样。青色曲线表示自定义光束的光斑半径，红色虚线为基模参考值。竖线标出当前完整往返次数，右侧为预测结果。点击曲线可以跳转。",
      "Samples are taken just after reflection at the left mirror. Teal tracks your beam radius. The red dashed line marks the reference radius. The cursor marks completed round trips, with predictions to its right. Click the curve to seek.",
    ],
    ["判断是否匹配", "Check the match"],
    [
      "匹配时两条曲线重合。失配时稳定腔内的光斑通常有界振荡。仅在某一时刻半径相同，还需比较波前曲率。保留轨迹开关只控制画布上的历史光线。",
      "Matched beams produce overlapping curves. A mismatch typically produces bounded oscillations in a stable cavity. Equal radii at one instant alone do not ensure equal wavefront curvature. Ray trails affect the canvas only.",
    ],
  ],
  analysis: [
    ["实时分析", "Analysis"],
    ["稳定性与基模", "Stability and modes"],
    [
      "往返矩阵半迹在 −1 与 1 之间时，存在唯一的自洽基模。普通临界或失稳时，红色包络消失，仍可追迹青色光束。多个透镜间分别计算束腰，延长线上的束腰不一定实际出现在腔内。",
      "A half-trace strictly between −1 and 1 gives a unique Gaussian mode. At ordinary marginal or unstable settings, the red envelope disappears but the teal input still propagates. Each segment has its own waist, possibly outside that segment.",
    ],
    ["共焦简并", "Confocal degeneracy"],
    [
      "选择「对称共焦 · 简并演示」，比较红色对称解、紫色第二组解和青色输入的往返前后复参数。将腔长改为 590 mm，观察简并解除。顶部「理论推导」展示完整计算。",
      "Choose “Confocal · Degeneracy”. Compare the complex beam parameters for the red symmetric solution, violet alternative and teal input before and after a round trip. Change the length to 590 mm to lift the degeneracy. Open Theory for the calculations.",
    ],
  ],
} as const;
export type Topic = keyof typeof topics;
export function Guide({ en, topic }: { en: boolean; topic: Topic }) {
  const [active, set] = useState(topic),
    lang = en ? 1 : 0;
  return (
    <section className="guide">
      <nav>
        {(Object.keys(topics) as Topic[]).map((k) => (
          <button
            key={k}
            aria-pressed={k === active}
            className={k === active ? "active" : ""}
            onClick={() => set(k)}
          >
            {topics[k][0][lang]}
          </button>
        ))}
      </nav>
      {topics[active].slice(1).map((pair, i) =>
        i % 2 ? (
          <p key={i}>{pair[lang]}</p>
        ) : (
          <h3 key={i}>
            0{1 + i / 2}　{pair[lang]}
          </h3>
        ),
      )}
    </section>
  );
}
