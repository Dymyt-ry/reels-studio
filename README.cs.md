# reels-studio (česky)

Generátor krátkých videí 9:16 (Reels / Shorts / TikTok) z JSON scénáře, v Remotionu. Jsou tu dva formáty:

- **2D storytime „co bys udělal“** (`episodes/ep01.json`): HUD, chat tablet, CCTV, hlasování.
- **3D low-poly vysvětlovač „Jak postavit X“** (`episodes/ep02-pyramida.json`): kostičkový hrdina staví pyramidu krok za krokem, s popisky, onomatopojemi, čítači a pohybem kamery v každém záběru. Vzor stylu: kanál „We Build 3D“.

Vše se generuje z kódu: žádné 3D modely, textury ani stock záběry. Hlas dělá ElevenLabs Eleven v4 (přesné časy slov) nebo offline macOS `say`. SFX a hudební podklad se syntetizují ffmpegem. Master je normalizovaný na −14 LUFS.

> Stav: funkční prototyp. Autor **zvuk neposlouchal** (jen změřil) a všechno testoval jen na macOS.

## Rychlý start

Potřebuješ Node 20.12+ a `ffmpeg`/`ffprobe` v PATH. Volitelně klíč ElevenLabs (hlas), `yt-dlp` (rozbor referenčních videí), macOS (offline hlas `say`).

```bash
npm ci --ignore-scripts          # Remotion si při prvním renderu sám stáhne headless Chrome
cp .env.example .env             # do .env doplň ELEVENLABS_API_KEY=... (soubor je v .gitignore)

npm run make -- ep02-pyramida          # hlas → časování → SFX/mix → render → QA contact sheet
npm run make -- ep02-pyramida --say    # totéž offline hlasem macOS, bez API klíče
npm run stills -- ep02-pyramida all    # rychlá kontrola záběrů (stilly) bez celého renderu
npm run studio                         # živý náhled
```

Výstup je `out/<id>.mp4`, QA obrázky v `out/qa/`. 3D epizoda se renderuje asi 4 minuty na Macu s Apple silicon. Odpovědi ElevenLabs se cachují v `build/audio/cache/`, další render už nestojí nic.

## Jak to funguje, dokumentace, skilly

Anglicky v [`README.md`](README.md) a v `docs/`. Původní pracovní poznámky z vývoje jsou česky v [`docs/notes.cs.md`](docs/notes.cs.md). Repo je připravené pro Claude Code: `CLAUDE.md` a skilly v `.claude/skills/` (`analyze-reel`, `new-episode`, `add-3d-prop`, `review-render`, `vet-dependencies`) popisují postupy, podle kterých vznikly ukázky.

## Poctivě o omezeních

- Zvuk nebyl poslechnut. Hlas (Liam) je vybraný podle popisu, hudební podklad `pluck` je syntetické arpeggio a může znít levně (`"bed": "none"` ho vypne).
- Střihy jsou vizuálně méně kontrastní než u referencí: stejným detektorem 2,3 střihu/min (práh 0,25) proti 14–20 u referencí. Pomůže víc změny prostředí mezi záběry.
- Pyramida je kreslená v menším měřítku (v modelu 5 525 bloků, čítač říká 2,3 mil.).
- Remotion má vlastní licenci (zdarma pro jednotlivce a malé firmy, jinak placená): <https://www.remotion.dev/license>.
- Žádná cizí videa ani zvuky v repu nejsou. Reference jsou jen odkazy/ID.
