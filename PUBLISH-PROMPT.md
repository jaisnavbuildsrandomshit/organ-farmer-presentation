Paste everything below the line into Claude Code on your own computer (in any folder).

---

Publish my presentation to GitHub Pages. Do every step yourself with the `gh` CLI and git. Only stop to ask me if a command fails.

Repo: `jaisnavbuildsrandomshit/organ-farmer-presentation`
Branch with the finished site: `claude/zen-mayer-dxknb6`. The site files are at the repo root: `index.html`, `world.html`, `organ-farmer.html`, `organ-farmer-world.html`, `css/`, `js/`, `assets/` and `.nojekyll`.

1. Check that `gh auth status` works. If it doesn't, run `gh auth login` and walk me through it.
2. Make the repo public. GitHub Pages is not available for private repos on a free account:
   `gh repo edit jaisnavbuildsrandomshit/organ-farmer-presentation --visibility public --accept-visibility-change-consequences`
3. Turn on Pages, deploying from that branch at the root:
   `gh api -X POST repos/jaisnavbuildsrandomshit/organ-farmer-presentation/pages -f "source[branch]=claude/zen-mayer-dxknb6" -f "source[path]=/"`
   If it says Pages already exists, update it instead:
   `gh api -X PUT repos/jaisnavbuildsrandomshit/organ-farmer-presentation/pages -f "source[branch]=claude/zen-mayer-dxknb6" -f "source[path]=/"`
4. Wait for the first build to finish. Check it with
   `gh api repos/jaisnavbuildsrandomshit/organ-farmer-presentation/pages/builds/latest --jq .status`
   about every 20 seconds until it says `built`. If it says `errored`, show me the error.
5. Check that both pages load: run `curl -sI` on each URL below and confirm it returns HTTP 200.
   - https://jaisnavbuildsrandomshit.github.io/organ-farmer-presentation/world.html (continuous world version)
   - https://jaisnavbuildsrandomshit.github.io/organ-farmer-presentation/ (classic version)
6. Give me the two links.

Don't change any files in the repo and don't push anything; the site is already finished on that branch.
