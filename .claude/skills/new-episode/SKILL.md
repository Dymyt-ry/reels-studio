---
name: new-episode
description: Write a new episode JSON (2D storytime or 3D how-to-build explainer) with sourced facts, word-anchored cues and a stills review loop. Use when the user wants a new video, a new topic, or a version in another language.
---

# Write a new episode

Read `docs/episodes.md` (JSON reference) and `docs/workflow.md` first. Copy the nearest example (`episodes/ep01.json` for 2D, `episodes/ep02-pyramida.json` for 3D).

1. **Ask only what is consequential**: topic, language, target length (default 45-60 s), voice (default: the example's). Decide the rest.
2. **Facts (explainers).** For every number or claim, find at least two reputable sources and write them to `docs/facts-<topic>.md` (claim → source → how it is worded). Hedge disputed claims in the narration ("maybe", "roughly", "scientists still argue"). Do not state a number you did not verify.
3. **Beats.** 12-15 beats for ~50 s. One short sentence per beat, second person, a hook that works as the thumbnail at frame 0 (character + subject + first caption word), a build/step structure, and an ending that invites a comment. A new shot for every beat; change the *environment or colour* between shots, not only the camera angle (see "Cut contrast" in `docs/3d-explainer.md`).
4. **Cues.** Tie sound effects and overlays to spoken words with `atWord` (and `offsetMs`), never to seconds. Mark highlight words in `keywords`.
5. **Language.** `lang` sets TTS language and number format. After writing run `grep -nP '[^\x00-\x7F]' episodes/<id>.json` for an English episode and check that every hit is intentional.
6. **Audio.** `node scripts/build-audio.mjs episodes/<id>.json` (needs `ELEVENLABS_API_KEY` in the environment/.env, or add `--say` on macOS). Check the printed duration and LUFS. Do not print or echo the key.
7. **Look.** `npm run stills -- <id> all`, tile the stills into a contact sheet, read it, fix framing in the JSON (camera in 3D, positions in 2D), rebuild, repeat. Use the `safe` argument for safe-zone checks.
8. **Render and QA** with the `review-render` skill. Report outcomes honestly: measured vs. not listened, what was not verified.
