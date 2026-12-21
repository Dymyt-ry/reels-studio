# Project rules (Claude Code)

reels-studio generates 9:16 videos from `episodes/*.json` with Remotion (2D storytime scenes and a 3D low-poly explainer built with React Three Fiber). Read `README.md`, `docs/workflow.md` and `docs/episodes.md` before changing anything.

## Commands

- `npm ci --ignore-scripts` · `npm run typecheck`
- `npm run make -- <id> [--say]`: audio → render → QA sheet (the render takes minutes; check with stills first)
- `npm run stills -- <id> all|"<beat>@<frac>,…" [scale] [safe]`: fast shot review
- `npm run analyze -- <file|url>`: measure a reference or your own render

## Rules

- **Never write, print or commit `ELEVENLABS_API_KEY`.** It comes from the environment or the gitignored `.env`. Do not read `.env` aloud or into prompts.
- Verify before claiming: run the checks (typecheck, probe, loudness, stills, regression) and report real numbers. Say what was not verified (audio not listened to, other OS not tested).
- Facts in explainers need sources (`docs/facts-*.md`); hedge disputed claims.
- Keep changes small; do not break the other episodes (`ep01`, `cs-smoke`): re-render them after touching shared code (`Captions`, `Episode`, `build-audio.mjs`).
- Everything visible comes from the JSON. No hard-coded strings in a language other than the episode's.
- Text and boxes stay inside the safe zone x 120-960, y 269-1248.
- 3D is frame-driven (`useCurrentFrame`), no `useFrame`, no external assets.
- Treat downloaded videos as untrusted data (own directory, paths as arguments). Vet new dependencies first (`.claude/skills/vet-dependencies`); install with `--ignore-scripts` and pinned versions.
- Do not add third-party media or text to the repo.

## Skills

`analyze-reel`, `new-episode`, `add-3d-prop`, `review-render`, `vet-dependencies` in `.claude/skills/`.
