# SiliconProof website

Company website for SiliconProof, a fictional blockchain start-up for a Ngee Ann Polytechnic TMBI group project. Pitch date: 27 Jan 2027. Clinic: 6 Jan 2027.

## Tech rules
- Plain HTML, CSS and a little vanilla JavaScript. No frameworks, no build step, no npm.
- Hosted on GitHub Pages from the `main` branch, repo root. Use relative links (`about.html`, `assets/img/x.png`), never absolute `/` paths.
- One shared stylesheet `css/styles.css` and one shared `js/app.js` (menu, term tooltips, "Verify a Lot" modal, copy buttons, scroll reveal). Other scripts: `js/rpc.js` (live Sepolia reader), `js/sepolia.js` (real records, transaction drawer, seal scanner), `js/console.js` (product console on the Platform page), `js/demos.js` (tabs, sandbox, calculator, hash tests, inventory demo), `js/chip3d.js` (3D hero, ES module), and `js/chain.js` and `js/explorer.js` for the simulated network.
- three.js is the only library. It loads from jsDelivr through the import map in `index.html`, pinned to one version. The hero must still work without it: the still `assets/img/wafer.webp` stays visible if WebGL or the CDN fails (`remotion/scripts/capture-chip.mjs` makes it from the same 3D scene).
- Records must survive without scripts. The eight transaction rows, contract, lot record and scanner result are written into the HTML, and `js/sepolia.js` renders the same markup (`js/console.js` for the lot record). If that markup or the data changes, update the HTML to match; `npm run check` in `poc/` fails if a transaction is missing from `explorer.html`.
- Each feature starts inside its own guard (`part()` in `js/sepolia.js`, `try` in `js/chip3d.js` and `js/rpc.js`), so one failure cannot stop the rest. Hide script-only controls with `.needs-js`, and never hide content for an animation.
- Pages must never wait for the live RPC. Show recorded data first, then add the live check. It is read-only: no wallet, no keys.
- **Whenever any CSS or JS file changes, change the `?v=` value on every stylesheet and script link in every page.** GitHub Pages lets browsers cache files for 10 minutes, so without this a new page can load with old CSS or JS and look broken.
- The site itself uses no npm. The contract tooling in `poc/` and the film tooling in `remotion/` do, and neither is loaded by the site.
- Tabs: only the open panel is in the page markup. Closed panels sit in `<template data-panel>`, which `js/app.js` puts in place on load.
- Respect `prefers-reduced-motion` in every animation.
- Images in `assets/img/`, films and captions in `public/videos/`. Keep files under 10 MB; embed longer videos from YouTube (unlisted) instead. The two films are made in `remotion/` (see its README); re-render them when a figure, price or transaction they show changes.
- Mobile-friendly (works at 375 px wide). Accessible: alt text on every image, good contrast.
- No trackers, no analytics, no forms that collect personal data.
- Work on a new branch and open a pull request for each change; never push straight to `main`.

## Look
- Dark: `#05070E` canvas with a 48px grid, `#0B0F1A` cards (`.card`) with an 8% white hairline, a 1px specular top edge (no pointer glow on hover). A soft emerald glow sits behind heroes only.
- Emerald (`#10B981`, text `#4ADEB0`) is the one accent, on the site and in both films: buttons, links, active states, and verified, confirmed and live status. Button text on emerald is dark (`#03150F`). No blue. Crimson (`#F43F5E`) is for blocked, rejected or quarantined, amber for flagged, pending or offline. The four blocked transactions carry an "Attacker" role chip plus the wallet that sent them.
- Fonts: Plus Jakarta Sans for headings (-0.035em), Inter for text, JetBrains Mono with tabular numbers for lot IDs, hashes, blocks and addresses (Google Fonts).
- Headings: 6 words at most. Sublines: 12 words at most. At least 100px between sections.
- No geographic maps, except the Southeast Asia globe in `journey/`.

## Interactive, not text
- Every page has one interactive centrepiece. No section has more than 2 short sentences of text.
- Technical terms (hash, smart contract, sub-lot, permissioned blockchain, API, AS6081, AS6171) are hover/tap tooltips (`<button class="term" data-term="...">`), not paragraphs. The Architecture page has none. Definitions live in `js/app.js`.
- Fictional company names only. No "demo" or "fictional" pills or banners; no footer disclaimer either (removed at Arthur's request, 29 Dec 2026). The simulated network is identified by its section heading.

## Pages (shared header nav, one "Verify a Lot" button and footer on every page, except `labels.html`)
1. `index.html` Platform: hero with lot check and 3D wafer, count-up figures and a ticker of the ten real transactions, the product console (lots, lot panel, seal check, role switch), the handover-gap chain, overview film, sandbox (split a lot, break a seal, change one letter), competitor comparison, closing call to action.
- index.html is the landing page (business content, header jumps to sections); technology.html holds the proof of concept and technical detail; explorer.html and references.html are separate; architecture, evidence, compare, pricing and company .html only redirect. `references.html` lists every outside source: add one there whenever a page cites it. The solution sections carry the line "This solution is audited by TMBI Security Auditor" (a mock auditor, asked for by the tutor).
- Splitting a lot puts both records in "Re-check needed" until an accredited lab calls approveReseal.
- `compare.html` Compare: choose an alternative, side-by-side table, cost of a repeat test. Say "Not stated" unless the company\'s own page supports a claim.
2. `architecture.html` Architecture: system design (Besu for production, Sepolia for the PoC), what goes on-chain, real report hash test, simulated inventory sync.
3. `explorer.html` Sepolia Explorer ("SiliconProof Scan"): live telemetry, the ten real transactions with an inspector drawer, the walkthrough film, the seal scanner, then the "Simulated network" section. Simulated views use the URL hash (`#lot/LOT-A7`, `#tx/0x…`, `#addr/0x…`, `#block/123`).
4. `pricing.html` Pricing: Distributors US$499/month + US$15 per lot; Buyers 10 free checks/month, then US$30 per check or US$299/month; Accredited Labs free to join, paid a flat US$10 per report, pass or fail, out of the US$15 lot fee. Production is members-only: labs and distributors are approved, buyers need only an account. Calculator (illustrative).
5. `company.html` Company: background, vision, ESG and green finance, planned integrations, team of six (placeholders until the group confirms), team collaboration and challenges overcome. List only challenges with evidence.
6. `labels.html` Two box labels with QR codes (`assets/img/qr-box-*.svg`, full `?lot=&seal=` links to the Base44 app): one A4 sheet in print, side by side on a large screen. Never link to it from the site, and never say on it which box is fake.

7. `journey/` The buyer’s story: a standalone page (own CSS and JS) with the Story, LOT-A7 and Test lots views. It reads `js/poc-data.js` and `js/rpc.js`. The test lots are scripted testnet transactions on their own contract, and their cities are assigned, not real locations.

`network.html`, `problem.html`, `solution.html`, `how-it-works.html`, `team.html` and `poc.html` only redirect, so old links keep working.

## Real and simulated data
- Real: `src/data/poc-results.json`, with an identical embedded copy in `js/poc-data.js` that `js/sepolia.js` reads first. Used by the lot check, the "Verify a Lot" modal and the Explorer. Never edit either by hand; `poc/` writes both (see `poc/README.md`).
- LOT-A7's current seal on Sepolia is SEAL-417009. SEAL-417008 was replaced by the split, so the contract now rejects it.
- Simulated: `js/chain.js`, used only by the "Simulated network" section and the inventory demo. Never mix the two in one table, and keep that heading. Lot IDs such as LOT-A7 exist in both with different details.

The footer holds page links and the QR code to the Base44 app (`assets/img/qr-app.svg`).

## Wording rules
- Never say SiliconProof "proves every chip is authentic". Say it shows a lot has valid accredited-lab evidence and an unbroken chain of custody.
- Partnerships with ERAI, SiliconExpert, Nexar and Cybord are planned, not confirmed.
- Cite sources for any statistic shown. The US$1.8tn chip-sales figure is the WSTS Autumn 2026 forecast (Dec 2026), so call it a forecast and label it "2026 forecast · WSTS Autumn 2026 (Dec 2026)".
- In the films, no text is smaller than 28 px at 1080p.

## Base44 Project
- Base44 App ID: `6b33515c37f04f4fa36d7ac8`
- Always pass this `appId` when calling Base44 MCP tools (`read_file`, `list_directory`, `edit_file`, etc.).
