// Shared types for the anatomy lab. Rendering code never owns anatomy facts:
// names, hierarchy and terms all come from the data files in ./data.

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
  /** FMA concept id, e.g. "FMA24474". Stable across releases. */
  id: string;
  /** Node name inside the GLB, or null for grouping concepts with no mesh of their own. */
  meshName: string | null;
  /** BodyParts3D element files merged into this mesh. */
  sourceFiles: string[];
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
  source: {
    dataset: string;
    tree: string;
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
  /** Full-detail GLB for desktop, and a lighter one for phones. Null until the system is built. */
  glb: string | null;
  glbLite: string | null;
  /** Approximate download size in MB, shown before loading. */
  sizeMb: number | null;
}
