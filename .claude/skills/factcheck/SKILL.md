---
name: factcheck
description: Check every statistic, price, date and claim on the SiliconProof website and films against a real, opened source. Use when the brief's focus is "facts" or before the clinic and submission.
---

# Factcheck: would every number survive an assessor's question?

1. **Collect** every number and factual claim from the site's HTML and the film captions (`public/videos/*.vtt`): stats, prices, dates, standards, company names, "live on Sepolia" claims.
2. **For each external fact** (WSTS, ERAI, NTS lab prices, SEMI T25/T26, competitor descriptions): WebFetch the source and confirm the exact figure and wording. Note the page you opened.
3. **For on-chain claims:** open 2 transaction hashes and the contract address on sepolia.etherscan.io; confirm they exist and match the labels (success vs reverted).
4. **Flag:** wrong, outdated, unsourced, or worded more strongly than the source ("proves", "compliant", "partner").

Return a table: claim | where on the site | status (OK / wrong / unsourced / overclaim) | fix + source link. Only list problems, plus a one-line count of what passed.
