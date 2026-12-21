---
name: vet-dependencies
description: Check a package or GitHub repo before installing or running it (metadata, install hooks, obfuscation, scanners, audit). Use before `npm install` of anything new, before running a downloaded script, or when an AI-written page recommends a tool.
---

# Vet before install

Full rationale in `docs/security.md`.

1. **Metadata from the source, not the recommendation**: `gh api repos/<owner>/<repo> --jq '{stars: .stargazers_count, license: .license.spdx_id, pushed: .pushed_at, archived}'`, README, recent issues. Recommendation pages invent stars, licenses and commands.
2. **Inspect without running**: clone into a scratch directory (not inside the project), look at `package.json` scripts (`preinstall`, `install`, `postinstall`, `prepare`), binaries over a few MB, minified or obfuscated code, network calls in install paths.
3. **Scanners**: `guarddog npm scan <dir>` (heuristic; many false positives, read each hit) and `osv-scanner` on the lockfile. If a scanner hangs, kill it and record that the check did not run.
4. **Install pinned and without scripts**: `npm install --ignore-scripts --save-exact <pkg>@<version>`; then check the installed transitive packages for install scripts; verify `package.json` really lists the package (a partial install can print "added…" and still be broken: `node -e "require('<pkg>/package.json')"` or `ls node_modules/<pkg>`).
5. `npm audit`; decide per finding whether it is reachable. Document accepted findings.
6. Prebuilt binaries (e.g. a headless browser): check signature/checksum and where they run from; note it if they are unsigned.
7. Report findings plainly, including what could not be checked.
