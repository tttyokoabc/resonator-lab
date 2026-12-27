import React from "react";
import katex from "katex";
import { solve, sections, waist, type Pair, type Cavity } from "./optics.ts";
import { translator, type Label } from "./i18n.ts";
const tex = String.raw;
function f(x: number) {
  if (!Number.isFinite(x)) return tex`\mathrm{N/A}`;
  const [m, e] = Number(x.toPrecision(6)).toString().split("e");
  return e ? tex`${m}\times10^{${Number(e)}}` : m;
}
function MathText({ src, block = false }: { src: string; block?: boolean }) {
  return (
    <span
      className={block ? "equation" : "inlineMath"}
      dangerouslySetInnerHTML={{
        __html: katex.renderToString(src, {
          displayMode: block,
          trust: false,
          throwOnError: false,
        }),
      }}
    />
  );
}
const eq = (...rows: string[]) => (
  <div className="formula">
    {rows.map((src, i) => (
      <MathText key={i} src={src} block />
    ))}
  </div>
);
export default function Theory({
  en,
  c,
  q,
}: {
  en: boolean;
  c: Cavity;
  q: Pair;
}) {
  const { M, s, state, legs, mode, confocal } = solve(c);
  const [a, b, k, d] = M;
  const tr = translator(en);
  const txt = (zh: string, eng: string) => (en ? eng : zh);
  const p = (zh: string, eng: string) => (
    <p>
      {txt(zh, eng)
        .split("$")
        .map((src, i) => (i % 2 ? <MathText key={i} src={src} /> : src))}
    </p>
  );
  return (
    <section>
      <h3>
        01　{txt("从几何光线到往返矩阵", "From rays to a round-trip matrix")}
      </h3>
      {p(
        "假设光在空气中沿共同光轴近轴传播，忽略损耗、有限口径、像差和色散。以左镜刚反射后的截面为起点。反射后沿新的传播方向展开光轴，高度正方向始终向上。长度用米，角度用弧度。",
        "Assume lossless, coaxial, paraxial propagation in air. Ignore finite apertures, aberrations and dispersion. Start just after reflection from the left mirror. Unfold the axis along each new propagation direction, keeping height positive upward. Use metres and radians.",
      )}
      {p(
        tex`用列向量 $(h,\theta)^\mathsf{T}$ 描述光线。传播距离 $\ell$ 后，$h'=h+\ell\tan\theta\approx h+\ell\theta$，倾角不变。薄透镜使平行光在焦距 $f$ 处交轴，角度改变 $-h/f$。球面镜法线倾角约为 $-h/R$，反射使角度改变 $-2h/R$。`,
        tex`Represent a ray by $(h,\theta)^\mathsf{T}$. After travelling $\ell$, its height is $h'=h+\ell\tan\theta\approx h+\ell\theta$ and its angle is unchanged. A thin lens focuses parallel rays at $f$, changing the angle by $-h/f$. A spherical mirror tilts the normal by $-h/R$ and changes the angle by $-2h/R$.`,
      )}
      {eq(
        tex`P(\ell)=\begin{pmatrix}1&\ell\\0&1\end{pmatrix}\qquad K(p)=\begin{pmatrix}1&0\\-p&1\end{pmatrix}`,
        tex`p_{\rm lens}=\frac1f\qquad p_{\rm mirror}=\frac2R`,
        tex`M=K_nP_n\cdots K_2P_2K_1P_1`,
      )}
      {p(
        "凹镜和会聚透镜取正值。每段先传播再折射或反射，新矩阵从左侧相乘。每个元件的行列式为 1，整体也为 1。下列各段按光线经过的先后顺序排列。",
        "Concave mirrors and converging lenses have positive power. Propagation precedes each refraction or reflection, so each new matrix multiplies from the left. Every factor has unit determinant, as does the product. The steps below follow the ray in travel order.",
      )}
      <div className="formula live">
        {legs.map((row, i) => (
          <div className="sequence" key={i}>
            <small>{i ? txt("返程", "Return") : txt("去程", "Forward")}</small>
            {row.map((l, j) => (
              <MathText
                key={j}
                src={tex`${j ? "\\to " : ""}K(${f(-l.step[2])})P(${f(Math.abs(l.to - l.from) / 1000)})`}
              />
            ))}
          </div>
        ))}
        <MathText
          block
          src={tex`M\approx\begin{pmatrix}${f(a)}&${f(b)}\\${f(k)}&${f(d)}\end{pmatrix}`}
        />
        <MathText block src={tex`\det M=AD-BC\approx ${f(a * d - b * k)}`} />
      </div>
      <h3>02　{txt("由特征值判断稳定性", "Stability from eigenvalues")}</h3>
      {p(
        tex`第 $n$ 次往返后的光线由 $M^n$ 作用于初始向量得到。展开 $\det(M-\mu I)=0$ 并代入 $AD-BC=1$。`,
        tex`After $n$ round trips the ray is given by $M^n$ acting on its initial vector. Expand $\det(M-\mu I)=0$ using $AD-BC=1$.`,
      )}
      {eq(
        tex`\mu^2-(A+D)\mu+1=0`,
        tex`s=\frac{A+D}{2},\qquad \mu_\pm=s\pm\sqrt{s^2-1}`,
        tex`s\approx\frac{${f(a)}+(${f(d)})}{2}\approx ${f(s)}`,
      )}
      <h4>
        {txt("当前状态", "Current state")} · {tr(state as Label)}
      </h4>
      {p(
        tex`当 $|s|<1$ 时，两根为 $e^{\pm i\varphi}$，模长为 1，光线保持有界。当 $|s|>1$ 时，两实根互为倒数，一般扰动会沿放大方向增长。`,
        tex`For $|s|<1$, the two distinct roots $e^{\pm i\varphi}$ have unit modulus, so rays remain bounded. For $|s|>1$, the real roots are reciprocals and generic perturbations grow along the expanding direction.`,
      )}
      {p(
        tex`当 $|s|=1$ 时有重根。若 $M\ne\pm I$，写成 $M=\pm(I+N)$，其中 $N^2=0$，故 $M^n=(\pm1)^n(I+nN)$，一般光线线性偏离。若 $M=\pm I$，所有光线有界。`,
        tex`At $|s|=1$ the root is repeated. If $M\ne\pm I$, write $M=\pm(I+N)$ with $N^2=0$. Then $M^n=(\pm1)^n(I+nN)$ gives linear drift for generic rays. For $M=\pm I$ all rays stay bounded.`,
      )}
      {p(
        "无透镜时，展开两镜矩阵即可得到下面的稳定条件。插入透镜后需使用完整往返矩阵。",
        "For two mirrors without lenses, expanding the matrix gives the following strict stability condition. With lenses, use the full round-trip matrix.",
      )}
      {eq(
        tex`M=K(2/R_1)P(L)K(2/R_2)P(L)`,
        tex`g_j=1-\frac{L}{R_j},\qquad s=2g_1g_2-1,\qquad 0<g_1g_2<1`,
      )}
      <h3>
        03　{txt("高斯束与 ABCD 定律", "Gaussian beams and the ABCD law")}
      </h3>
      {p(
        tex`设波数 $k=2\pi/\lambda$。比较下式指数的实部与虚部，可知 $w$ 为强度降至轴上 $1/e^2$ 的半径，$R$ 为波前曲率半径。`,
        tex`Let $k=2\pi/\lambda$. Comparing real and imaginary parts gives the radius $w$ at which intensity falls to $1/e^2$ of its axial value and the wavefront radius of curvature $R$.`,
      )}
      {eq(
        tex`E\propto\exp\left(-\frac{ikr^2}{2q}\right)=\exp\left(-\frac{r^2}{w^2}\right)\exp\left(-\frac{ikr^2}{2R}\right)`,
        tex`\frac1q=\frac1R-i\frac{\lambda}{\pi w^2}`,
      )}
      {p(
        tex`将 $E=u(z)\exp[-ikr^2/(2q(z))]$ 代入近轴波动方程并除以 $E$。令 $r^2$ 的系数为零，得到自由传播定律。`,
        tex`Substitute $E=u(z)\exp[-ikr^2/(2q(z))]$ in the paraxial wave equation and divide by $E$. Setting the coefficient of $r^2$ to zero gives the free propagation law.`,
      )}
      {eq(
        tex`\nabla_\perp^2 E-2ik\frac{\partial E}{\partial z}=0`,
        tex`-\frac{2ik}{q}-2ik\frac{u'}u+\frac{k^2r^2}{q^2}\left(\frac{dq}{dz}-1\right)=0`,
        tex`\frac{dq}{dz}=1\quad\Rightarrow\quad q_2=q_1+\ell`,
      )}
      {p(
        tex`薄透镜增加相位因子 $\exp(ikpr^2/2)$，合并指数得到下式。展开的球面镜取 $p=2/R$。`,
        tex`A thin lens adds the phase factor $\exp(ikpr^2/2)$. Combining exponents gives the following transformation. For an unfolded mirror use $p=2/R$.`,
      )}
      {eq(
        tex`\frac1{q_2}=\frac1{q_1}-p\quad\Rightarrow\quad q_2=\frac{q_1}{1-pq_1}`,
      )}
      {p(
        tex`两种变换都等于矩阵作用于 $(q,1)^\mathsf{T}$ 后第一分量与第二分量之比。逐次归一化不改变比值，因此级联对应矩阵相乘。`,
        tex`Both transformations take the ratio of the two components after the matrix acts on $(q,1)^\mathsf{T}$. Normalizing after each step preserves this ratio, so cascading elements corresponds to matrix multiplication.`,
      )}
      {eq(
        tex`q_2=\frac{Aq_1+B}{Cq_1+D},\qquad\operatorname{Im}q_2=\frac{\operatorname{Im}q_1}{|Cq_1+D|^2}`,
      )}
      <h3>
        04　{txt("自洽基模与简并", "Self-consistent modes and degeneracy")}
      </h3>
      {p(
        tex`在同一截面沿同一方向，要求往返后 $q'=q$。交叉相乘得到二次方程。严格稳定时取虚部为正的根。`,
        tex`At the same plane and in the same direction require $q'=q$ after a round trip. Cross multiplication gives a quadratic. In a strictly stable cavity choose the root with positive imaginary part.`,
      )}
      {eq(
        tex`Cq^2+(D-A)q-B=0`,
        tex`\Delta=(D-A)^2+4BC=4(s^2-1)`,
        tex`q=\frac{A-D}{2C}+i\frac{\sqrt{1-s^2}}{|C|}\quad (|s|<1)`,
        tex`(${f(k)})q^2+(${f(d - a)})q-(${f(b)})=0`,
      )}
      {mode ? (
        <>
          <h4>{confocal ? tr("对称参考解") : tr("自洽基模")}</h4>
          {eq(tex`q\approx(${f(mode[0])}+${f(mode[1])}i)\,\mathrm m`)}
        </>
      ) : (
        <p>
          {state === "简并"
            ? tr("往返矩阵为 ±I，自洽解不唯一。")
            : tr("无有限自洽基模，保留自定义传播。")}
        </p>
      )}
      {p(
        tex`无透镜对称共焦腔满足 $R_1=R_2=L$，此时 $M=-I$，所以 $q'=(-q)/(-1)=q$。不同输入都能往返复现。若额外要求对称且波前匹配两面镜，束腰在中心，得到下列参考解。其他解的去程与回程包络可以不同。`,
        tex`In a symmetric confocal cavity without lenses, $R_1=R_2=L$ gives $M=-I$, hence $q'=(-q)/(-1)=q$. Many inputs reproduce themselves. Symmetry and wavefront matching at both mirrors place the waist at the centre, giving the reference below. Other solutions may have different forward and return envelopes.`,
      )}
      {eq(
        tex`R(L/2)=\frac L2+\frac{z_R^2}{L/2}=L\quad\Rightarrow\quad z_R=\frac L2,\quad w_0=\sqrt{\frac{\lambda L}{2\pi}}`,
      )}
      <h3>05　{txt("从复参数读出束腰", "Extracting the beam waist")}</h3>
      {p(
        tex`束腰处波前平坦，$1/R=0$。令 $u$ 为距束腰的有向距离，对 $q=u+iz_R$ 取倒数并比较实部和虚部。`,
        tex`At the waist the wavefront is flat, so $1/R=0$. With $u$ the signed distance from the waist, invert $q=u+iz_R$ and compare real and imaginary parts.`,
      )}
      {eq(
        tex`q_0=i\frac{\pi w_0^2}{\lambda}=iz_R,\quad w_0=\sqrt{\frac{\lambda z_R}{\pi}},\quad z_0=z_{\rm start}-u`,
        tex`\frac1R=\frac{u}{u^2+z_R^2},\qquad w(u)=w_0\sqrt{1+\left(\frac{u}{z_R}\right)^2}`,
      )}
      <h4>
        {mode
          ? confocal
            ? tr("对称参考解")
            : tr("基模参数")
          : tr("自定义光束 · 初始")}{" "}
        · {c.nm} nm
      </h4>
      {p(
        tex`以下为初始去程。薄透镜只改变 $1/q$ 的实部，镜前后光斑连续，各段延长线的束腰可不同。`,
        tex`These values describe the first forward pass. A thin lens changes only the real part of $1/q$, keeping the radius continuous. Each segment may have a different extrapolated waist.`,
      )}
      {sections(legs[0], q).map((seg, i) => (
        <div key={i}>
          <h4>
            {txt("光路段", "Segment")} {i + 1}
          </h4>
          {eq(
            tex`q\approx(${f(seg.q[0])}+${f(seg.q[1])}i)\,\mathrm m`,
            tex`z_0\approx[${f(seg.from)}-(${f(seg.q[0] * 1000)})]\,\mathrm{mm}\approx ${f(seg.x)}\,\mathrm{mm}`,
            tex`z_R\approx ${f(seg.q[1] * 1000)}\,\mathrm{mm}`,
            tex`w_0\approx\sqrt{\frac{${f(c.nm)}\times10^{-9}\times ${f(seg.q[1])}}{\pi}}\,\mathrm m\approx ${f(waist(seg.q, c.nm) * 1000)}\,\mathrm{mm}`,
          )}
        </div>
      ))}
      {p(
        tex`曲线在左镜反射后每往返采样一次。迭代 $q_{n+1}=(Aq_n+B)/(Cq_n+D)$，代入 $w(u)$ 得到光斑半径。匹配时曲线为水平线。稳定无损腔内的失配光束通常有界振荡，不会自动收敛。`,
        tex`Sample after reflection at the left mirror each round trip. Iterate $q_{n+1}=(Aq_n+B)/(Cq_n+D)$ and use $w(u)$ to obtain the spot radius. Matching gives a flat line. In a lossless stable cavity a mismatched input typically oscillates without converging.`,
      )}
    </section>
  );
}
