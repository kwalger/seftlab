// Joins the generated source data (names + hierarchy from BodyParts3D) with the terms file
// (Arabic / Latin from Wikidata, or from expert review) into typed structure records.
// To add or correct an Arabic term, edit data/<system>.terms.json — see README.md.

import skeletonSource from './data/skeleton.source.json';
import skeletonTerms from './data/skeleton.terms.json';
import cardiovascularSource from './data/cardiovascular.source.json';
import cardiovascularTerms from './data/cardiovascular.terms.json';
import musclesSource from './data/muscles.source.json';
import musclesTerms from './data/muscles.terms.json';
import type {
  AnatomyStructure,
  AnatomySystemId,
  AnatomySystemInfo,
  ArabicTermSource,
  BodySide,
  ReviewStatus,
} from './types';

export const ANATOMY_SYSTEMS: AnatomySystemInfo[] = [
  { id: 'skeleton', labelAr: 'الجهاز الهيكلي', labelEn: 'Skeletal system', color: '#E8DFCC', glb: '/anatomy/skeleton.glb', glbLite: '/anatomy/skeleton-lite.glb', sizeMb: 1.8 },
  { id: 'muscles', labelAr: 'الجهاز العضلي', labelEn: 'Muscular system', color: '#C2564B', glb: '/anatomy/muscles.glb', glbLite: '/anatomy/muscles-lite.glb', sizeMb: 3 },
  { id: 'cardiovascular', labelAr: 'الجهاز القلبي الوعائي', labelEn: 'Cardiovascular system', color: '#B3263A', glb: '/anatomy/cardiovascular.glb', glbLite: '/anatomy/cardiovascular-lite.glb', sizeMb: 3.2 },
  { id: 'nervous', labelAr: 'الجهاز العصبي', labelEn: 'Nervous system', color: '#E6C34A', glb: null, glbLite: null, sizeMb: null },
  { id: 'respiratory', labelAr: 'الجهاز التنفسي', labelEn: 'Respiratory system', color: '#E89AA8', glb: null, glbLite: null, sizeMb: null },
  { id: 'digestive', labelAr: 'الجهاز الهضمي', labelEn: 'Digestive system', color: '#C98A5A', glb: null, glbLite: null, sizeMb: null },
  { id: 'urogenital', labelAr: 'الجهاز البولي والتناسلي', labelEn: 'Urinary & reproductive', color: '#8E7CC3', glb: null, glbLite: null, sizeMb: null },
  { id: 'skin', labelAr: 'الجلد', labelEn: 'Skin', color: '#D9B49A', glb: null, glbLite: null, sizeMb: null },
];

interface SourceRecord {
  id: string;
  meshName: string | null;
  sourceFiles: string[];
  nameEn: string;
  parentId: string | null;
  sourceTree: string;
}

interface SourceFile {
  system: string;
  source: { dataset: string; license: string; licenseUrl: string };
  structures: SourceRecord[];
}

interface TermRecord {
  nameAr: string | null;
  nameLatin: string | null;
  descriptionAr: string | null;
  descriptionEn: string | null;
  wikidata: string | null;
  arSource: string | null;
  reviewStatus: string;
}

/** Wikidata sometimes adds a disambiguator, e.g. "فك سفلي (إنسان)". Drop it for display. */
export function cleanArabicLabel(label: string | null): string | null {
  if (!label) return null;
  const cleaned = label.replace(/\s*\([^)]*\)\s*$/, '').trim();
  return cleaned || null;
}

export function sideFromEnglishName(nameEn: string): BodySide | null {
  if (/\bleft\b/i.test(nameEn)) return 'left';
  if (/\bright\b/i.test(nameEn)) return 'right';
  return null;
}

/**
 * Compose an Arabic name for a left/right structure from its parent's Arabic term.
 * Always marked needs_expert_review: the gender/definiteness rule here is a heuristic.
 *   definite term ("عظم الفخذ")  -> "عظم الفخذ الأيسر"
 *   indefinite term ("ترقوة")    -> "ترقوة يسرى"
 */
export function deriveSidedArabic(parentAr: string, side: BodySide): string {
  const words = parentAr.trim().split(/\s+/);
  const feminine = /[ةى]$/.test(words[0]);
  const definite = words.some((w) => w.startsWith('ال'));
  const adjective =
    side === 'left'
      ? feminine ? 'يسرى' : 'أيسر'
      : feminine ? 'يمنى' : 'أيمن';
  return `${parentAr} ${definite ? `ال${adjective}` : adjective}`;
}

function buildSystem(system: AnatomySystemId, file: SourceFile, terms: Record<string, TermRecord>): AnatomyStructure[] {
  const byId = new Map(file.structures.map((s) => [s.id, s]));
  const ancestorsOf = (id: string): SourceRecord[] => {
    const out: SourceRecord[] = [];
    const seen = new Set<string>();
    let cur = byId.get(id)?.parentId ? byId.get(byId.get(id)!.parentId!) : undefined;
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      out.push(cur);
      cur = cur.parentId ? byId.get(cur.parentId) : undefined;
    }
    return out;
  };

  return file.structures.map((s) => {
    const t = terms[s.id];
    const side = sideFromEnglishName(s.nameEn);
    let nameAr = cleanArabicLabel(t?.nameAr ?? null);
    let arSource: ArabicTermSource | null = nameAr ? ((t?.arSource as ArabicTermSource) ?? 'wikidata') : null;
    if (!nameAr && side && s.parentId) {
      const parentAr = cleanArabicLabel(terms[s.parentId]?.nameAr ?? null);
      if (parentAr) {
        nameAr = deriveSidedArabic(parentAr, side);
        arSource = 'derived';
      }
    }
    const reviewStatus: ReviewStatus =
      t?.reviewStatus === 'expert_reviewed' && arSource !== 'derived' ? 'expert_reviewed' : 'needs_expert_review';

    return {
      id: s.id,
      meshName: s.meshName,
      sourceFiles: s.sourceFiles,
      nameEn: s.nameEn,
      nameAr,
      nameLatin: t?.nameLatin ?? null,
      system,
      parentId: s.parentId,
      descriptionEn: t?.descriptionEn ?? null,
      descriptionAr: t?.descriptionAr ?? null,
      side,
      tags: ancestorsOf(s.id).map((a) => a.nameEn),
      arSource,
      reviewStatus,
      source: {
        dataset: file.source.dataset,
        tree: s.sourceTree,
        license: file.source.license,
        licenseUrl: file.source.licenseUrl,
        wikidata: t?.wikidata ?? null,
      },
    };
  });
}

export const ANATOMY_STRUCTURES: AnatomyStructure[] = [
  ...buildSystem('skeleton', skeletonSource as SourceFile, skeletonTerms as Record<string, TermRecord>),
  ...buildSystem('cardiovascular', cardiovascularSource as SourceFile, cardiovascularTerms as Record<string, TermRecord>),
  ...buildSystem('muscles', musclesSource as SourceFile, musclesTerms as Record<string, TermRecord>),
];

export const STRUCTURE_BY_ID = new Map(ANATOMY_STRUCTURES.map((s) => [s.id, s]));
export const STRUCTURE_BY_MESH = new Map(
  ANATOMY_STRUCTURES.filter((s) => s.meshName).map((s) => [s.meshName as string, s])
);

export function childrenOf(id: string): AnatomyStructure[] {
  return ANATOMY_STRUCTURES.filter((s) => s.parentId === id);
}

/** Every structure that has a mesh at or under `id` (the structure itself included). */
export function meshDescendants(id: string): AnatomyStructure[] {
  const out: AnatomyStructure[] = [];
  const stack = [id];
  const seen = new Set<string>();
  while (stack.length) {
    const cur = stack.pop()!;
    if (seen.has(cur)) continue;
    seen.add(cur);
    const s = STRUCTURE_BY_ID.get(cur);
    if (s?.meshName) out.push(s);
    for (const c of childrenOf(cur)) stack.push(c.id);
  }
  return out;
}

/** The left/right counterpart of a sided structure, found through the shared parent. */
export function counterpartOf(s: AnatomyStructure): AnatomyStructure | null {
  if (!s.side || !s.parentId) return null;
  const want = s.side === 'left' ? 'right' : 'left';
  return childrenOf(s.parentId).find((c) => c.side === want) ?? null;
}
