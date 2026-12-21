# Pracovní poznámky z vývoje (česky)

> Původní poznámky z průzkumu a stavby prototypu. Aktuální návod je v `README.md` a v `docs/`. Cesty `studio/…` v textu níž odpovídají dnešnímu kořeni repa. `vet` v textu je lokální obalový skript autora (guarddog + osv-scanner + sken IOC); ruční ekvivalent je v `docs/security.md`.

Stav k 19. 12. 2026. Co je **ověřené** (změřil/ověřil jsem sám) a co je **neověřené** (převzato z rešeršní stránky psané AI asistentem), je u každého tvrzení označeno.

## 1. Verdikt

Začni **2D modulárním formátem** (styl Carter Dreams / Stick Motion) v **Remotionu**. Důvody:

- **Výkon (ověřeno z yt-dlp, s opravou o stáří postu):** Stick Motion (2D) 79 k lajků vs. Kleo&Medusa (3D) 52 lajků. Oba posty byly při stažení staré ~10–12 hodin, takže **tohle je férové srovnání** a 2D vyhrává výrazně (opět různé účty, takže ne čistý důkaz formátu). Carter Dreams (130 k) je starý 39 dní, **s ostatními nesrovnatelný**.
- **Replikovatelnost (ověřeno prototypem):** celý 24s díl včetně hlasu, SFX, HUD a chat UI jsem postavil z JSON scénáře za jednu relaci, bez API klíčů a za $0.
- **3D (Kleo&Medusa):** nestavět. Znovupoužitelná zůstává jen overlay vrstva (HUD, odpočet, titulky, vote karta).

## 2. Ověření nástrojů z rešeršní stránky psané AI asistentem

Zdroj: GitHub API a README, 19. 12. 2026.

| Repo | Hvězdy | Licence (API) | Poslední push | Stav |
|---|---|---|---|---|
| heygen-com/hyperframes | 110 329 | Apache-2.0 | 19. 12. 2026 | Čísla sedí. Plugin příkazy ověřeny v docs. Počet „450 bloků“ a `/reverse-any-video` **neověřeny**. |
| remotion-dev/remotion | 80 301 | Remotion License | 19. 12. 2026 | Sedí. Docs: `npx remotion skills add`. |
| remotion-dev/skills | 9 777 (stránka: 9 775) | žádná v API | 14. 12. 2026 | Sedí. Seznam skillů ověřen v docs. |
| ahujasid/mcp-for-blender | 39 995 | GPL-3.0 | 16. 12. 2026 | Stránka má pravdu. Chat psal `blender-mcp`, což je **staré jméno**: repo se přejmenovalo, je to stejný repozitář. |
| Vincentwei1021/video-shotcraft | 27 905 | Apache-2.0 (stránka: „MIT / open“) | 17. 12. 2026 | Hvězdy sedí, repo vzniklo 19. 7. 2026. **Obsah jsem neotevřel**, kvalitu ani proč má tolik hvězd nehodnotím. |
| Vincentwei1021/anything2explainer | 4 166 | NOASSERTION | 14. 12. 2026 | Licence nejasná (stránka psala „MIT / open“). Před komerčním použitím ověřit. |
| Vincentwei1021/video-talkcraft | 2 893 | NOASSERTION | 14. 12. 2026 | Totéž. |
| motion-canvas/motion-canvas | 21 381 | MIT | 2. 7. 2026 | Sedí, ale 5+ měsíců bez změny. |
| digitalsamba/agent-video-toolkit | 3 085 | MIT | 19. 12. 2026 | Čísla sedí. Obsah (0,33 USD / 90 s) **neověřen**. |
| hassancs91/claude-faceless-shorts-creator | 455 | MIT | 18. 8. 2026 | README ověřen: 3 tracky, 5 skillů, ElevenLabs word timestamps, 12 ukázek. Poslední změna před 4 měsíci. |

**ElevenLabs (ověřeno 19. 12. 2026 v docs a přes `GET /v1/models`):** Eleven v4 existuje (`eleven_v4`, `eleven_v4_turbo`), umí TTS i češtinu a endpoint `/with-timestamps` vrací časy po znacích. **Neověřeno (převzato ze stránky):** ceny ElevenLabs („Scribe v3“, 0,04–0,08 USD), přepínač `--gl=angle-egl`, odhady renderu na konkrétní GPU, procenta automatizace (80–95 %), „pár AI klipů za 0,30–2,50 USD“.

**Bezpečnost:** `vet remotion-dev/remotion` – fáze 1–4 čisté (install hook je jen dev hook monorepa, velké binárky = prebuilt ffmpeg kompozitor, žádná obfuskace, IOC scan prošel). Fáze guarddog **visela 8 min bez CPU a ukončil jsem ji**, takže heuristická kontrola neproběhla. CVE z osv-scanneru se týkaly `bun.lock` monorepa, ne instalovaných balíčků. Instalace proběhla s `--ignore-scripts` (hlavní balíčky žádné install skripty nemají). `npm audit` vlastního projektu: 5 moderate, vše jeden ReDoS v `semver 7.5.3` zamčeném v `@remotion/cli`. Je to lokální nástroj bez nedůvěryhodného vstupu. Remotion si při prvním renderu sám stáhl headless Chrome (`chrome-headless-shell` 158.0.8127.2): `codesign` ukazuje **ad-hoc podpis bez Team ID** a `spctl` ho odmítá (není notarizovaný), takže **původ binárky podpisem neověřen**. Běží jen z `node_modules/.remotion` uvnitř projektu.


## 3. Co jsem naměřil na třech reelech

| Reel | Posted (UTC) | Stáří při stažení | Délka | Nový záběr (scene detect) | Hlasitost | Lajky |
|---|---|---|---|---|---|---|
| Stick Motion `DhHDpxMhr8B` | 19. 12. 2026 00:38 | ~10 h | 82 s | 28–32 / min | −14,3 LUFS | 79 k |
| Carter Dreams `DfifhBtvgqx` | 9. 11. 2026 23:21 | ~39 dní | 124 s | 13–32 / min | −14,1 LUFS | 130 k |
| Kleo&Medusa `DhG38xCBbAq` | 18. 12. 2026 22:57 | ~12 h | 63 s | 21–35 / min | −14,2 LUFS | 52 |

Rozsah u střihů je dán dvěma prahy citlivosti detekce (0,25 a 0,4). Tvrzení „střih každé 1–2 s“ ze stránky je tedy trochu přehnané: realisticky **nový obraz každé 2–5 s**.

Externí zdroj (aivideoeditingflows.com, 5. 11. 2026, 47 reelů z 5 stránek, nalezeno přes hashtagy, takže vzorek je malý a vychýlený k hitům): medián délky 87 s, 5,7 tvrdých střihů / min, 10,6 velkých vizuálních změn / min, −14,1 LUFS, 2,79 slova / s, ve 4 z 5 reelů titulky po slovech, zvýrazněné klíčové slovo, UI prvek přímo ve scéně, „part“ hook na konci a otázka v popisku.

## 4. Vzorec formátu (z reelů + měření)

1. **Hook ve snímku 0** (thumbnail): postava, HUD a první slovo titulku už jsou vidět.
2. Vyprávění ve **2. osobě**, divák je hlavní postava.
3. **Trvalý HUD** (DAY / PEOPLE / TEMP) s hodnotou, která se mění a dramaticky bliká.
4. **UI jako rekvizita**: chat/tablet, CCTV, termokamera. Dělá se v HTML/SVG, ne v AI videu.
5. **Nový obraz na každou frázi**, titulky max 3 slova, aktivní slovo žluté, klíčové červené.
6. Zvuk: hlas, notifikační „ding“, whoosh při střihu, tikot při změně HUD, drone bed pod hlasem (sidechain), master na −14 LUFS.
7. **Díly (parts) a recap:** pozdější díly začínají recapem „STORY SO FAR · PART 2“ (vidět v prvním snímku Carter Dreams). Stránky z externího měření postují ~5,4 reelu týdně, tedy **cena jedné epizody musí být skoro jen JSON**.
8. **Cliffhanger + dvě volby + „Comment X or Y“ + číslo dílu** a štítek „A fictional story“ (ten mají i reference).

## 5. Co je postaveno

Remotion projekt (1080×1920, 30 fps), JSON → video. Epizoda `episodes/ep01.json` = „Day 6 – The Knock“, 9 scén, 23,9 s. Výstup: **`out/ep01.mp4`**.

```
reels-studio/
├── episodes/ep01.json         scénář: text, klíčová slova, scéna, HUD změny, SFX
├── scripts/build-audio.mjs    hlas (ElevenLabs v4, fallback macOS say) → délky scén + časy slov → timeline.json → SFX + drone + mix na −14 LUFS
├── scripts/audition.mjs       vzorky hlasů (Eleven v4) k poslechu: out/auditions/
├── scripts/qa-contact-sheet.mjs   contact sheet + hook frame z hotového MP4
├── assets/sfx/                procedurální SFX (ffmpeg), znovupoužitelné
└── src/components/            Character, Rooms, Cctv, ChatTablet, VoteCard, Hud, Captions, SafeZone
```

Spuštění: `npm run make -- ep01` (audio → render → QA sheet). Živý náhled: `npm run studio`. Safe-zone overlay: `npx remotion still src/index.ts ep01 out/s.png --frame=696 --props='{"id":"ep01","safe":true}'`.

**Nová epizoda = nový `episodes/<id>.json`**, žádný zásah do kódu: `build-audio.mjs` generuje `src/generated/index.ts` a `Root.tsx` z něj vytvoří kompozici pro každou epizodu. Texty, hlas, popisky HUD (`labels`), hlasování i „part“ štítek jsou v JSONu. **Ale** typy scén jsou napevno (`room/hatch`, `room/table`, `chat`, `cctv`, `vote`) a mají zadrátované výtvarné prvky („DOOR SENSOR“, „BUNKER 5“, „REC HATCH CAM“). Jiné prostředí než bunkr znamená nové scénové komponenty.

**Délka:** prototyp má 24 s a 9 scén. Reference mají 62–124 s (externí medián 87 s), tedy zhruba **25–35 scén na epizodu**. Tam bude hlavní cena výroby: scénář, scény a hlas.

Princip „hlas první, časování druhé“: scény se nedimenzují od oka, délka každé vychází z naměřeného audia. S ElevenLabs (`"tts": {"provider":"elevenlabs","model":"eleven_v4","voiceId":"…"}` v JSONu epizody) jsou **časy slov přesné** (alignment po znacích z `/with-timestamps`) a SFX/HUD se dají navázat na slovo (`atWord`, `hudAtWord`), takže sedí i po výměně hlasu. Bez bloku `tts` se použije macOS `say`, kde jsou časy odhad (hranice vět zakotvené na pauzách).

**ElevenLabs klíč:** `ELEVENLABS_API_KEY` se čte jen z prostředí (nebo z lokálního `.env`, který je v `.gitignore`). Do repa se nikdy nekopíruje a nic ho nevypisuje. Odpovědi se cachují v `build/audio/cache/`, takže opakovaný render nespotřebuje další kredity.

Hlas ep01: **Liam – Energetic, Social Media Creator** (premade, popis „suitable for reels“). Vybral jsem ho podle popisu v API, **ne poslechem**. Alternativy k poslechu: `out/auditions/{liam,brian,george,jessica}.mp3`. Výměna = změna `voiceId` v JSONu (Brian `nPczCjzI2devNBz1zQrb`, George `JBFqnCBsd6RMkjVDRZzb`, Jessica `cgSgspJ2msm6clMCkdW9`).

### Výsledky kontroly (ověřeno)
- Typecheck `tsc` bez chyb, render ~20–25 s na tomto Macu (843 snímků).
- Délka videa 28,1 s (video 28,100 s, audio 28,117 s). S hlasem v4 je díl o ~4 s delší než se `say`.
- Hlasitost finálního MP4 **−14,2 LUFS** (reference −14,1 až −14,3), špička −1,4 dBFS. Dvouprůchodový `loudnorm`.
- Sync titulků ověřen na snímcích kolem hranic slov (aktivní slovo se přepne na snímku, který udává ElevenLabs). Contact sheet + snímky v plném rozlišení po opravách: HUD vs. chat, titulky vs. bubliny, label termokamery, přechod slova na hranici věty.
- Safe zóna: **HUD, titulky, chat tablet i celá vote karta (nadpis, tlačítka, komentář, štítek „part“)** jsou uvnitř boxu x 120–960, y 269–1248 (ověřeno safe-zone overlayem na snímku 696 a 322). Původně končila vote karta pod 1248, opraveno (Meta: 14 % / 35 % / 6 %, **platí pro reklamy**, pro organiku není oficiální hodnota, ale je to bezpečný směr omylu).

### Omezení (poctivě)
- Časy slov jsou přesné jen u ElevenLabs. Fallback `say` je odhad.
- Hlas ElevenLabs v4 **jsem nevybíral poslechem** (viz výše). Přidání emočních tagů (v4 podporuje audio tagy) jsem nezkoušel.
- **Zvuk jsem neposlouchal**, ověřil jsem jen délku, hlasitost a časování. Sluchem zkontroluj hlas, SFX a drone.
- Font je systémový (Arial Rounded / Arial Black). Na Linuxu bude jiný, nebo je potřeba přidat webfont.
- **Česky ověřeno:** `episodes/cs-smoke.json` (ElevenLabs v4, hlas „Kuba – Czech Social Media Voice“, popisky DEN/LIDÉ/TEPLOTA) se zrenderoval a diakritika (ě š č ř ž ů ť ď ň) se vykreslí jedním fontem, bez fallbacku. Je to jen smoke test o 2 scénách, plná česká epizoda neběžela. Tento smoke test navíc odhalil 2 chyby, které jsem opravil: epizoda bez SFX shodila mix a nadpis vote karty byl napevno anglicky.
- Postavy jsou jednoduché (kapsle + hlava, 5 výrazů). Nejsou to hotové assety úrovně reference. To je největší rozdíl proti Carter Dreams.
- Remotion licence: podle stránky zdarma pro jednotlivce a týmy do 3 lidí, jinak komerční. **Neověřeno**, zkontroluj před komerčním použitím.

## 5b. 3D explainer „How to build X“ (styl We Build 3D): `ep02-pyramida`

Zadání: 4 YouTube Shorts (TimPrime = auto v řezu, tři od We Build 3D: nejvyšší budova, krokodýlí bazén, loď) a „zkus něco v tomto formátu“. Postavil jsem **3D low-poly vysvětlovač „Jak postavit pyramidu“, anglicky** (anglicky). Výstup: **`out/ep02-pyramida.mp4`** (1080×1920, 30 fps, 51,5 s, 15 záběrů).

**Co jsem změřil na referencích** (stáhl jsem 3 ze 4, `9XZNA40CoOc` vrátil 403 i na druhý pokus, takže rozbor stojí na zbylých třech + dřívějším popisu z rešeršní stránky): detektorem střihů (ffmpeg `select=gt(scene,T)`) 18–20 / min při prahu 0,25 u lodi a bazénu a ~14 / min u TimPrime, 6–9 / min při prahu 0,4 (nový záběr zhruba každé 3–4 s, plynulý pohyb kamery), hlasitost −14,1 až −14,3 LUFS, délky 74 s (TimPrime), 108 s (loď), 153 s (bazén), 139 s (budova). Formát We Build 3D: vyprávění ve 2. osobě („Ty stavíš X“), ploché low-poly 3D, opakující se kostičkový hrdina v oranžové mikině, tvrdé střihy, smyčka „krok → další krok“, titulky 1–3 slova uprostřed (aktivní slovo žluté), oranžové pilulky s čárou k části objektu, velké onomatopoje („ŤUK!“), čítače a hodiny, konec „Postavil jsi X“. **TimPrime (realistický řez autem, rentgen) jsem nezkoušel**, chce reálné 3D modely, které nemám.

**Jak je to postavené** (jedna `ThreeCanvas` na celou epizodu, vše řízené snímkem Remotionu, žádné `useFrame`, žádné modely ani textury):
- `src/three/World.tsx`: pyramida z 5 525 instancí bloků (25 vrstev, poměr stran jako skutečná 230 : 146,6), bloky „vyskakují“ vrstvu po vrstvě; hladký obklad po plátech; průhledný drátěný obrys z tlustých trámů; rampa, lom, sáňky s tažnými dělníky, polévač písku s mokrým pásem, dav, chléb a pivo; duny, palmy, mraky, obloha se sluncem.
- `src/three/Figure.tsx`: kostičkový hrdina a egyptští dělníci, 8 póz (chůze, tažení, kladivo, jásot …).
- `src/three/camera.ts`: kamera ze JSONu (od–do, nebo orbit), stejná kamera se použije pro promítnutí 3D bodů do 2D překryvů.
- `src/components/Overlay3D.tsx`: pilulky s čárou, onomatopoje, čítače, metr.
- `scripts/build-audio.mjs`: překryvy se navazují na slova (`atWord`) i s SFX; epizoda si volí podkres `bed` (`drone` | `pluck` | `none`); `scripts/stills.mjs` = rychlá kontrola záběrů bez celého renderu.
- JSON scény `kind: "three"` obsahuje kameru, svět (`courses`, `casing`, `ghost`, `props`) a překryvy. Nová epizoda tohoto typu = nový JSON.

**Ověřeno:** `tsc` bez chyb; hlasitost **−14,2 LUFS**, špička −1,4 dBFS; video 51,467 s / audio 51,477 s; 15 záběrů za 51 s (≈17,5 / min podle scénáře), ALE **stejným detektorem střihů naměřeno jen 7,0 / min (práh 0,18) a 2,3 / min (0,25)** proti 17,7–21,9 / min (0,18) a 13,7–20,3 / min (0,25) u referencí. Moje střihy jsou tedy vizuálně **méně kontrastní** (stejná písková paleta před i po střihu), takže působí pomaleji než reference. Dál: víc změny prostředí/barvy mezi záběry (interiér, noc, jiná obloha, detail); render ~4 min (1 544 snímků, Mac); regrese: `ep01` (28,117 s, −14,2 LUFS, HUD beze změny) a `cs-smoke` se zrenderují stejně jako dřív. Záběry jsem prošel na stillech a na contact sheetu hotového MP4 (kontrola rámování, titulky mimo akci, titulky ve spodní třetině do y=1190).

**Fakta ve scénáři** (zdroje: Smithsonian, National Geographic, BBC, Harvard Giza FAQ, Fall et al., PRL 112, 175502, 2014): ~2,3 mil. bloků, průměr ~2,5 t, původní výška 146,6 m, desítky tisíc lidí (Harvard 20–30 tis.), placení chlebem a pivem (ne otroci), mokrý písek snižuje tažnou sílu „skoro dvakrát“ (Fall et al.), tempo „zhruba blok za dvě minuty“ (BBC, odhad), stavba ~20 let, obklad z bílého vápence z Tury. Měděná dláta a rampa jsou ve scénáři **podmíněně** („maybe with copper chisels“, „Scientists still argue about it“), protože zdroje je nepotvrzují jednoznačně. **Měřítko je kreslené:** blok má ~1,4 × 0,9 × 1,4 m (poměr k postavě odpovídá skutečnosti), ale pyramida je zmenšená asi 7× (16 jednotek ≈ 22 m místo 146,6 m, 25 vrstev, **5 525 bloků v modelu**). Číslo 2,3 mil. ukazuje jen čítač, model jich nemá.

**Bezpečnost / instalace:** přidal jsem `three@0.187.0`, `@react-three/fiber@9.8.2`, `@remotion/three@4.0.550`, `@types/three@0.187.0` (pevné verze, `npm install --ignore-scripts`). `vet pmndrs/react-three-fiber` čistý; `vet mrdoob/three.js` se nepodařilo naklonovat (clone failed), proto jsem `vet` pustil na nainstalovaný balíček `three`: bez install hooků, bez obfuskace, IOC sken prošel, bez CVE. Balíčky z tohoto kroku nemají install skripty. `npm audit`: pořád stejných 5 moderate = jedna ReDoS v `semver` uvnitř `@remotion/cli` (dev nástroj, nepřijímám breaking downgrade).

**Omezení (poctivě):**
- **Zvuk jsem neposlouchal.** Hlas je „Liam“ (Eleven v4, vybrán podle popisu, ne poslechem) a podkres `pluck` je procedurální arpeggio, které jsem změřil, ale neslyšel. Může znít levně, případně dej `"bed": "none"`.
- Reference jsou rusky, **tento díl je anglicky** (anglicky). Cizí jazyk = jiné texty, `lang`, hlas.
- Díl má 51 s, reference 74–153 s; šlo mi o formát, ne o délku.
- Hrdina a dělníci jsou z kvádrů, animace jsou jednoduché cykly (kladivo, tažení, jásot). Žádná fyzika (nic se nelepí ani nepadá realisticky).
- Three 0.187 hlásí do logu „PCFSoftShadowMap has been removed“ (použijí se tvrdší stíny PCF), vizuálně v pořádku.
- Remotion licence viz výše, neověřeno.

## 6. Doporučené další kroky

1. Poslechni `ep01.mp4`, `ep02-pyramida.mp4` a vzorky v `out/auditions/` a řekni, jaký hlas chceš (případně zkusíme emoční tagy v4).
2. Napiš delší epizodu (25–35 scén) a vyber další téma „How to build X“ (3D pipeline je hotová, nové téma = nový svět/rekvizity).
3. Rozšiř knihovnu postav (víc póz, výrazů, rekvizit) a přepiš pár epizod stejným generátorem.
4. Teprve potom zvaž oficiální Remotion skills (`npx remotion skills add`) a repo hassancs91 jako zdroj vzorů. Jedna věc ke skillům: stránka sama upozorňuje na úklid ve `~/.claude/skills`, takže nic nepřidávám bez tvého souhlasu.
