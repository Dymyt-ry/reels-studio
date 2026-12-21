# reels-studio

Make 9:16 short-form videos (Reels / Shorts / TikTok) from a JSON script, with Remotion.
Two formats are included:

- **2D "what would you do" storytime** (`episodes/ep01.json`): HUD, chat tablet, CCTV, vote card.
- **3D low-poly "how to build X" explainer** (`episodes/ep02-pyramida.json`): a blocky hero builds the Great Pyramid step by step, with callouts, onomatopoeia, counters and a camera that moves in every shot. Style reference: the "We Build 3D" channel.

Everything is generated from code: no 3D models, no textures, no stock footage. Voice is ElevenLabs Eleven v4 (exact per-word timings), or macOS `say` offline. Sound effects and the music bed are synthesised with ffmpeg. The master is normalised to -14 LUFS.

> Status: a working prototype. The author never listened to the audio (levels and timing were measured only), and everything was tested on macOS only. See [Known limitations](#known-limitations).

## Quick start

Requirements: Node 20.12+, `ffmpeg` and `ffprobe` on the PATH. Optional: an ElevenLabs API key (voice), `yt-dlp` (to analyse reference videos), macOS (for the offline `say` voice).

```bash
npm ci --ignore-scripts          # Remotion downloads its own headless Chrome on the first render
cp .env.example .env             # then put ELEVENLABS_API_KEY=... into .env (gitignored)

npm run make -- ep02-pyramida          # voice -> timings -> SFX/mix -> render -> QA contact sheet
npm run make -- ep02-pyramida --say    # same, but offline macOS voice, no API key
npm run stills -- ep02-pyramida all    # fast shot review (stills) without a full render
npm run studio                         # live preview (after one `npm run audio -- episodes/<id>.json`)
```

Output: `out/<id>.mp4` and QA images in `out/qa/`. The 3D episode renders in about 4 minutes on an Apple-silicon Mac (1,544 frames). A full ElevenLabs run of that episode is about 650 characters; answers are cached in `build/audio/cache/`, so re-renders cost nothing.

Without a key: `--say` works on macOS only, and word timings are then estimated (ElevenLabs gives exact ones).

## How it works

```
episodes/<id>.json ──► scripts/build-audio.mjs ──► src/generated/<id>.timeline.json + public/audio/<id>.master.wav
   (text, scenes,          one TTS clip per beat → measured length → scene frames
    cues anchored          exact word times → captions, SFX/overlay cues by `atWord`
    to spoken words)       procedural SFX + music bed, sidechain ducking, two-pass loudnorm to -14 LUFS
                                  │
                                  ▼
                       Remotion composition (src/Episode.tsx) ──► out/<id>.mp4
```

"Voice first, timings second": scene lengths come from the measured audio, never from eyeballing. A new episode is a new JSON file; a new 3D topic is a new JSON plus new props in `src/three/World.tsx`.

```
episodes/        example scripts (2D storytime, 3D pyramid explainer, Czech smoke test)
scripts/         build-audio · make · stills · qa-contact-sheet · analyze-reel · audition
src/             Remotion app: Episode, captions, 2D scenes, src/three/* (3D world, figures, camera), overlays
docs/            workflow playbook, episode JSON reference, 3D design notes, research, security, pyramid fact sources
.claude/skills/  Claude Code skills that encode the workflow (see below)
CLAUDE.md        project rules for Claude Code
```

## Working with Claude Code

Open the repo in Claude Code. `CLAUDE.md` and the skills in `.claude/skills/` describe the procedures that produced the examples:

| Skill | Use it to |
|---|---|
| `analyze-reel` | measure a reference reel (cuts/min, loudness, contact sheet) instead of guessing |
| `new-episode` | write an episode JSON (2D or 3D) with sourced facts and word-anchored cues |
| `add-3d-prop` | add a prop, pose or camera idea to the 3D world |
| `review-render` | frame-level QA, safe zones, loudness, regression of the other episodes |
| `vet-dependencies` | check a package or repo before installing it |

Example prompt: "Make a 50 second 3D explainer: how to build a pyramid of bricks in Minecraft style. Follow the new-episode skill and show me stills before the full render."

## Docs

- [`docs/workflow.md`](docs/workflow.md): the end-to-end playbook, including mistakes that were made and fixed.
- [`docs/episodes.md`](docs/episodes.md): episode JSON reference (2D and 3D).
- [`docs/3d-explainer.md`](docs/3d-explainer.md): how the 3D layer works, composition rules, performance, what to improve.
- [`docs/research.md`](docs/research.md): what was measured on reference reels, format formulas, which tools were verified.
- [`docs/security.md`](docs/security.md): supply-chain and key-handling rules used here.
- [`docs/facts-pyramid.md`](docs/facts-pyramid.md): sources for every claim in the pyramid script.
- [`docs/notes.cs.md`](docs/notes.cs.md): the original working notes in Czech.

## Known limitations

- **Audio was never listened to**, only measured (-14.2 LUFS, peak -1.4 dBFS). The voice (Liam) was chosen from its metadata, the music bed (`pluck`) is a synthesised arpeggio and may sound cheap. Use `"bed": "none"` to drop it.
- **Cuts are less contrasting than the reference videos.** With the same scene-change detector the references show 14-20 cuts/min at threshold 0.25, the 3D example only 2.3/min (7.0 at 0.18), because the palette stays sand and sky across cuts. More change of environment between shots would fix it ([`docs/3d-explainer.md`](docs/3d-explainer.md)).
- Tested on macOS only. WebGL inside headless Chrome worked there without extra flags; on Linux you may need `--gl=angle` (Remotion option) or similar.
- Fonts are system fonts (Arial Rounded / Arial Black); other systems fall back to something else.
- The pyramid is drawn at a reduced scale (5,525 blocks in the model, the counter says 2.3 million).
- Realistic 3D (x-ray car cutaways etc.) is not attempted; it needs real models.

## Licenses and content

- This repository: MIT (see `LICENSE`).
- **Remotion has its own license**: free for individuals and small companies, paid for larger ones. Check <https://www.remotion.dev/license> before commercial use.
- `three` and `@react-three/fiber` are MIT. ElevenLabs output is governed by your ElevenLabs plan and terms.
- No third-party video, audio or images are included. Reference reels are mentioned by link/ID only; the formats analysed are generic patterns. Do not copy other people's content or scripts.
