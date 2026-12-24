import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";

const asset = (path: string, mime: string) =>
  `data:${mime};base64,${readFileSync(`dist${path}`).toString("base64")}`;
const source = readFileSync("dist/index.html", "utf8");
const js = source.match(/<script [^>]*src="(\/assets\/[^"]+\.js)"><\/script>/);
const css = source.match(/<link [^>]*href="(\/assets\/[^"]+\.css)">/);
assert(js && css, "Expected a single Vite entry and stylesheet");
const script = readFileSync(`dist${js[1]}`, "utf8").replaceAll(/<\/script/gi, "<\\/script");
const styles = readFileSync(`dist${css[1]}`, "utf8").replace(/\/assets\/[\w.-]+\.woff2/g, (path) =>
  asset(path, "font/woff2"),
);
const notices = [
  "decimal.js/LICENCE.md",
  "lucide/LICENSE",
  "@fontsource-variable/inter/LICENSE",
  "vite/LICENSE.md",
]
  .map(
    (path) =>
      `${path}\n${readFileSync(`node_modules/${path}`, "utf8").split("# Licenses of bundled dependencies")[0]}`,
  )
  .join("\n\n");
const html = source
  .replace(js[0], () => `<script type="module">${script}</script>`)
  .replace(css[0], () => `<style>${styles}</style>`)
  .replaceAll("/mark.svg", asset("/mark.svg", "image/svg+xml"))
  .replace(
    "</body>",
    () => `<!-- Third-party notices\n${notices.replaceAll("-->", "-- >")}\n-->\n</body>`,
  );
assert(!html.includes("/assets/"), "Unexpected external assets");
writeFileSync("dist/Ledgerline.html", html);
