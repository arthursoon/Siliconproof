# SiliconProof website

Company website for SiliconProof, a fictional blockchain start-up for a Ngee Ann Polytechnic TMBI group project. Pitch date: 27 Jan 2027. Clinic: 6 Jan 2027.

## Tech rules
- Plain HTML, CSS and a little vanilla JavaScript. No frameworks, no build step, no npm.
- Hosted on GitHub Pages from the `main` branch, repo root. Use relative links (`about.html`, `assets/img/x.png`), never absolute `/` paths.
- One shared stylesheet `css/style.css` and one shared `js/main.js` (menu, term tooltips, "Verify a Lot" modal, copy buttons). Other scripts: `js/sepolia.js` (real records), `js/demos.js` (tabs, calculator, hash test, inventory demo), and for the simulated network `js/chain.js`, `js/journey.js` and `js/explorer.js`.
- **Whenever any CSS or JS file changes, change the `?v=` value on every stylesheet and script link in every page.** GitHub Pages lets browsers cache files for 10 minutes, so without this a new page can load with old CSS or JS and look broken.
- The site itself uses no npm. The contract tooling in `poc/` does, and is never loaded by the site.
- Respect `prefers-reduced-motion` in every animation.
- Images in `assets/img/`, videos in `assets/video/`. Keep files under 10 MB; embed long videos from YouTube (unlisted) instead.
- Mobile-friendly (works at 375 px wide). Accessible: alt text on every image, good contrast.
- No trackers, no analytics, no forms that collect personal data.
- Work on a new branch and open a pull request for each change; never push straight to `main`.

## Look
- Institutional and light: white (#FFFFFF) and #F8FAFC surfaces, slate ink (#0F172A), 1px #E2E8F0 hairline borders, cobalt accent (#1D4ED8). No gradients, glows or decorative animation.
- Emerald (#059669) is only for "Verified" status. Red is for blocked or rejected, amber for flagged or pending. A successful transaction is cobalt, not green.
- Fonts: Inter for text (headings at -0.025em tracking), JetBrains Mono with tabular numbers for lot IDs, hashes, timestamps and addresses (Google Fonts).

## Interactive, not text
- Every page has one interactive centrepiece. No section has more than 2 short sentences of text.
- Technical terms (hash, smart contract, sub-lot, permissioned blockchain, API, AS6081, AS6171) are hover/tap tooltips (`<button class="term" data-term="...">`), not paragraphs. Definitions live in `js/main.js`.
- Fictional company names only. No "demo" or "fictional" pills or banners. The simulated network is identified by its section heading, and calculators say "Illustrative".

## Pages (shared header nav, one "Verify a Lot" button and footer on every page)
1. `index.html` Platform: hero with inline lot check, 16:9 overview film frame, ERAI figure and coverage table, custody and lot-split schematics, re-test cost calculator.
2. `architecture.html` Architecture: system design (Besu for production, Sepolia for the PoC), what goes on-chain, real report hash test, simulated inventory sync.
3. `explorer.html` Sepolia Explorer ("SiliconProof Scan"): the eight real transactions first, then the "Simulated network" section below. Simulated views use the URL hash (`#lot/LOT-A7`, `#tx/0x…`, `#addr/0x…`, `#block/123`).
4. `pricing.html` Pricing: Distributors US$499/month + US$15 per lot; Buyers 10 free checks/month, then US$30 per check or US$299/month; Accredited Labs free to join, earn 20% of check fees that use their report. Calculator (illustrative).
5. `company.html` Company: background, vision, planned integrations, team (placeholders until the group confirms), collaboration and accountability.

`network.html`, `problem.html`, `solution.html`, `how-it-works.html`, `team.html` and `poc.html` only redirect, so old links keep working.

## Real and simulated data
- Real: `src/data/poc-results.json`, with an identical embedded copy in `js/poc-data.js` that `js/sepolia.js` reads first. Used by the lot check, the "Verify a Lot" modal and the Explorer. Never edit either by hand; `poc/` writes both (see `poc/README.md`).
- Simulated: `js/chain.js`, used only by the "Simulated network" section and the inventory demo. Never mix the two in one table, and keep that heading. Lot IDs such as LOT-A7 exist in both with different details.

Footer on every page: "Ngee Ann Polytechnic TMBI Project · Ethereum Sepolia Testnet · Illustrative cost estimates."

## Wording rules
- Never say SiliconProof "proves every chip is authentic". Say it shows a lot has valid accredited-lab evidence and an unbroken chain of custody.
- Partnerships with ERAI, SiliconExpert, Nexar and Cybord are planned, not confirmed.
- Cite sources for any statistic shown.
