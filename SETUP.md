# SiliconProof agent team: setup

## Once, on your laptop
1. Install: Claude Code, Node.js 18+, Git. Check with `claude --version` and `node --version`.
2. Get your repo: `git clone https://github.com/arthursoon/Siliconproof` then `cd Siliconproof` (or `git pull` if you already have it).
3. Unzip siliconproof-agents.zip and copy EVERYTHING inside the `siliconproof-agents` folder into the repo root
   (AGENTS.md, SETUP.md, .mcp.json, brain/, briefs/, .claude/agents/, .claude/skills/, .claude/settings.json).
   Keep your existing CLAUDE.md. If .claude/settings.json already exists, ask Claude Code to merge the two.
4. Install the screenshot tool: `npm install --no-save playwright` then `npx playwright install chromium`.
5. Start Claude Code in the repo: `claude`. Approve the "memory" MCP server when asked.
6. Check it loaded: type `/agents` (you should see scout, critic, factcheck, rubric, designer) and `/skills`.
7. Test run: "Read AGENTS.md, then use the brief skill for today's SiliconProof daily run."
8. Review what it made: briefs/<date>.md and a pull request on GitHub. Merge the PR only if you like it.
9. Commit the team: `git checkout -b add-agent-team`, `git add -A`, `git commit -m "Add agent team"`, `git push -u origin add-agent-team`, then merge that PR on GitHub.

## Every morning (automatic)
10. On claude.ai/code create a scheduled task on arthursoon/Siliconproof, daily ~07:10 Singapore time, prompt:
    Read AGENTS.md, then use the brief skill for today's SiliconProof daily run.
    If Playwright is missing, run: npm install --no-save playwright && npx playwright install chromium
11. Pause any older nightly task that also opens PRs.

## Optional: watch them in the 3D office (laptop only)
12. `claude plugin marketplace add GENERAL009/Agent-Office` then `claude plugin install agent-office@agent-office`.
13. In Claude Code in the repo: `/agent-office:office` (opens http://127.0.0.1:4777, switch to Live).
14. Do NOT run /agent-office:setup (it would write a new team). Your 5 agents already exist and get desks when they work.
15. Run the daily brief on your laptop and watch them walk to their desks.

## Each day you
- Read the phone notification / briefs/<date>.md.
- Open the daily PR, check the screenshots, merge or comment.
- Paste any of the 2 extra prompts into Claude Code if you want more changes.
