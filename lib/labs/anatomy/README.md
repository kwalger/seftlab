# Anatomy Lab (المختبر التشريحي)

Interactive 3D anatomy explorer at `/lab/anatomy`. Everything runs in the browser: the body is
**generated in code on the user's device**, and search and quizzes run locally. There are no mesh
files, API keys or paid services, and no server work per visit.

## Layout

| Path | What |
| --- | --- |
| `app/lab/anatomy/` | Route (public, wrapped in `StudentShell`) |
| `app/credits/page.tsx` | Attribution and licenses page |
| `components/labs/anatomy/anatomy-lab.tsx` | Page UI: header, education notice, toolbar, system toggles, side panel |
| `components/labs/anatomy/anatomy-viewer.tsx` | three.js scene (react-three-fiber + drei), loaded with `next/dynamic` `ssr:false` |
| `components/labs/anatomy/viewer-types.ts` | Viewer types/constants the page may import (no three.js) |
| `components/labs/anatomy/info-panel.tsx`, `structure-search.tsx` | Info panel and ARIA combobox search |
| `components/labs/anatomy/quiz-panel.tsx` | Quiz UI: Identify (choices / typed), Locate, Labeling, Review |
| `components/labs/anatomy/label-board.tsx` | Labeling board: name chips, numbered pins, grading |
| `lib/labs/anatomy/procedural/geometry.ts` | Geometry toolkit: tubes, (super)ellipsoids, thin shells over surfaces |
| `lib/labs/anatomy/procedural/recipes.ts` | One recipe per catalog key: shape, position and colour |
| `lib/labs/anatomy/procedural/index.ts` | `buildSystemGeometry(system)` → meshes named by structure id |
| `lib/labs/anatomy/data/body.source.json` | **Generated.** FMA ids, English names, systems, hierarchy. Do not edit by hand. |
| `lib/labs/anatomy/data/body.terms.json` | Arabic/Latin terms and short descriptions. Experts edit this file. |
| `lib/labs/anatomy/structures.ts` | Joins catalog + terms; hierarchy helpers |
| `lib/labs/anatomy/search.ts`, `quiz.ts`, `store.ts`, `sync.ts` | Search, quiz logic, local progress, Firestore mastery save |
| `lib/labs/anatomy/review.ts` | Spaced-repetition schedule (Leitner boxes) for missed structures |
| `lib/labs/anatomy/term-review.ts`, `scripts/anatomy/review-terms.ts` | Expert review of Arabic terms: CSV export / checked import |
| `scripts/anatomy/` | Offline catalog tools (plain Node 20+, no dependencies) |

## What is real data and what is illustration

- **Names and ids are data.** Every structure is an FMA concept. Ids and English names are copied from
  the BodyParts3D 4.0 parts lists (DBCLS, **CC BY 4.0**), or from Wikidata (CC0, property P1402) for the
  17 concepts those lists lack (e.g. deltoid, larynx, coccyx). Arabic/Latin terms come from Wikidata,
  matched by FMA id, never by English text.
- **Left/right.** When the dataset has its own sided concept ("right femur" → FMA24474) it is used. When
  it does not, the id is the generic concept plus `-R`/`-L` (e.g. `FMA32521-R`, right deltoid), the
  English name is composed, and `source.nameDerived` is true. Its Arabic name is derived from the
  parent term and always stays `needs_expert_review`.
- **Shapes are illustration.** The geometry is written by hand in `recipes.ts` from simple shapes
  (tubes along curves, deformed ellipsoids, thin slabs over a torso or skull surface), with
  proportions of a generic adult of about 1.76 m. It is not taken or traced from any dataset or
  product, and it is not anatomically exact. The UI and `/credits` say so.
- No BodyParts3D mesh is used any more. The attribution stays because the names and ids come from it.

## Coordinate system

Metres, Y up, feet at y = 0, the body faces +Z, and the **patient's right is at −X** (seen from the
front). Paired recipes are written for the right side and mirrored with `s = -1 | 1`. The test suite
checks that every right structure sits at x < 0 and every left one at x > 0, and that all geometry
stays inside the viewer's `BODY_RANGE`.

## Changing the catalog

1. Edit `scripts/anatomy/body-catalog.mjs` (key, exact English concept name, system, parent, `sided`).
   Add `wd: '<English Wikidata label>'` only if the name is missing from the parts lists.
2. Download the parts lists `isa_parts_list_e.txt` and `partof_parts_list_e.txt` from
   https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html (small text files; no meshes needed).
3. `node scripts/anatomy/build-catalog.mjs --lists <dir>` writes `body.source.json`. It stops if a name
   resolves nowhere or to more than one FMA id. Nothing is guessed.
4. `node scripts/anatomy/fetch-terms.mjs` refreshes `body.terms.json` from Wikidata. Entries marked
   `"reviewStatus": "expert_reviewed"` are never overwritten.
5. Add a recipe for every new mesh key in `procedural/recipes.ts`.
6. `npx tsx --test lib/labs/anatomy/*.test.ts` (fails if a mesh has no recipe or a shape is out of range).

## Arabic terms and expert review

`data/body.terms.json` maps each FMA id to:

```json
{ "nameAr": "…", "nameLatin": "…", "descriptionAr": "…", "descriptionEn": "…",
  "wikidata": "Q…", "arSource": "wikidata" | "expert", "reviewStatus": "needs_expert_review" | "expert_reviewed" }
```

- Every Arabic label starts as `needs_expert_review`, and the UI shows a notice on it.
- A reviewed entry also has `"arSource": "expert"`, `"reviewedBy"`, `"reviewedAt"` (YYYY-MM-DD) and optionally
  `"reviewNote"`. The info panel then shows "reviewed by an expert: <name> · <date>" instead of the notice.
- `fetch-terms.mjs` never overwrites reviewed entries (including those under derived `FMA…-R` ids).

### Review workflow (for a doctor or anatomy lecturer; no coding needed)

1. A maintainer exports a sheet, for everything or one system at a time:

   ```sh
   npx -y tsx scripts/anatomy/review-terms.ts export --out skeleton-review.csv --system skeleton
   ```

   One row per structure still awaiting review (`--all` adds reviewed ones). The file is UTF-8 with a BOM,
   so Arabic shows correctly in Excel, Google Sheets or LibreOffice.
2. The reviewer fills three columns per row they check, and leaves other rows blank:
   - `decision`: `approve` / `موافق` (the name in `current_ar` is right) or `correct` / `تصحيح`.
   - `corrected_ar`: the right Arabic name, only with `correct`. Also used for rows with no Arabic name yet.
   - `reviewer`: their name as it should appear in the lab (e.g. "د. فلان الفلاني"). `notes` is optional.
   Columns `id`, `name_en`, `name_latin` and `ar_source` (wikidata / derived / none) are for context.
3. The maintainer checks the sheet (dry run), then writes it:

   ```sh
   npx -y tsx scripts/anatomy/review-terms.ts import skeleton-review.csv
   npx -y tsx scripts/anatomy/review-terms.ts import skeleton-review.csv --write
   ```

   Nothing is written if any row has a problem: unknown id, missing reviewer, a corrected name with
   Latin letters or digits, an id listed twice, or a `current_ar` that no longer matches the lab (the
   terms changed after export; export a fresh sheet). Each problem is printed with its sheet line.
4. Run the tests, then commit `body.terms.json` with the reviewer named in the commit message.
   The test suite checks that every reviewed entry names a reviewer and a date.
- Structures with no Arabic term show the English name plus a "no documented Arabic term yet" note
  (currently e.g. the numbered vertebrae and ribs, the lungs). Never fill a gap with a guess.

## Explore tools

- Systems: skin, muscles, skeleton, heart and vessels (arteries red, veins blue), respiratory, digestive,
  urinary and nervous. The first view shows the skeleton with the organs; skin and muscles start off.
- The first view is built one system at a time (skeleton first, then the next system on the following
  frame once the previous one is ready), so the page never freezes for the whole body at once.
  A system's geometry is generated the first time it is shown, then stays in memory.
- Peel layers hides systems from the outside in: skin → muscles → skeleton → vessels → organs.
- Cross-section: one clipping plane (sagittal X, axial Y, coronal Z) with position and flip. Clicks ignore
  geometry that has been cut away. Cut meshes render double-sided so their insides show.

## Quizzes and XP

- Modes: Identify with 4 choices (+2 XP), Identify typed (+4 XP), Locate by clicking (+3 XP),
  Labeling (+2 XP). A round has up to 10 questions from one system. Unmastered structures come first.
- **Labeling:** numbered pins (drei `Html`) sit on 5 structures; each name chip is dragged onto a pin,
  or tapped and then a pin is tapped (works with touch and keyboard; the panel also lists the pins).
  Boards prefer structures under different parents, so pins rarely overlap. Each pin is one answer.
- **Review mistakes (no XP):** every missed structure enters a Leitner schedule stored with local progress
  (`stats[id].box`, `dueAt`). A miss resets to box 0 (due now); a correct answer moves up one box with
  intervals of 1, 3, 7 and 16 days; box 5 leaves the queue. Review rounds are "identify with choices",
  up to 10 due structures across systems, with distractors from each structure's own system. Progress
  saved before the schedule existed counts as due.
- The task for the current question is also shown over the model (`aria-live`), so it stays visible on
  small screens where the panel sits below the model.
- Distractors prefer structures that share ancestors with the answer. In Arabic, options never mix Arabic
  and English names.
- Typed answers accept Arabic, English or Latin after normalization, with one typo allowed for names of
  6+ characters. A typo never flips left/right.
- **Mastery XP:** a structure earns XP once per mode. `saveAnatomyMastery()` writes `labXp.anatomy`,
  `totalXp` and `labProgress.anatomy.mastered.<mode>.<id>` to `users/{uid}`; Firestore decides what is new.
  Progress from the previous (BodyParts3D) version is kept for ids that still exist; mastered ids that
  no longer exist are simply never asked again.

## Performance (measured in Node with the test suite)

| System | Meshes | Triangles |
| --- | --- | --- |
| Skeleton | 135 | ~79k |
| Muscles | 47 | ~38k |
| Heart and vessels | 54 | ~23k |
| Respiratory / digestive / urinary / nervous | 34 | ~19k |
| Skin | 1 | ~19k |
| **Whole body** | **271** | **~178k** |

- Download: 0 bytes of mesh data; the shapes ship as code. three.js, react-three-fiber, drei, the
  recipes and the procedural code ship in one lazily loaded chunk (production build: ~263 KB gzipped, 983 KB raw), fetched only after the page has hydrated. The catalog and terms are a separate ~18 KB gzipped chunk used by search and the info panel.
- The page must never import a *value* from `anatomy-viewer.tsx` (that pulls three.js into the first
  load). Shared types and constants live in `viewer-types.ts`; `perf.test.ts` fails on a value import.
- Geometry is built in slices of about 8 ms (`buildSystemGeometryAsync`) with a yield to the browser
  between slices, one system after another (skeleton first). Measured in the dev server on a desktop:
  skeleton 135 meshes in about 175 ms of work over 20 slices; the default view (6 systems) is complete
  about 0.45 s after the skeleton starts. The longest single block is one large mesh (skin, ~20 ms).
- Each build is recorded with the User Timing API as `anatomy:build:<system>` (detail: meshes,
  slices, workMs). In DevTools → Performance, or in the console:
  `performance.getEntriesByType('measure').filter(m => m.name.startsWith('anatomy'))`.
- `frameloop="demand"`: the GPU idles unless the camera moves or the selection changes.
- One shared material per colour per system; geometries and materials are disposed on unmount.
- When WebGL is unavailable, a text fallback appears. Search and the info panel keep working.
- Not measured yet: build time and FPS on a real phone (expect several times the desktop numbers; the
  slicing keeps the page responsive meanwhile), and load timings with the tab in the foreground.

## Disclaimer

For education only, not medical advice. The 3D body is a simplified illustration generated in code.
