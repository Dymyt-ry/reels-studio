---
name: analyze-reel
description: Measure a reference reel or YouTube Short (length, cuts per minute at several thresholds, loudness, hook frame, contact sheet) before designing a new episode. Use when the user shares reel/shorts links or video files and wants "something in this format".
---

# Analyze a reference reel

Goal: turn "this looks good" into numbers and a written format formula, so the new episode copies the *pattern*, not the content.

1. **Get the videos.** For a link: `npm run analyze -- <https-url>` (needs `yt-dlp`; the download goes into its own fresh directory under `out/reference/`). For a file: `npm run analyze -- <path>`. If a download fails (e.g. HTTP 403), try once more, then say so and continue with the others. Never reason about a video you could not see.
2. **Read the numbers**: duration, cuts/min at thresholds 0.12 / 0.18 / 0.25 / 0.4, LUFS, peak. Flat-colour 3D content scores low on the detector; compare videos only at the same thresholds. Engagement (likes, views) is comparable only between posts of similar age; the script prints the post age.
3. **Look at the images** (`hook.png`, `sheet.png`; Read them): what is on screen at frame 0, caption position/size/colours, how overlays look (pills, counters, onomatopoeia), how often the environment changes, whether the camera moves inside shots. For finer detail extract more frames with `ffmpeg -ss <t> -i video -frames:v 1`.
4. **Write the format formula** in `docs/research.md` style: narration person, pace (new picture every N seconds), caption rules, recurring character, overlay vocabulary, sound design, ending. Mark each point "measured" or "seen on N of M frames".
5. State what you could not do (styles that need real 3D models, missing videos, audio not listened to).

Do not copy scripts, characters or footage from the reference; the formula is generic.
