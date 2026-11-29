// Shared types for the anatomy lab. Rendering code never owns anatomy facts:
// names, ids and hierarchy come from data/body.source.json, terms from data/body.terms.json.
// The 3D shapes themselves are generated in code (./procedural) and are illustrative only.

export type AnatomySystemId =
  | 'skeleton'
  | 'muscles'
  | 'cardiovascular'
  | 'nervous'
  | 'respiratory'
  | 'digestive'
  | 'urogenital'
  | 'skin';

export type ReviewStatus = 'needs_expert_review' | 'expert_reviewed';

/** Where the Arabic name came from. */
export type ArabicTermSource =
  | 'wikidata' // label on the Wikidata item that carries this FMA id
  | 'derived' // composed by the lab from the parent's Arabic term plus a side (left/right)
  | 'expert'; // entered or confirmed by a reviewer

export type BodySide = 'left' | 'right';

export interface AnatomyStructure {
  /**
   * FMA concept id, e.g. "FMA24474". A left/right structure whose side has no FMA concept of its
   * own uses the generic concept plus a suffix, e.g. "FMA32521-R" (right deltoid).
   */
  id: string;
  /** Catalog key used by the geometry code, e.g. "femur.R". */
  key: string;
  /** Mesh name in the scene (equal to `id`), or null for grouping concepts with no mesh. */
  meshName: string | null;
  nameEn: string;
  nameAr: string | null;
  nameLatin: string | null;
  system: AnatomySystemId;
  parentId: string | null;
  descriptionEn: string | null;
  descriptionAr: string | null;
  side: BodySide | null;
  tags: string[];
  arSource: ArabicTermSource | null;
  reviewStatus: ReviewStatus;
  /** Who confirmed or corrected the Arabic name, and when (YYYY-MM-DD). Only for expert_reviewed. */
  review: { by: string; at: string | null } | null;
  source: {
    /** Where the id and English name come from, e.g. "BodyParts3D 4.0 parts list" or "Wikidata Q130243". */
    names: string;
    /** True when the English name was composed by the lab (generic concept + side). */
    nameDerived: boolean;
    license: string;
    licenseUrl: string;
    wikidata: string | null;
  };
}

export interface AnatomySystemInfo {
  id: AnatomySystemId;
  labelAr: string;
  labelEn: string;
  color: string;
  /** False while the system has no generated geometry yet. */
  available: boolean;
}
