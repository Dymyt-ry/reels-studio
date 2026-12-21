# Workflow: from reference reel to finished video

This is the procedure that produced the two example episodes. Each step has a skill in `.claude/skills/` so Claude Code can follow it, but nothing here needs Claude Code.

## 0. Ground rules

- **Measure, do not guess.** Length, cuts per minute, loudness, caption timing: measure them on the reference and on your render, with the same tool and the same settings.
- **Mark every claim** as verified (you checked it) or unverified (you copied it from a page). Research pages written by AI assistants contain invented details: stars, prices, command names. Check them against the source (GitHub API, official docs).
- **Keys stay in the environment.** `ELEVENLABS_API_KEY` is read from the process environment or a gitignored `.env`; never write it into a file you commit, a log, or a prompt.
- Downloaded videos are untrusted data: one fresh directory per download, pass paths as arguments.

## 1. Analyse the reference (`analyze-reel` skill)

`npm run analyze -- <file|url>` gives duration, cuts per minute at four detector thresholds, integrated loudness, a hook frame and a contact sheet. Then **look at the images**: the contact sheet shows pacing, caption style, what is on screen at frame 0, how overlays look.

Pitfalls found the hard way:
- Compare engagement only between posts of similar age (a post that is 10 hours old vs one that is 39 days old says nothing).
- A scene-change detector under-counts cuts between visually similar shots (same palette). Use several thresholds and compare with the same thresholds on your own render.
- Download can fail (HTTP 403); say so and rely on the videos you have, instead of reasoning about the missing one.

Write down the **format formula** (see `docs/research.md`): narration person, pacing, caption rules, recurring character, overlay types, sound, ending.

## 2. Verify tools before you install anything (`vet-dependencies` skill)

Check stars, license and last push through the GitHub API, read the README, check install hooks. Install with fixed versions and `--ignore-scripts`. See `docs/security.md`.

## 3. Write the script (`new-episode` skill)

- 12-15 beats for 45-60 s; one short sentence per beat; a new shot for every beat.
- Second person ("You build…"), first beat must work as a thumbnail (frame 0 shows a character, the subject and the first caption word).
- **Facts need sources.** For the pyramid, each claim was checked against 2+ sources and hedged where sources disagree (see `docs/facts-pyramid.md`). Do not invent numbers; if a figure is an estimate, say "roughly".
- Tie overlays and sound effects to words (`atWord`), not to seconds.

## 4. Voice

`node scripts/audition.mjs "sample text" <voiceId>:<label> …` writes short samples (`out/auditions/`). **Listen** before choosing; the example voice was chosen from metadata only, which is a known weakness. Switching voice later is a one-line change because cues follow words.

## 5. Build and review shots

```bash
node scripts/build-audio.mjs episodes/<id>.json     # voice + timeline + mix  (add --say for offline)
npm run stills -- <id> all                          # one still per beat at 25% and 85%
npm run stills -- <id> "3@0.5,7@0.9" 1 safe         # chosen shots, full size, with the safe-zone overlay
```

Tile the stills into one contact sheet and read it; then check suspicious shots at full resolution. Fix framing in the JSON, rebuild, repeat. This loop takes seconds per shot; a full render takes minutes, so render only when the stills are good.

## 6. Full render and QA (`review-render` skill)

`npm run make -- <id>` renders and writes `out/qa/<id>-hook.png` and `-sheet.png`. Check:

1. `npm run typecheck` passes.
2. Duration, resolution 1080x1920, 30 fps; audio and video lengths agree to within ~0.03 s.
3. Loudness about -14 LUFS, true peak below -1 dBFS.
4. Frame 0 is a good thumbnail. Captions: no orphan words, active word switches on the spoken word, nothing outside the safe zone.
5. Every language-specific string on screen matches the episode language (counters, onomatopoeia, number format).
6. Re-render the other episodes you did not mean to change (regression) and compare duration/loudness.
7. Run the analyzer on your own render and compare with the reference measurements.

## 7. Before publishing

Label fictional stories as fiction, add the sound/voice licence terms of your TTS plan to your checklist, and listen to the whole video once with headphones.

## Mistakes that were made (and the fix)

| Problem | Fix |
|---|---|
| Captions spoke before the voice (estimated timings off by 120-320 ms) | Exact ElevenLabs character alignment; anchor sentence boundaries on measured pauses for the offline voice |
| Previous caption chunk lingered into the next one | Chunk ends exactly where the next starts |
| Orphan word wrapping ("KNOCKING ON / THE") | Width estimate per chunk; `capLetterPx` for wide fonts |
| First frame without caption | First chunk starts at frame 0 |
| Vote card CTA below the safe zone (y > 1248) | Keep everything inside y 269-1248 |
| Hard-coded English strings in a Czech episode | Move all on-screen text into the JSON |
| Episode without SFX crashed the mix | `anullsrc` fallback |
| Single-pass loudnorm landed at -15.8 LUFS | Two-pass loudnorm (measure, then apply linearly) |
| 3D camera was set once, not per frame | Set the camera in a layout effect on every Remotion frame; never `useFrame` |
| 3D: subject hidden behind the caption | Look slightly *below* the subject so it sits in the upper 60% of the frame |
| 3D: a camera that "rides along" drifted off the prop | Props and camera use the same easing; give the camera the same start/end x |
| Czech word "ŤUK!" left in the English version | `grep -nP '[^\x00-\x7F]'` the episode JSON for unexpected non-ASCII |
| Claimed "17.5 cuts/min" from the scene count, while the detector saw 2.3 | Never compare a design number with a measured one; measure both the same way |
