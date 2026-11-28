// In-browser search over structure names (Arabic, English, Latin). No server calls.

import type { AnatomyStructure } from './types';

/** Fold Arabic spelling variants and strip diacritics/tatweel so "الترقوه" finds "الترقوة". */
export function normalizeArabic(text: string): string {
  return text
    .replace(/[ً-ٰٟـ]/g, '') // harakat, superscript alef, tatweel
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي');
}

export function normalizeQuery(text: string): string {
  return normalizeArabic(text.toLowerCase()).replace(/\s+/g, ' ').trim();
}

/** Arabic words with the definite article removed, so "فخذ" matches "عظم الفخذ". */
function arabicTokens(text: string): string[] {
  return text.split(' ').map((w) => w.replace(/^(وال|بال|لل|ال)/, ''));
}

export interface SearchHit {
  structure: AnatomyStructure;
  score: number;
  matched: 'ar' | 'en' | 'latin';
}

function scoreField(field: string | null, query: string): number {
  if (!field) return 0;
  const f = normalizeQuery(field);
  if (f === query) return 100;
  if (f.startsWith(query)) return 80;
  const words = f.split(' ');
  if (words.some((w) => w.startsWith(query))) return 60;
  const qTokens = arabicTokens(query).filter(Boolean);
  const fTokens = arabicTokens(f);
  if (qTokens.length && qTokens.every((q) => fTokens.some((w) => w.startsWith(q)))) return 50;
  if (f.includes(query)) return 30;
  return 0;
}

/**
 * Rank structures for a query. Structures with a mesh come first on ties so the camera
 * has something to focus on. Shorter names win ties ("femur" before "left femur").
 */
export function searchStructures(
  structures: AnatomyStructure[],
  rawQuery: string,
  limit = 8
): SearchHit[] {
  const query = normalizeQuery(rawQuery);
  if (!query) return [];
  const hits: SearchHit[] = [];
  for (const s of structures) {
    const ar = scoreField(s.nameAr, query);
    const en = scoreField(s.nameEn, query);
    const la = scoreField(s.nameLatin, query);
    const best = Math.max(ar, en, la);
    if (best === 0) continue;
    hits.push({
      structure: s,
      score: best + (s.meshName ? 5 : 0),
      matched: best === ar ? 'ar' : best === en ? 'en' : 'latin',
    });
  }
  return hits
    .sort((a, b) => b.score - a.score || a.structure.nameEn.length - b.structure.nameEn.length)
    .slice(0, limit);
}
