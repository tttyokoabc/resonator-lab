import { build } from "esbuild";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
// Keep only WOFF2 and embed the fonts so file:// works without a server.
const mathCSS = readFileSync(
  "node_modules/katex/dist/katex.min.css",
  "utf8",
).replace(
  /src:url\((fonts\/[\w-]+\.woff2)\)[^}]+/g,
  (_, file) =>
    "src:url(data:font/woff2;base64," +
    readFileSync("node_modules/katex/dist/" + file).toString("base64") +
    ') format("woff2")',
);
if (mathCSS.includes("url(fonts/")) throw Error("Unbundled math font");
const result = await build({
  entryPoints: ["main.tsx"],
  bundle: true,
  write: false,
  minify: true,
  target: "es2022",
  legalComments: "inline",
});
const script = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
const hash = createHash("sha256").update(script).digest("base64");
const policy = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; font-src data:; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'`;
const licenses = ["LICENSE","THIRD_PARTY_NOTICES.md"].map(file=>readFileSync(file,"utf8")).join("\n");
writeFileSync(
  "index.html",
  `<!doctype html><html lang="zh-CN"><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="viewport" content="width=device-width, initial-scale=1"><title>光腔实验室 · Resonator Lab</title><style>` +
    mathCSS +
    readFileSync("style.css", "utf8") +
    '</style><div id="root"></div><script>' +
    script +
    "</script></html>\n<!--\n" + licenses + "\n-->",
);
