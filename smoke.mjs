import { chromium } from "playwright";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
let browser;
for (const channel of [undefined, "msedge", "chrome"]) {
  try {
    browser = await chromium.launch({ channel });
    break;
  } catch (e) {
    if (channel === "chrome") throw e;
  }
}
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 840 },
    offline: true,
  });
  const errors = [];
  await p.addInitScript(() => document.addEventListener("securitypolicyviolation", (event) => {
    console.error("Blocked by CSP: " + event.violatedDirective);
  }));
  p.on("console", msg => {
    if (msg.text().startsWith("Blocked by CSP:")) errors.push(msg.text());
  });
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("request", (req) => {
    if (req.url().startsWith("http")) errors.push(req.url());
  });
  p.setDefaultTimeout(4000);
  await p.goto(pathToFileURL("index.html").href);
  await p.locator("canvas").waitFor();
  const snap = async (name) =>
    p.screenshot({ path: "preview" + name + ".png" });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const choose = (name) =>
    p.getByLabel("腔型预设").selectOption({ label: name });
  const field = async (name, value) => {
    const a = p.getByLabel(name, { exact: true });
    await a.fill(value);
    await a.blur();
  };
  const text = async (s) =>
    assert.ok((await p.locator("body").innerText()).includes(s), s);
  await snap("");
  const checkEnglish = async () => {
    const body = await p.locator("body").innerText();
    assert.doesNotMatch(body.replaceAll("中文", ""), /[一-龥]/u);
  };
  const checkMath = async () => {
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await p.locator(".katex-error").count(), 0);
    assert.ok((await p.locator(".katex-display").count()) > 18);
    assert.ok(
      await p.evaluate(() =>
        [...document.fonts].some(
          (f) => f.family.includes("KaTeX") && f.status === "loaded",
        ),
      ),
    );
    assert.ok(
      await p
        .locator("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    );
  };
  await click("理论推导");
  await checkMath();
  await snap("-math");
  await p.locator("dialog button").first().click();
  await checkEnglish();
  await checkMath();
  await click("Close ×");
  await snap("-en");
  for (const hint of await p.locator(".hint").all()) {
    await hint.click();
    await p.locator("dialog nav").waitFor();
    await checkEnglish();
    await p.keyboard.press("Escape");
  }
  await click("Guide");
  await click("Spot radius");
  await text("Compare at one plane");
  await click("Close ×");
  await click("Input");
  await checkEnglish();
  await click("Optics");
  await p.reload();
  await text("Live analysis");
  await click("中文");
  const box = await p.locator("canvas").boundingBox();
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2;
  await p.mouse.move(x, y);
  await p.mouse.down();
  await p.mouse.move(x + 55, y, { steps: 5 });
  await p.mouse.up();
  assert.ok(Number(await p.getByLabel("位置 x").inputValue()) > 320);
  await click("重置");
  const seek12 = async () => {
    const el = p.getByLabel("播放进度");
    await el.focus();
    await el.press("Home");
    for (let i = 0; i < 24; i++)
      await p.locator('[title="下一次反射"]').click();
  };
  await seek12();
  await field("焦距 f", "950");
  await text("第 12 次");
  const graph = () => p.locator("polyline").getAttribute("points");
  const first = await graph();
  await click("English");
  await text("Trip 12");
  assert.equal(await p.getByLabel("Focal length f").inputValue(), "950");
  assert.equal(first, await graph());
  await click("中文");
  await click("重置");
  await field("焦距 f", "950");
  await seek12();
  assert.equal(await graph(), first);
  await click("重置");
  await click("理论推导");
  await text("高斯束与 ABCD 定律");
  await click("关闭 ×");
  await click("分屏");
  await click("入射条件");
  await click("匹配基模");
  await field("光线数量", "4");
  await click("播放");
  await p.waitForTimeout(300);
  await click("暂停");
  await p.locator('[title="下一次反射"]').click();
  await choose("平平腔 · 移动透镜");
  await field("位置 x", "200");
  await text("临界");
  await field("位置 x", "100");
  await text("不稳定");
  await choose("对称共焦 · 简并演示");
  await text("对称参考解");
  await click("叠加");
  await snap("-deg");
  await click("＋ 会聚");
  await click("＋ 发散");
  await click("删除透镜");
  await choose("平凹腔");
  await text("0.317");
  await p.setViewportSize({ width: 390, height: 844 });
  await snap("-mobile");
  await click("English");
  await p
    .getByLabel("Cavity presets")
    .selectOption({ label: "Confocal · Degeneracy" });
  await checkEnglish();
  await click("Theory");
  await checkMath();
  await checkEnglish();
  await snap("-math-mobile");
  await click("Close ×");
  await snap("-en-mobile");
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  assert.deepEqual(errors, []);
  console.log("offline smoke passed");
} finally {
  await browser.close();
}
