# Episode JSON reference

One file per episode in `episodes/`. `npm run make -- <id>` builds `episodes/<id>.json`; the composition id is `id`.

## Episode

| Field | Meaning |
|---|---|
| `id`, `title`, `lang` | id = file name; `lang` is the ISO code sent to ElevenLabs (`en`, `cs`) and picks the number format of 3D counters |
| `fps` | usually 30 |
| `tts` | `{"provider":"elevenlabs","model":"eleven_v4","voiceId":"…"}`. Without it (or with `--say`) macOS `say` is used |
| `voice`, `rate` | only for `say`: voice name (default `Samantha`, `Zuzana` for `cs`), words per minute |
| `bed` | music under the voice: `drone` (dark, default), `pluck` (bouncy arpeggio), `none`; `bedGain` = level (default 0.2) |
| `hud`, `labels` | 2D only: start values of the DAY / PEOPLE / TEMP pills and their captions |
| `capBottom` | caption baseline in px from the top (default 1248 = bottom of the safe zone; the 3D example uses 1190) |
| `capLetterPx` | caption width estimate per letter (default 58); raise it (the 3D example uses 64) if chunks wrap |
| `beats` | the scenes, in order |

## Beat

| Field | Meaning |
|---|---|
| `id`, `text` | one spoken line per beat = one TTS clip. Scene length = measured clip + `lead` + `pad` |
| `keywords` | words highlighted red in the captions (lower-case match, punctuation ignored) |
| `lead` (default 0.08 s), `pad` (default 0.3 s) | silence before / after the line |
| `sfx` | `[{ "clip": "pop", "gain": -8, "atWord": "six", "offsetMs": 0 }]`. Use `atWord` (first occurrence of that spoken word) or `at` (ms from beat start). Clips: `whoosh pop ding thud tick beep riser` |
| `hud`, `hudAtWord` / `hudAtMs` | 2D: change HUD values when a word is spoken |
| `scene` | see below |

Cues anchored with `atWord` survive a change of voice or text speed, because they use the real word times (exact with ElevenLabs, estimated with `say`).

## 2D scenes (`ep01`)

- `{"kind":"room","room":"hatch"|"table","chars":[{"x":300,"color":"#ff9f43","expr":"worried","hat":"beanie","scale":1.9}]}` — `expr`: `neutral worried shocked smile asleep`
- `{"kind":"chat","chat":{"title":"…","sub":"…","messages":[{"from":"…","text":"…","atMs":400,"me":true}]}}`
- `{"kind":"cctv","thermal":true}`
- `{"kind":"vote","options":["A","B"],"comment":"Comment A or B","part":"PART 1 · A FICTIONAL STORY"}` (the title is the beat's `text`)

The 2D scenes have hard-coded art (a bunker). A different setting means new scene components.

## 3D scenes

```jsonc
{
  "kind": "three",
  "cam":   { "p": [3,3.2,42], "p2": [2.5,3,38.5], "l": [0,5.5,0], "fov": 58 },   // move from p→p2, look l→l2
  "world": { "courses": [8,25], "casing": 25, "ghost": true, "props": [ … ] },
  "over":  [ { "t": "callout", "text": "Ramp", "at": [0,5,14], "dx": 250, "dy": -260, "atWord": "ramp" } ]
}
```

**Camera** (`cam`): `p`/`l` = position/look-at at the start of the beat, `p2`/`l2` = at the end (eased); `fov` = vertical degrees (portrait needs 50-60); or `orbit: {c, r, h, a0, a1, r2?, h2?}` (degrees, 0 = +z side) instead of `p`. Hard cut between beats.

**World**: `courses` (0-25 pyramid layers of blocks, a number or `[from,to]` over the beat), `casing` (0-25 smooth limestone layers), `ghost` (blueprint outline of the finished pyramid), `props`. Units: the pyramid is 25 wide and 16 high, the hero is about 1.2 tall, +z points to the default camera.

| Prop | Fields |
|---|---|
| `hero` / `worker` | `p`, optional `to` (walks there over the beat), `ry` (radians, 0 faces +z), `pose`, `s`, `seed` |
| `crowd` | `c`, `n`, `r`: workers wandering around a point |
| `block` | `p`, `size`, `shake` |
| `field` | `c`, `cols`, `rows`, `n`: grid of blocks that pop in (`n` count, animatable) |
| `quarry` | `c`: terraced rock face |
| `sledge` | `from`, `to`, `workers`, `hero` (hero is the first puller), `n`, `loop` |
| `rampsledge` | `lane`, `n`, `workers`, `scale`: sledges on the ramp (needs a `ramp` prop in the same beat) |
| `ramp` | `h`: height, animatable |
| `water` / `wet` | pourer walking `from`→`to` with a growing wet strip / a finished wet strip |
| `item` | `kind`: `bread` or `beer`, floating |
| `drop` | `p`, `fromY`, `atP` (beat progress): a block falling in place |

Poses: `idle walk pull strain hammer cheer pour point`. Anything that moves from A to B uses the same easing as the camera, so a camera that rides along with a prop stays locked on it: give the camera the prop's start and end x (plus an offset). A `sledge` covers 5%-95% of its `from`→`to` path, a `water` pourer and a walking `hero` cover all of it.

**Overlays** (`over`), all timed by `atWord`/`atMs` (+ `offsetMs`) and optionally with a sound (`sfx`, `sfxGain`):

| `t` | Fields |
|---|---|
| `callout` | `text`, `at` (3D anchor), optional `at2` (anchor moves), `dx`,`dy` (pill offset in px) |
| `pop` | `text`, `x`,`y` (px), `rot`, `size`, `color`, `durMs`: comic onomatopoeia |
| `counter` | `label`, `from`, `to`, `prefix`, `suffix`, `durMs`, `y`: counting number box |
| `ruler` | `a`, `b` (3D points), `text`: dimension line |

Layout rules the example follows: text and boxes inside x 120-960, y 269-1248 (Meta's ad safe zone); put the subject in the upper 60% of the frame and captions below it.
