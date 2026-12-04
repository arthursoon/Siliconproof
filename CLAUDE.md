# SiliconProof website

Company website for SiliconProof, a fictional blockchain start-up for a Ngee Ann Polytechnic TMBI group project. Pitch date: 27 Jan 2027. Clinic: 6 Jan 2027.

## Tech rules
- Plain HTML, CSS and a little vanilla JavaScript. No frameworks, no build step, no npm.
- Hosted on GitHub Pages from the `main` branch, repo root. Use relative links (`about.html`, `assets/img/x.png`), never absolute `/` paths.
- One shared stylesheet `css/style.css` and one shared `js/main.js` (progress bar, fade-ins, count-ups, term tooltips, "Verify a lot" modal, alerts bell, page transitions). Other scripts: `js/chain.js` (the simulated network: the only data source, loaded on every page), `js/demos.js` (page centrepieces), `js/journey.js` (live chip journey map, on Home and Explorer) and `js/explorer.js` (explorer UI).
- Respect `prefers-reduced-motion` in every animation.
- Images in `assets/img/`, videos in `assets/video/`. Keep files under 10 MB; embed long videos from YouTube (unlisted) instead.
- Mobile-friendly (works at 375 px wide). Accessible: alt text on every image, good contrast.
- No trackers, no analytics, no forms that collect personal data.
- Work on a new branch and open a pull request for each change; never push straight to `main`.

## Look
- Dark navy background (#080D18), white text, blue accent (#408CFF), cyan highlight (#38D2E6), green for "verified", red for "blocked", amber for "flagged".
- Fonts: Space Grotesk for headings and text, JetBrains Mono for code, lot numbers and hashes (Google Fonts).
- Clean and minimal, matching our opening video.

## Interactive, not text
- Every page has one interactive centrepiece. No section has more than 2 short sentences of text.
- Technical terms (hash, smart contract, sub-lot, permissioned blockchain, API, AS6081, AS6171) are hover/tap tooltips (`<button class="term" data-term="...">`), not paragraphs. Definitions live in `js/main.js`.
- Fictional company names only. Label all simulated data "Demo – simulated data" and calculators "Illustrative".

## Pages (shared header nav, alerts bell, "Verify a lot" button + footer on every page)
1. `index.html` Home: headline "Test once. Verify at every transfer.", one-line pitch, who it's for, hero "Verify a lot" search with result card, scroll story echoing the opening video, 3 count-up stat tiles (demo network), compact live chip journey map, opening video (placeholder), buttons to How it works and Pricing.
2. `problem.html` Problem: animated chain where the AUTHORISED gate closes and chips divert to the OPEN MARKET (some turn red); "Next buyer" re-test counter (US$1,000 per click, illustrative; typical US$800-2,000 per lot); why now (AI demand, shortages).
3. `solution.html` Solution: not a lab / marketplace / hardware; clickable tool cards (Accredited labs, ERAI, Parts data, AI inspection; partnerships planned) light up the chain, the handover gap fills only for SiliconProof; Distributor / Buyer / Lab tabs; tiles linking to the sync, sharing and alerts demos.
4. `how-it-works.html` How it works: step-through simulator (LOT-A7: register, lab attests, sealed transfer, split off 1 chip, buyer checks) with ledger blocks; real-time API sync demo (mock inventory system → POST /v1/transfers, /v1/splits → ledger); hash tamper demo (Web Crypto SHA-256 vs LOT-A7's on-chain hash); API diagram image.
5. `explorer.html` Explorer ("SiliconProofScan", replaces the old `poc.html`, which now redirects to `explorer.html#sepolia`): search, count-up stats, latest blocks and transactions, live chip journey map, attack simulator, "Tested on Sepolia" (10-step PoC image, contract address and Etherscan links as TODO placeholders). Detail views via URL hash (`#lot/LOT-A7`, `#lot/LOT-A7/access`, `#lot/LOT-A7/alerts`, `#tx/0x…`, `#addr/0x…`, `#block/123`, `#sepolia`). Lot pages: "View as" sharing switcher, family tree with quantity check, "Try a split", "Lab flags" alert demo, custody timeline.
6. `pricing.html` Pricing: savings calculator (illustrative); flip cards: Verified Seller US$499/month + US$15 per lot; Buyers 10 free checks/month, then US$30 per check or US$299/month; Labs free to join, earn 20% of check fees that use their report.
7. `team.html` Team: flip cards with name, fictional role, one line each (placeholders until the group confirms).

Sample lots in `js/chain.js`: LOT-A7 (verified, 999 of 1,400 left), LOT-A7-1 (1 chip), LOT-A7-2 (400, held by Kanto Line Controls), LOT-B5 (flagged, seal mismatch), LOT-C2 (scrapped). Splits carve sub-lots off a lot; the lot keeps the rest.

Footer on every page: "SiliconProof is a fictional start-up created for a Ngee Ann Polytechnic student project. Figures: WSTS 2026, ERAI, NTS. Savings shown are illustrative."

## Wording rules
- Never say SiliconProof "proves every chip is authentic". Say it shows a lot has valid accredited-lab evidence and an unbroken chain of custody.
- Partnerships with ERAI, SiliconExpert, Nexar and Cybord are planned, not confirmed.
- Cite sources for any statistic shown.
