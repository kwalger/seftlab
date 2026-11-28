# Anatomy Lab (المختبر التشريحي)

Interactive 3D anatomy explorer at `/lab/anatomy`. Everything runs in the browser: rendering,
search and quizzes. There are no API keys or paid services, and no server work per visit.

## Layout

| Path | What |
| --- | --- |
| `app/lab/anatomy/` | Route (public, wrapped in `StudentShell`) |
| `app/credits/page.tsx` | Attribution and licenses page |
| `components/labs/anatomy/anatomy-lab.tsx` | Page UI: header, education notice, toolbar, system toggles, side panel |
| `components/labs/anatomy/anatomy-viewer.tsx` | three.js scene (react-three-fiber + drei), loaded with `next/dynamic` `ssr:false` |
| `components/labs/anatomy/info-panel.tsx`, `structure-search.tsx` | Info panel and ARIA combobox search |
| `components/labs/anatomy/quiz-panel.tsx` | Identify (choices / typed) and Locate quiz UI |
| `lib/labs/anatomy/quiz.ts` | Pure quiz logic: rounds, distractors, typed-answer checking, mastery XP |
| `lib/labs/anatomy/store.ts` | Local progress (localStorage): mastered structures per mode, per-structure attempt stats |
| `lib/labs/anatomy/sync.ts` | Idempotent save of mastery XP to the Firestore profile |
| `lib/labs/anatomy/types.ts` | `AnatomyStructure`, `AnatomySystemId`, `ReviewStatus` |
| `lib/labs/anatomy/structures.ts` | Joins source data with terms; hierarchy helpers |
| `lib/labs/anatomy/search.ts` | Arabic-aware search (diacritics, alef/ya/ta-marbuta folding, `ال` stripping) |
| `lib/labs/anatomy/data/<system>.source.json` | **Generated.** Names, ids and parents copied from BodyParts3D. Do not edit by hand. |
| `lib/labs/anatomy/data/<system>.terms.json` | Arabic/Latin terms and short descriptions. Experts edit this file. |
| `public/anatomy/*.glb`, `public/anatomy/LICENSES.md` | Compressed meshes and their license notice |
| `scripts/anatomy/` | Offline pipeline (its own `package.json`, not part of the app bundle) |

## Data sources and licenses

- **Meshes, English names, FMA ids, hierarchy:** BodyParts3D 4.0 by DBCLS, **CC BY 4.0** (no share-alike).
  Required notice: "BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International".
  It appears on `/credits`, in `public/anatomy/LICENSES.md`, and in the GLB `asset.copyright` field.
- **Arabic/Latin labels, descriptions:** Wikidata (CC0), matched by FMA id (property P1402), never by English text.
- Nothing comes from commercial anatomy products.

The hierarchy comes from the tree that brought each concept in: **IS-A** for bones, muscles, arteries and veins
(e.g. Left femur → femur → long bone → bone organ), and **PART-OF** for the heart.
The PART-OF tree in the release is missing the limb bones under "skeletal system", so it is not used for the skeleton.

## Asset pipeline

Requires Node 20+. The raw dataset is large and stays outside the repo.

1. Download from https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html:
   `partof_BP3D_4.0_obj_99.zip` (62 MB), `isa_BP3D_4.0_obj_99.zip` (136 MB), and the six tables
   `{isa,partof}_parts_list_e.txt`, `{isa,partof}_inclusion_relation_list.txt`, `{isa,partof}_element_parts.txt`.
   Extract both zips.
2. `cd scripts/anatomy && npm install`
3. For each system, in this order: skeleton, cardiovascular, muscles:
   `node --max-old-space-size=8192 build-bp3d.mjs --system <id> --lists <dir with the .txt files> --obj <partof dir>,<isa dir>`
   (on Windows Git Bash, pass Windows paths, e.g. via `cygpath -w`, because the comma-joined value is not converted).
   This writes `public/anatomy/<id>.glb`, `<id>-lite.glb` and `lib/labs/anatomy/data/<id>.source.json`.
   The order matters: a file already used by an earlier system is skipped, so no mesh belongs to two systems.
4. `node fetch-terms.mjs --system skeleton` refreshes `skeleton.terms.json` from Wikidata.
   Entries marked `"reviewStatus": "expert_reviewed"` are never overwritten.
5. `npx tsx --test lib/labs/anatomy/anatomy.test.ts`

What the build does: picks the element files under the system's roots (see `SYSTEMS` in the script),
merges each concept's files into one mesh named by its FMA id, converts mm/Z-up to m/Y-up,
then runs weld (positions only) → meshopt simplify → smooth normals → quantize → `EXT_meshopt_compression`.
Source normals are dropped before welding because they split vertices and block simplification.
`scripts/anatomy/body-offset.json` freezes the whole-body placement so later systems line up with the skeleton.
Meshopt decoding in the browser uses the decoder bundled with three-stdlib, so there are no CDN calls.

### Adding a body system

1. Add an entry to `SYSTEMS` in `scripts/anatomy/build-bp3d.mjs` with its IS-A root concept id
   (look it up in `isa_parts_list_e.txt`) and simplification ratios.
2. Build it and fetch its terms (steps 3–4 above).
3. In `structures.ts`, import the two JSON files, add `buildSystem('<id>', …)` to `ANATOMY_STRUCTURES`,
   and set `glb`, `glbLite`, `sizeMb` on the system in `ANATOMY_SYSTEMS`.
4. Run the tests: they check ids, parents, systems, licenses and that the GLB files exist.

### Adding a single structure

Structures come from the dataset only. If one is missing, check whether its element file is in the archive
(the build prints `missingFiles`, recorded in the source JSON). Don't add structures by hand.

## Arabic terms and expert review

`data/<system>.terms.json` maps each FMA id to:

```json
{ "nameAr": "…", "nameLatin": "…", "descriptionAr": "…", "descriptionEn": "…",
  "wikidata": "Q…", "arSource": "wikidata" | "expert", "reviewStatus": "needs_expert_review" | "expert_reviewed" }
```

- Every Arabic label starts as `needs_expert_review`, and the UI shows a notice on it.
- Left/right structures without their own Wikidata label get a name **derived** at runtime from the parent term
  plus a side (e.g. `عظم الفخذ` → `عظم الفخذ الأيسر`). Derived names always stay `needs_expert_review`.
  To fix one, add an explicit `nameAr` for that id with `"arSource": "expert"`.
- To confirm or correct a term, set `nameAr`, `"arSource": "expert"` and `"reviewStatus": "expert_reviewed"`.
  A reference such as the WHO Unified Medical Dictionary is recommended. Note the reviewer in the commit message.
- Structures with no Arabic term show the English name plus a "no documented Arabic term yet" note. Never fill a gap with a guess.

## Explore tools

- System toggles: each system downloads the first time it is switched on, then stays in memory.
- Peel layers: hides systems from the outside in (muscles → cardiovascular → skeleton).
- Cross-section: one clipping plane (sagittal X, axial Y, coronal Z) with position and flip. Clicks ignore
  geometry that has been cut away. Cut meshes render double-sided so their insides show.

## Quizzes and XP

- Modes: Identify with 4 choices (+2 XP), Identify typed (+4 XP), Locate by clicking (+3 XP).
  A round has 10 questions from one system. Unmastered structures come first.
- Distractors prefer structures that share ancestors with the answer. In Arabic, options never mix Arabic
  and English names, since the odd one out would give the answer away.
- Typed answers accept Arabic, English or Latin after normalization (diacritics, hamza forms, ta marbuta,
  the article `ال`), with one typo allowed for names of 6+ characters. A typo never flips left/right.
- **Mastery XP:** a structure earns XP once per mode, the first time it is answered correctly.
  Repeating rounds cannot farm points. Hover names are hidden during a quiz.
- Saving: `awardLabXp('anatomy', xp)` updates the local profile. `saveAnatomyMastery()` writes
  `labXp.anatomy`, `totalXp` (both with `increment`) and `labProgress.anatomy.mastered.<mode>.<FMA id>` to
  `users/{uid}`. Firestore decides what counts as new, so XP cannot double-count across devices.
- Profile: `LabId` now includes `'anatomy'`. The "التشريح البشري (Anatomy)" skill bar shows only once
  `labXp.anatomy > 0`, so students who never used the lab don't see an unearned "beginner 20%" bar.
  The radar chart and overall competency still use only the four business labs.
- Every answer (correct or not) is recorded locally in `stats` for the phase 3 spaced-repetition review.

## Performance (measured on the dev server)

| File | Size on disk | Over the wire (gzip) | Triangles |
| --- | --- | --- | --- |
| `skeleton.glb` (desktop, loaded first) | 1.79 MB | ~1.26 MB | 299,192 |
| `skeleton-lite.glb` (phones, low memory, narrow screens) | 0.75 MB | ~0.5 MB | 92,860 |
| `cardiovascular.glb` / `-lite` (on demand) | 3.18 / 1.53 MB | ~2.0 MB / — | 495,123 / 160,565 |
| `muscles.glb` / `-lite` (on demand) | 2.64 / 0.93 MB | ~1.85 MB / — | 448,236 / 107,288 |

First view downloads only the skeleton. All three systems together: ~7.6 MB desktop, ~3.2 MB lite.

- `frameloop="demand"`: the GPU idles unless the camera moves or the selection changes.
- Materials are 3 shared instances per system. Geometries and materials are disposed, and the GLTF cache cleared, on unmount.
- When WebGL is unavailable or the model fails to load, a text fallback appears. Search and the info panel keep working.
- Known gaps: no BVH acceleration for raycasting (hover runs plain raycasts on ~300k triangles), and no LOD switching
  inside a session. FPS has not been measured on a real phone yet.

## Disclaimer

For education only, not medical advice. The meshes come from one adult male model.
