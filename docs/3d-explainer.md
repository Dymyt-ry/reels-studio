# The 3D explainer layer

## Architecture

- **One `ThreeCanvas` for the whole episode** (`src/Episode.tsx`). The current beat is found from the Remotion frame; its `world` describes the scene state, its `cam` the camera. Hard cut between beats, an eased move inside a beat, a 6-frame scale punch at every cut (6% to 0%).
- **Everything is driven by `useCurrentFrame()`.** No `useFrame`, no physics, no models, no textures, no `drei`. Remotion renders frames one by one; any state that evolves by itself would not be reproducible.
- The camera is set in a layout effect on **every** frame (`Rig`), from the same JSON that the 2D overlay uses to project 3D anchor points to pixels (`src/three/camera.ts`, `src/components/Overlay3D.tsx`).
- Pyramid = one `InstancedMesh` of 5,525 blocks (25 courses). Blocks pop in course by course with an overshoot; the instance count is the number of visible blocks, so hidden blocks cost nothing.
- Casing = 25 four-sided frustum slices; the top slice is a cone that also covers the last block's corners. The blueprint "ghost" uses thick beams (a 1 px GL line is invisible on a phone).
- Ground = displaced plane with flat shading, dunes outside a flat building area; sky = vertex-colour dome glued to the camera; clouds and palms are decoration.
- Figures (`src/three/Figure.tsx`) are boxes in joint groups; a pose is a function of time returning joint angles.
- Light: one directional light with hard shadows (2048 map) plus ambient; flat colours only (`flat` canvas, no tone mapping). three.js 0.187 logs "PCFSoftShadowMap has been removed" and uses PCF: harmless.

## Performance (Apple-silicon Mac, Chrome headless shell)

A first WebGL test (box, light, shadows, 1080x1920) rendered 60 frames in about 6 s with no special flags. The full episode (1,544 frames, 5,525 instanced blocks, up to ~45 figures) renders in ~4 minutes. `scripts/stills.mjs` renders one still in under a second once the bundle exists, so iterate with stills.

## Composition rules that worked

- Portrait 9:16 with a vertical FOV of 50-58 degrees. The visible width at distance d is only about 0.55 d, so keep action compact (a pulling team of 4 workers + sledge is ~8 wide: film it from 14 away or at an angle).
- Subject in the upper 60% of the frame; captions at y ~1060-1190; nothing important below y 1248 (platform UI). To raise the subject in the frame, make the camera look slightly *below* it.
- The camera and a moving prop must use the same easing, otherwise a "ride-along" shot drifts.
- Aim the camera so the hero faces it or is in 3/4 view; a hero seen from the back is anonymous.
- Callouts anchor to a 3D point (`at`, `at2` for a moving anchor) and sit 250-500 px away so they do not cover the subject.

## What to improve

- **Cut contrast.** With the scene-change detector at threshold 0.25 the references show 14-20 cuts/min and this episode 2.3, because most shots are sand and sky. Ideas: night and dusk shots, an interior (quarry cave, workshop), a top-down map shot, colour-graded skies per step, closer detail shots (hands, ropes), occasional full-screen text cards.
- Listen to the audio and replace the synthesised `pluck` bed if it sounds cheap.
- Animations are simple cycles; there is no collision, ropes are rigid boxes.
- A real second topic (a bridge, a ship, a skyscraper) is the best test of whether the prop system generalises. Add props with the `add-3d-prop` skill.

## Adding a new topic

1. Copy `episodes/ep02-pyramida.json`, change `id`, texts, keywords and `tts`.
2. Reuse props that fit; add new ones in `src/three/World.tsx` (`Prop` union in `src/types.ts`, a case in `Props`).
3. `node scripts/build-audio.mjs episodes/<id>.json`, then `npm run stills -- <id> all`, adjust cameras, repeat.
