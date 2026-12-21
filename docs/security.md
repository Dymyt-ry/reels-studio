# Security notes

## Keys

- `ELEVENLABS_API_KEY` comes from the environment or a local `.env` (gitignored, loaded by `scripts/build-audio.mjs` and `scripts/audition.mjs` only when the variable is not already set). It is never printed, never copied into the repo, never part of a prompt.
- Before you publish a fork: `git grep -nIE "(sk_|xi-api-key|api[_-]?key)"` and check `git log -p` for a key that slipped into history. If one did, **revoke it** (removing the file is not enough).
- Cached TTS answers (`build/audio/cache/`) contain only audio and timings.

## Installing dependencies

The author used a local wrapper script for steps 2-3 (clone, inspect hooks, guarddog, osv-scanner, known-bad-indicator scan); the manual equivalent is below. Done before adding `three`, `@react-three/fiber`, `@remotion/three` and again for Remotion:

1. Look at the project: stars, license, last push (`gh api repos/<owner>/<repo>`), README, open issues.
2. Clone into a scratch directory, **do not run install scripts**. Inspect `package.json` for `preinstall` / `install` / `postinstall` / `prepare`; look for obfuscated code and binaries larger than a few MB.
3. Run a heuristic scanner (`guarddog npm scan`) and `osv-scanner` on the lockfile. Treat guarddog flags as hints (it has many false positives).
4. Install with **fixed versions and `--ignore-scripts`** (`npm install --ignore-scripts --save-exact pkg@x.y.z`), then check the transitive dependencies for install scripts too.
5. `npm audit` afterwards. Decide per finding whether it is reachable (a dev-only CLI processing your own files is a different risk from a runtime dependency).

What this found here:
- Remotion: no install hooks in the published packages; the repo's own hooks are monorepo dev hooks. The large binaries are the prebuilt compositor. `guarddog` hung for 8 minutes without CPU use and was killed, so that heuristic step did not run for Remotion.
- `npm audit`: 5 moderate findings, all one ReDoS in `semver` pinned inside `@remotion/cli` (a local tool without untrusted input), left as is.
- `three`, `@react-three/fiber`: no install hooks, no obfuscation, no known CVEs. (Cloning `mrdoob/three.js` failed, so the installed package was scanned instead.)
- On first render Remotion downloads a headless Chrome into `node_modules/.remotion`. On macOS it was signed ad hoc (no Team ID) and rejected by `spctl` (not notarised): its origin is not verified by a signature. It only runs from inside the project.

## Untrusted input

- Reference videos you download are untrusted: put each into its own empty directory (`analyze-reel` does this), pass paths as arguments, never run a script from inside the download folder. With Python use `python3 -I`; with curl use `--form-string` for untrusted values.
- AI-written research pages mix true and invented details. Verify star counts, licenses, commands and prices at the source before acting on them.
