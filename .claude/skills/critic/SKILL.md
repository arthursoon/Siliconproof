---
name: critic
description: Audit the live SiliconProof website like a demanding assessor - screenshots on phone and desktop, console errors, broken links, copy, and consistency with the deployed contract and pricing. Use when the brief's focus is "audit" or Arthur asks what's wrong with the site.
---

# Critic: look at the site the way KAIA assessors will

1. **Brain.** Read "Project facts" and "Wording rules".
2. **Screenshots.** `node .claude/skills/critic/shoot.mjs` (saves `briefs/shots/<page>-<width>.png` for every page at 375 and 1440 px and prints console errors and broken links as JSON). Look at every screenshot.
3. **Check, page by page:**
   - First 3 seconds: is the point clear without scrolling? Would it stand next to chain.link / partior.com?
   - Copy: headlines 3-6 words; no jargon; no wall of text; every Wording rule obeyed.
   - Consistency: prices, the 20% lab share, contract address, function names and transaction hashes match `src/data/poc-results.json` and each other on every page.
   - Broken: console errors, dead links, cut-off text on phone, placeholders ("TODO", "in production", "to be confirmed").
4. **Rank** problems by what an assessor would notice first.

Return the top 3 problems, each with page, what's wrong, and the fix.
