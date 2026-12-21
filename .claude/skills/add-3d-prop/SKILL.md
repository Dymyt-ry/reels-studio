---
name: add-3d-prop
description: Add a prop, character pose, camera idea or overlay type to the 3D explainer world (React Three Fiber under Remotion). Use when a new topic needs objects the current props (pyramid, ramp, sledge, crowd, items...) do not cover.
---

# Add to the 3D world

Constraints that keep renders reproducible and fast (details in `docs/3d-explainer.md`):

- Everything is a pure function of the current frame: no `useFrame`, no physics, no random numbers (use `hash(seed)` from `src/theme.ts`), no external models or textures.
- Build from shared geometry and cached materials: `BOX` and `mat(color)` in `src/three/kit.ts`, colours from the `P` palette. Flat shading only.
- Many identical objects: use `Blocks` (instanced, pops in by threshold). One mesh per object is fine up to ~50 figures.

Steps:

1. Add the prop to the `Prop` union in `src/types.ts` (small, JSON-friendly fields; positions as `[x, y, z]`, +z toward the default camera, hero ~1.2 tall).
2. Implement a component in `src/three/World.tsx` and a `case` in `Props`. Motion from A to B: `lerp3(from, to, ease(p))` with `p` = beat progress, so a camera using the same easing can ride along.
3. New pose: add it to `Pose` and to `rigFor` in `src/three/Figure.tsx` (joint angles from time; arm pivot rotation x = -π/2 is "forward").
4. New overlay: add it to `Over` in `types.ts` and render it in `src/components/Overlay3D.tsx`; timing comes from `atMs` (resolved from `atWord` in `scripts/build-audio.mjs`).
5. `npm run typecheck`, then a stills pass of a beat that uses it (`npm run stills -- <id> "<beat>@0.5,<beat>@0.9" 1`), including `safe`.
6. Document the prop in `docs/episodes.md`.

Check the result from at least two camera angles; things that look right from the back often have a hole at the front.
