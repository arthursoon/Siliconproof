// Records the site's own 3D wafer (js/chip3d.js) as transparent frames for the films,
// and one large still for the Platform hero (assets/img/wafer.webp).
import { chromium } from "playwright";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
const SITE = new URL("../../", import.meta.url).pathname, OUT = new URL("../public/chip/", import.meta.url).pathname, FRAMES = 200;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json" };
mkdirSync(OUT, { recursive: true });
const server = createServer((q, r) => {
  try { const f = normalize(decodeURIComponent(q.url.split("?")[0])); if (f.includes("..") || /\/\./.test(f)) throw 0; const b = readFileSync(join(SITE, f)); r.writeHead(200, { "content-type": TYPES[extname(f)] ?? "application/octet-stream" }); r.end(b); }
  catch { r.writeHead(404); r.end(); }
}).listen(0, "127.0.0.1"); await new Promise((ok) => server.once("listening", ok));
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu"] }), page = await browser.newPage({ viewport: { width: 1440, height: 1200 } });
await page.addInitScript(() => { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return get.call(this, t, /webgl/.test(t) ? { ...o, preserveDrawingBuffer: true } : o); }; });
await page.clock.install();
await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
await page.addStyleTag({ content: "[data-stage]{position:fixed!important;inset:0 auto auto 0!important;width:1200px!important;height:1080px!important;z-index:99}" });
for (let i = 0; i < 100 && !(await page.locator("[data-gl=ready]").count()); i++) { await page.clock.runFor(50); await new Promise((r) => setTimeout(r, 50)); }
for (let i = 0; i < 150; i++) await page.clock.runFor(16);
const shot = async (q) => Buffer.from((await page.evaluate((q) => document.getElementById("sp-3d-chip").toDataURL("image/webp", q), q)).split(",")[1], "base64");
for (let i = 0; i < FRAMES; i++) {
  await page.clock.runFor(17); await page.clock.runFor(17);
  writeFileSync(join(OUT, `${String(i).padStart(3, "0")}.webp`), await shot(0.92));
}
await page.addStyleTag({ content: "[data-stage]{width:1800px!important;height:1620px!important}" });
for (let i = 0; i < 12; i++) { await page.clock.runFor(17); await new Promise((r) => setTimeout(r, 40)); }
writeFileSync(join(SITE, "assets/img/wafer.webp"), await shot(0.86));
console.log(`${FRAMES} frames in remotion/public/chip`); await browser.close(); server.close();
