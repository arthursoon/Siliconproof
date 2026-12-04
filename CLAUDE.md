# SiliconProof website

Company website for SiliconProof, a fictional blockchain start-up for a Ngee Ann Polytechnic TMBI group project. Pitch date: 27 Jan 2027. Clinic: 6 Jan 2027.

## Tech rules
- Plain HTML, CSS and a little vanilla JavaScript. No frameworks, no build step, no npm.
- Hosted on GitHub Pages from the `main` branch, repo root. Use relative links (`about.html`, `assets/img/x.png`), never absolute `/` paths.
- One shared stylesheet `css/style.css` and one shared `js/main.js`. Demo network scripts: `js/chain.js` (the simulated network, the only data source), `js/journey.js` (live chip journey map, on Home and Explorer) and `js/explorer.js` (explorer UI).
- Images in `assets/img/`, videos in `assets/video/`. Keep files under 10 MB; embed long videos from YouTube (unlisted) instead.
- Mobile-friendly (works at 375 px wide). Accessible: alt text on every image, good contrast.
- No trackers, no analytics, no forms that collect personal data.
- Work on a new branch and open a pull request for each change; never push straight to `main`.

## Look
- Dark navy background (#080D18), white text, blue accent (#408CFF), cyan highlight (#38D2E6), green for "verified", red for "blocked", amber for "flagged".
- Fonts: Space Grotesk for headings and text, JetBrains Mono for code, lot numbers and hashes (Google Fonts).
- Clean and minimal, matching our opening video.

## Pages (shared header nav + footer on every page)
1. `index.html` Home: headline "Test once. Verify at every transfer.", one-line pitch, who it's for, opening video, 3 stat tiles, buttons to How it works and Pricing, compact live chip journey map.
2. `problem.html` Problem: how chips leak from authorised channels into the open market; relabelled and recycled chips; buyers re-testing the same lot (about US$800-2,000 per lot); why now (AI demand, shortages).
3. `solution.html` Solution: what SiliconProof is and is not (not a lab, not a marketplace, not hardware); table of existing solutions we connect (accredited labs, ERAI, SiliconExpert/Nexar, Cybord, SEMI T25/T26); the handover gap.
4. `how-it-works.html` How it works: the 7-step flow; permissioned blockchain, smart contracts, API; lab report stays private, only its SHA-256 hash goes on-chain; splits down to one chip; flagged lots need a lab re-test.
5. `poc.html` Proof of concept: the 10-step flow image, contract address and Etherscan link (placeholders until deployed), Etherscan screenshots.
6. `pricing.html` Pricing: Verified Seller US$499/month + US$15 per lot; Buyers 10 free checks/month, then US$30 per check or US$299/month; Labs free to join, earn 20% of check fees that use their report.
7. `team.html` Team: member cards with name, fictional role, one line each (placeholders until the group confirms).
8. `explorer.html` Explorer ("SiliconProofScan"): block explorer for a simulated demo network, with a "Demo network – simulated data" banner. Search, stats, latest blocks and transactions, and detail views via URL hash (`#lot/LOT-A7`, `#tx/0x…`, `#addr/0x…`, `#block/123`). Live chip journey map (tokens travel between companies; each tx joins the feed when its token arrives). Lot pages show a lot family tree with a quantity check and a "Try a split" preview. All data is fictional and generated in the browser by `js/chain.js`.

Footer on every page: "SiliconProof is a fictional start-up created for a Ngee Ann Polytechnic student project. Figures: WSTS 2026, ERAI, NTS. Savings shown are illustrative."

## Wording rules
- Never say SiliconProof "proves every chip is authentic". Say it shows a lot has valid accredited-lab evidence and an unbroken chain of custody.
- Partnerships with ERAI, SiliconExpert, Nexar and Cybord are planned, not confirmed.
- Cite sources for any statistic shown.
