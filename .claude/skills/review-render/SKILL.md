---
name: review-render
description: Quality-check a rendered episode (typecheck, stills, safe zone, captions, loudness, regression of other episodes, analyzer comparison) before reporting it done. Use after `npm run make` or before sharing/publishing a video.
---

# Review a render

Run, read the output, then report. Do not say "done" from memory.

1. `npm run typecheck`.
2. Probe: `ffprobe` size 1080x1920, 30 fps, duration; audio and video lengths within ~0.03 s.
3. Loudness: `ffmpeg -nostats -i out/<id>.mp4 -af ebur128=peak=true -f null -` → about -14 LUFS, peak below -1 dBFS.
4. **Look, do not assume.** Read `out/qa/<id>-hook.png` (frame 0 = thumbnail) and the contact sheet; then extract full-resolution frames at the risky moments (overlay start, caption chunk change, scene cut, last frame): `ffmpeg -ss <t> -i out/<id>.mp4 -frames:v 1 f.png`.
5. Safe zone: `npm run stills -- <id> "<beats>" 0.5 safe` and confirm text/boxes sit inside the marked area (x 120-960, y 269-1248).
6. Language and strings: every on-screen string and number format matches `lang`; no leftovers from another language.
7. Caption sync: the active word switches on the spoken word; no orphan single words; the previous chunk does not linger.
8. **Regression**: re-run `npm run make -- <other episode>` for episodes you may have affected and compare duration and LUFS with before.
9. Measure your render with `npm run analyze -- out/<id>.mp4` and compare with the reference at the same thresholds (never compare a designed shot count with a measured one).
10. Secrets: `git grep -nIE "(sk_|xi-api-key)"`; `.env` must not be tracked.

Report: what was verified (with numbers), what was not (audio not listened to, platforms not tested), and known weaknesses.
