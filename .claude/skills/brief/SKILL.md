---
name: brief
description: Arthur's daily run - run every research skill, write the morning brief with the 3 best actions, and open ONE pull request that makes the top change. Use for the scheduled morning run or when Arthur asks for a brief.
---

# Brief: the daily run (every day, all skills)

1. **Date.** `date +%F`. Work out days to the next deadline in "Deadlines".
2. **Update.** `git checkout main` then `git pull`. Then load the latest memory, which lives on the `briefs` branch, not `main`:
   - If `git status --short brain/` shows changes, a past run did not save. Note what they add before the next command overwrites them, and add it back after.
   - `git fetch origin briefs` then `git restore --source=origin/briefs --worktree brain/memory.jsonl`. If the `briefs` branch does not exist yet, use the copy on `main`. If the fetch fails for any other reason, say so in the brief.
   - Read the brain: "Project facts", "Wording rules", "Already suggested", "Done". For the last run's scores, find the newest brief with `git ls-tree --name-only origin/briefs briefs/` and read it with `git show origin/briefs:briefs/<date>.md`.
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
   - Commit site files only. `brain/` will show as changed (step 2 loaded it); never add `brain/` or `briefs/` to this branch.
   - Test it: `node .claude/skills/critic/shoot.mjs` against the changed page, no new console errors, readable at 375 px.
   - Use the REST API for pull requests, never `gh pr create`, `gh pr list` or `gh pr view`. Start each command exactly as written here, so it matches the allow list.
   - Before building anything, check for an open daily PR: `gh api repos/arthursoon/Siliconproof/pulls -X GET -f state=open --jq '.[] | [.number, .head.ref, .html_url]'`. If any branch starts with `daily/`, do NOT open another PR - put action #1 in the brief instead.
   - Push the branch, then open the pull request, with before/after screenshots and what you tested in the body: `gh api repos/arthursoon/Siliconproof/pulls -f title='Daily <date>: <action>' -f head=daily/<date> -f base=main -f body='<body>' --jq .html_url`. Never merge it, through the API or any other way; Arthur reviews and merges.
6. **Write** the brief straight into a temporary worktree of the `briefs` branch, never into `briefs/` in the main working tree, so nothing is left uncommitted. Run each command on its own, with plain `git` (never `git -C`, which would slip past the deny rules):
   - Create the worktree first, from the repo root: `git worktree add .briefs-tmp briefs` (first run ever: `git worktree add -b briefs .briefs-tmp origin/main`). If `.briefs-tmp` is left over from a failed run, reuse it.
   - `cd .briefs-tmp`, check with `git branch --show-current` that you are on `briefs`, `git pull --ff-only origin briefs` (skip on the first run ever), `cd ..`.
   - Then write `.briefs-tmp/briefs/<date>.md` (phone-friendly, under 250 words):
     - `SiliconProof brief - <date> - <N> days to <deadline>`
     - **IMPORTANT** (only if urgent)
     - **Today's PR**: link + one line
     - **Next 2 actions**: problem, why it matters for the mark, and a ready-to-paste Claude Code prompt
     - **Design scores**: the 7 scores today vs last run (e.g. First impression 3 → 4)
     - **Rubric**: one line with the scores
     - **Sources**: links actually opened
7. **Remember.** Add the 3 actions to "Already suggested"; add merged daily PRs to "Done" and merged design PRs to "Design log".
8. **Save** to the `briefs` branch from the same worktree (switching branches would fail while `brain/memory.jsonl` is changed):
   - From the repo root, copy `brain/memory.jsonl` to `.briefs-tmp/brain/`, and only the screenshots the PR uses to `.briefs-tmp/briefs/shots/<date>/`. The brief is already there.
   - `cd .briefs-tmp`, `git add briefs/ brain/`, `git commit`, `git push origin briefs`, then `cd ..`.
   - Only after the push succeeds, from the repo root: `git worktree remove .briefs-tmp`, `git checkout main`, then `git restore brain/memory.jsonl`.
   - Finish with `git status --short`. It should print nothing; if this run left anything behind, say so in the reply.
9. **Reply** with the brief's first line, the PR link and the 2 next actions - that reply is the phone notification.

Never push to main, never merge, never force-push, never change repo settings.
