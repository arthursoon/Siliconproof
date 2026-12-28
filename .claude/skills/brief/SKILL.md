---
name: brief
description: Arthur's daily run - run every research skill, write the morning brief with the 3 best actions, and open ONE pull request that makes the top change. Use for the scheduled morning run or when Arthur asks for a brief.
---

# Brief: the daily run (every day, all skills)

1. **Date.** `date +%F`. Work out days to the next deadline in "Deadlines".
2. **Update.** `git checkout main` then `git pull`. Read the brain: "Project facts", "Wording rules", "Already suggested", "Done".
3. **Delegate to the sub-agents in `.claude/agents/`.** Start critic first (the others use its screenshots), then scout, factcheck, rubric and designer in parallel. If sub-agents are not available, run the skills yourself. Either way, run all six, lean. To save usage, keep each one short:
   - **designer**: every day; produces today's design upgrade spec and the 7 design scores
   - **critic**: screenshots + errors + broken links; top 3 problems only
   - **factcheck**: only numbers that changed since yesterday's brief, plus 2 Etherscan spot-checks (all numbers on Mondays)
   - **scout**: 2 sources only (rotate: 1 benchmark site + 1 competitor or news item)
   - **rubric**: rescore only; name the lowest criterion
   - Stop a skill early once it has its findings. Never fetch more than 6 web pages in total.
4. **Pick the 3 best actions** across all findings. Priority: broken pages or wrong facts > **the designer's upgrade** > rubric gaps > new ideas. The daily PR is the designer's upgrade unless something is broken or wrong - then fix that first and make the design upgrade action #2. Skip anything in "Already suggested" unless it is still broken.
5. **Make today's change.** Implement ONLY action #1, on a new branch `daily/<date>`:
   - Follow CLAUDE.md and every Wording rule. One focused change; no rewrites of unrelated pages.
   - Test it: `node .claude/skills/critic/shoot.mjs` against the changed page, no new console errors, readable at 375 px.
   - Push the branch and open a pull request titled `Daily <date>: <action>`, with before/after screenshots and what you tested. Never merge it; Arthur reviews and merges.
   - If yesterday's daily PR is still open and unmerged, do NOT open another one - put action #1 in the brief instead.
6. **Write** `briefs/<date>.md` (phone-friendly, under 250 words):
   - `SiliconProof brief - <date> - <N> days to <deadline>`
   - **IMPORTANT** (only if urgent)
   - **Today's PR**: link + one line
   - **Next 2 actions**: problem, why it matters for the mark, and a ready-to-paste Claude Code prompt
   - **Design scores**: the 7 scores today vs last run (e.g. First impression 3 → 4)
   - **Rubric**: one line with the scores
   - **Sources**: links actually opened
7. **Remember.** Add the 3 actions to "Already suggested"; add merged daily PRs to "Done" and merged design PRs to "Design log".
8. **Save.** Commit `briefs/` and `brain/` to the `briefs` branch and push that branch.
9. **Reply** with the brief's first line, the PR link and the 2 next actions - that reply is the phone notification.

Never push to main, never merge, never force-push, never change repo settings.
