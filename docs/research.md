# Research: what makes these videos, and what was verified

Measured 2026-12-19 on public videos. Reels/Shorts are referenced by ID only; no third-party media is stored here.

## Verdict

- Start with a **modular 2D format** (storytime with HUD / chat UI), it is cheap to produce from JSON. The 3D explainer needed one extra session (3D world, figures, camera) but then also becomes "mostly JSON".
- Engagement data from three Instagram reels: 2D "Stick Motion" had 79k likes at ~10 h of age, 3D "Kleo & Medusa" had 52 likes at ~12 h (a fair age match, but different accounts, so no proof of the format effect). "Carter Dreams" had 130k likes but was 39 days old and is not comparable.

## Measurements (own, with `ffmpeg` scene detection and `ebur128`)

Instagram storytime reels (cuts/min at detector thresholds 0.25 / 0.4):

| Reel | Length | New shot (cuts/min) | Loudness |
|---|---|---|---|
| Stick Motion `DhHDpxMhr8B` | 82 s | 28-32 | -14.3 LUFS |
| Carter Dreams `DfifhBtvgqx` | 124 s | 13-32 | -14.1 LUFS |
| Kleo & Medusa `DhG38xCBbAq` | 63 s | 21-35 | -14.2 LUFS |

YouTube Shorts "how to build" (We Build 3D, and one realistic cutaway by TimPrime), same detector at four thresholds:

| Short | Length | cuts/min @ 0.12 / 0.18 / 0.25 / 0.4 | Loudness |
|---|---|---|---|
| TimPrime car cutaway `AVWLYFD4WbM` | 75 s | 20.9 / 17.7 / 13.7 / 5.6 | -14.1 to -14.3 |
| We Build 3D pool `EoxqA2o4Ysw` | 153 s | 23.1 / 21.9 / 20.3 / 9.4 | -14.1 to -14.3 |
| We Build 3D ship `SuUHicH2i3I` | 108 s | 20.0 / 18.9 / 17.8 / 8.9 | -14.1 |
| this repo, `ep02-pyramida` | 51 s | 12.8 / 7.0 / 2.3 / 0.0 | -14.2 |
| We Build 3D tallest building `9XZNA40CoOc` | 139 s | not downloaded (HTTP 403) | |

Reading: all videos sit at about -14 LUFS (the platform target). "A cut every 1-2 s" is an exaggeration; a new picture every 2-5 s is realistic. The 3D example was *designed* with 15 cuts in 51 s, but the detector sees few of them because the palette (sand and sky) is the same before and after each cut. The references change environment and colour between shots.

An external dataset (aivideoeditingflows.com, 2026-11-05, 47 reels from 5 accounts found through hashtags, so a small sample biased to hits; **unverified by me**): median length 87 s, 5.7 hard cuts/min, 10.6 big visual changes/min, -14.1 LUFS, 2.79 words/s, word-by-word captions with a highlighted keyword in 4 of 5 reels.

## Format formula: 2D storytime

1. **Hook in frame 0** (it is the thumbnail): character, HUD and first caption word already visible.
2. Narration in **second person**; the viewer is the protagonist.
3. A **persistent HUD** (DAY / PEOPLE / TEMP) whose values change and flash.
4. **UI as a prop** (chat tablet, CCTV, thermal camera), built in HTML/SVG, not AI video.
5. A **new picture for every phrase**; captions at most 3 words, active word yellow, keyword red.
6. Sound: voice, notification "ding", whoosh on cuts, tick on HUD change, drone bed under the voice (sidechain), master at -14 LUFS.
7. **Parts and recap**: later parts open with "STORY SO FAR · PART 2". Accounts post ~5.4 reels a week, so an episode has to cost almost only JSON.
8. **Cliffhanger, two choices, "Comment X or Y", part number**, and a "fictional story" label.

## Format formula: 3D "how to build X" (We Build 3D)

Second-person narration ("You build X"); flat-shaded low-poly world; a recurring blocky hero in an orange hoodie; hard cuts with continuous camera moves inside each shot; a build-step loop; captions of 1-3 words mid-screen (active word yellow); small orange callout pills with a leader line to the part; big comic onomatopoeia; counters and clocks ("+5 minutes"); the ending "You built X." The realistic Unreal-style x-ray cutaways of TimPrime need real 3D models and were not attempted.

## Tools from an AI-written research page, checked via the GitHub API (2026-12-19)

| Repo | Stars | License (API) | Verdict |
|---|---|---|---|
| remotion-dev/remotion | 80,301 | Remotion License | matches; `npx remotion skills add` is in the docs |
| remotion-dev/skills | 9,777 | none in API | matches |
| heygen-com/hyperframes | 110,329 | Apache-2.0 | numbers match; "450 blocks" and `/reverse-any-video` unverified |
| ahujasid/mcp-for-blender | 39,995 | GPL-3.0 | matches; formerly `blender-mcp` (renamed, same repo) |
| Vincentwei1021/video-shotcraft | 27,905 | Apache-2.0 (page said MIT) | contents not opened, quality not judged |
| Vincentwei1021/anything2explainer, video-talkcraft | 4,166 / 2,893 | NOASSERTION | licence unclear, check before commercial use |
| motion-canvas/motion-canvas | 21,381 | MIT | matches, no change for 5+ months |
| digitalsamba/agent-video-toolkit | 3,085 | MIT | numbers match; cost claim unverified |
| hassancs91/claude-faceless-shorts-creator | 455 | MIT | README checked (3 tracks, 5 skills, ElevenLabs word timestamps) |

ElevenLabs (docs and `GET /v1/models`): Eleven v4 exists (`eleven_v4`, `eleven_v4_turbo`), supports text-to-speech and Czech, and `/with-timestamps` returns per-character times. **Unverified claims copied from the page:** prices, a `--gl=angle-egl` switch, render-time estimates for a specific GPU, "80-95% automation", "AI clips for $0.30-2.50".

Result of the build: a complete 24 s storytime episode (voice, SFX, HUD, chat UI) was made from one JSON file in one session, with no paid APIs besides the optional TTS.
