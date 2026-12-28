// Screenshots every page at 375 and 1440 px; reports console errors and broken links. Read-only.
import { chromium } from 'playwright';
import fs from 'fs';
const BASE = 'https://arthursoon.github.io/Siliconproof/';
const pages = ['index.html','architecture.html','explorer.html','pricing.html','company.html'];
fs.mkdirSync('briefs/shots', { recursive: true });
const browser = await chromium.launch();
const out = { errors: {}, broken: [] }; const links = new Set();
for (const w of [375, 1440]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  for (const p of pages) {
    const page = await ctx.newPage(); const errs = [];
    page.on('console', m => m.type() === 'error' && errs.push(m.text()));
    page.on('pageerror', e => errs.push(String(e)));
    const r = await page.goto(BASE + p, { waitUntil: 'networkidle' }).catch(e => null);
    if (!r || !r.ok()) out.broken.push(p);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `briefs/shots/${p.replace('.html','')}-${w}.png`, fullPage: true });
    if (errs.length) out.errors[`${p}@${w}`] = errs;
    if (w === 1440) for (const h of await page.$$eval('a[href]', as => as.map(a => a.href))) if (h.startsWith(BASE)) links.add(h.split('#')[0]);
    await page.close();
  }
  await ctx.close();
}
for (const l of links) { const r = await fetch(l).catch(() => null); if (!r || !r.ok) out.broken.push(l); }
await browser.close();
console.log(JSON.stringify(out));
