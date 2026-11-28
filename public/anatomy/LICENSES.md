# Licenses for files in /public/anatomy

## skeleton*.glb, cardiovascular*.glb, muscles*.glb

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

- Source: BodyParts3D 4.0 (release dated 2025-02-27), files `partof_BP3D_4.0_obj_99.zip` and `isa_BP3D_4.0_obj_99.zip`
  https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html
- Licensor: The Database Center for Life Science (DBCLS)
- License: Creative Commons Attribution 4.0 International (CC BY 4.0)
  https://creativecommons.org/licenses/by/4.0/legalcode.en
- License page of the dataset: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html

### Changes made by SEFT Lab

- Selected element files per system:
  skeleton = IS-A "bone organ" (FMA5018);
  cardiovascular = PART-OF "heart" (FMA7088) + IS-A "artery" (FMA50720) + IS-A "vein" (FMA50723);
  muscles = IS-A "muscle organ" (FMA5022). A file used by an earlier system is not repeated.
- Merged the element files of each concept into one mesh, named by its FMA concept id.
  Files with no concept id in their header were left out (listed in the source JSON).
- Converted millimetres to metres and Z-up to Y-up; moved the model so the feet rest at y = 0.
- Simplified the meshes (meshoptimizer), recomputed smooth normals, quantized vertex data,
  and compressed with EXT_meshopt_compression. `*-lite.glb` files are more strongly simplified copies for phones.
- No anatomical names or ids were changed. The build script is `scripts/anatomy/build-bp3d.mjs`.

CC BY 4.0 does not require derived files to use the same license (no share-alike). It does
require this attribution and a note of the changes wherever the files are redistributed.
The dataset license page also asks users to contact the licensor about any part the license does not cover.

## Terms (lib/labs/anatomy/data/*.terms.json)

Arabic and Latin labels and short descriptions come from Wikidata (https://www.wikidata.org/),
released under CC0 1.0. Arabic labels composed by the lab (left/right forms) are marked
`derived`. Every Arabic label is marked `needs_expert_review` until a reviewer confirms it.
