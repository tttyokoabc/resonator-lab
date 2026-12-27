# 光腔实验室 · Resonator Lab

一款中英文交互式光学谐振腔模拟器。拖动腔镜和透镜，观察近轴光线、高斯光束和稳定判据如何一起变化。可在浏览器中离线使用。

**本项目由 GPT6.3 astra 协助开发。**

Resonator Lab is a bilingual, offline simulator for two-mirror optical cavities. Explore ray tracing, Gaussian modes, and stability with interactive optics and worked equations. Developed with assistance from GPT6.3 astra.

在 GitHub 上打开 [index.html](./index.html)，点击 **Download raw file** 保存网页，或通过 **Code → Download ZIP** 下载并解压整个项目。

## 隐私与许可证

模拟器在本地计算，不连接外部服务。浏览器仅保存语言偏好。安装开发依赖时，npm 需要访问软件包仓库。

项目采用 [MIT 许可证](./LICENSE)。React、KaTeX 等第三方组件的许可声明见 [第三方声明](./THIRD_PARTY_NOTICES.md)。

双击同目录的 **index.html**，用 Edge 或 Chrome 打开即可。只复制这个文件也能离线运行。无需安装 Node.js 或启动服务器。宽屏操作更方便，窄屏下参数面板在画布下方。

## 使用说明与语言

- 点顶部的「使用说明」查看快速上手、实验参数、光路仿真、光斑曲线与实时分析。四个面板标题旁的问号会直接打开对应章节。按 Esc、点击关闭或弹窗外侧返回。
- 点 English 或中文可切换界面、画布标注、教学说明与推导。浏览器允许本地存储时会记住语言，光学参数和播放进度在切换语言时保持不变。
- 「理论推导」使用 KaTeX 排版 LaTeX 公式，字体也已内嵌到单文件。窄屏可在长公式上左右滑动。
- In English, open Guide for two hands-on examples. Use the question marks beside Setup, Optical path, Spot radius and Live analysis for contextual help. Open Theory for the derivations with your current values.

## 快速体验

1. 打开默认双凹腔，拖动中间的透镜，观察右侧的稳定性判据与光束参数。单击元件可以编辑属性。左镜固定于原点，拖动右镜调整腔长，横坐标会自动适配。勾选相对位置锁定后，透镜保持距左镜的距离与腔长之比。
2. 打开“入射条件”，调整光线数量、初始高度和倾角。也可在画布上拖动两个金色圆点。点击“匹配基模”，青色自定义光束与红色参考包络应重合。改变初始束腰后，观察下方曲线。红色虚线表示基模在左镜处的光斑半径。
3. 播放器以一次镜面反射为一步，两步组成一次往返。可拖动进度条或点击曲线跳转。修改参数后从头按新结构重算到相同进度，曲线包括之后的预测值。切换分屏不会改变参数。零进度时预览自定义光束的去程，播放后显示正在传播的单程。
4. 选择“平平腔 · 移动透镜”，将位置从 300 mm 改为 200 mm、100 mm。判据依次为稳定、临界、不稳定。点击“理论推导”核对矩阵、实时代入和根的选择。
5. 选择“对称共焦 · 简并演示”，对照红色对称解、紫色第二组解与青色自定义输入。改变入射束腰后比较左镜反射后的 q 与一次往返后的 q′。若要离开简并条件，可把腔长改为 590 mm。

## 模型与限制

- 光路是一维同轴双镜线性腔，空气中近轴、理想薄透镜、无限口径、无损。只追踪一个横向截面。没有计算衍射损耗、有限口径截光、增益饱和或非近轴像差。画布中的镜面、发光亮度和动画速度为示意，纵向比例单独放大。包络为强度降至轴上 1/e² 的半径。
- 以左镜刚反射后的右行截面为起点。内部使用米与弧度，正曲率表示凹镜，负曲率表示凸镜，平面镜用 0 作内部标记。输入束腰位置指入射侧自由空间延伸下的束腰。各段光束参数分别列出，延长线上的束腰不一定实际出现在腔内。
- 用往返矩阵半迹 s 判断稳定性。|s| < 1 时选正虚部自洽解。|s| 与 1 相差不足 10⁻¹⁰ 时按边界处理，并单独判断 ±I。遇到普通临界或失稳时仍可追迹有限次自定义传播。失稳后数值可能快速超出视野或浮点范围，请缩小纵向比例、减少往返次数或降低光学功率。极偏轴的轨迹只能作为模型趋势参考。
- 更换预设会载入示例参数。自定义状态下点顶部重置恢复默认双凹腔。参数仅保存在当前页面内存中。

## 开发与验证

推荐 Node.js 24。首次构建需要安装锁定的依赖。浏览器测试依次尝试 Playwright Chromium、Edge、Chrome。没有可用浏览器时可执行 npx playwright install chromium。

```powershell
npm.cmd ci --no-audit --no-fund
npm.cmd test
npm.cmd run build
npm.cmd run smoke
```

- optics.ts 是纯计算模块，optics.test.ts 负责解析值和边界验证。
- canvas.ts 绘图，main.tsx 管理交互、图表与播放，Theory.tsx 提供数学推导，style.css 控制布局。
- build.mjs 将脚本与样式内联到 index.html，修改源码后重新构建。smoke.mjs 在断网浏览器上下文中验证关键操作并保存 preview 系列截图。
