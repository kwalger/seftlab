// Expert review of Arabic terms, as plain data in and out (no file system), so it can be unit-tested.
// scripts/anatomy/review-terms.ts does the file I/O:
//   export: structures -> CSV sheet a reviewer fills in (Excel / Google Sheets / LibreOffice)
//   import: filled CSV -> updated data/body.terms.json, with every row checked before anything is written
//
// A reviewer can only approve the Arabic name the lab shows now, or replace it. Nothing is accepted
// without a reviewer name, and a row exported before the terms changed is rejected instead of guessed.

import type { AnatomyStructure } from './types';

export interface TermRecord {
  nameAr: string | null;
  nameLatin: string | null;
  descriptionAr: string | null;
  descriptionEn: string | null;
  wikidata: string | null;
  arSource: string | null;
  reviewStatus: string;
  /** Set by an expert review import. */
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export type TermsFile = Record<string, TermRecord>;

export const REVIEW_COLUMNS = [
  'id',
  'system',
  'name_en',
  'name_latin',
  'current_ar',
  'ar_source',
  'status',
  'decision',
  'corrected_ar',
  'reviewer',
  'notes',
] as const;

export type ReviewRow = Record<(typeof REVIEW_COLUMNS)[number], string>;

// ------------------------------------------------------------------ CSV (RFC 4180)

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** CSV text with a UTF-8 BOM, so Excel shows Arabic correctly when the file is double-clicked. */
export function toCsv(rows: ReviewRow[]): string {
  const lines = [REVIEW_COLUMNS.join(',')];
  for (const r of rows) lines.push(REVIEW_COLUMNS.map((c) => csvCell(r[c] ?? '')).join(','));
  return '﻿' + lines.join('\r\n') + '\r\n';
}

export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',' || ch === ';' || ch === '\t') {
      // Excel in some locales saves with ";" ; Google Sheets "tsv" uses tabs.
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

/** Rows keyed by header name. Throws if a required column is missing. */
export function readReviewSheet(text: string): ReviewRow[] {
  const [header, ...body] = parseCsv(text);
  if (!header) return [];
  const names = header.map((h) => h.trim().toLowerCase());
  for (const c of ['id', 'current_ar', 'decision', 'corrected_ar', 'reviewer'] as const) {
    if (!names.includes(c)) throw new Error(`missing column "${c}"`);
  }
  return body.map((cells) => {
    const r = {} as ReviewRow;
    REVIEW_COLUMNS.forEach((c) => {
      const i = names.indexOf(c);
      r[c] = i > -1 ? (cells[i] ?? '').trim() : '';
    });
    return r;
  });
}

// ------------------------------------------------------------------ export

export interface ExportOptions {
  /** Only these systems (default: all). */
  systems?: string[];
  /** Include terms that are already expert-reviewed (default: false). */
  includeReviewed?: boolean;
}

/** One row per structure, ordered by system and then catalog order. Structures with no Arabic term are included. */
export function buildReviewRows(structures: AnatomyStructure[], opts: ExportOptions = {}): ReviewRow[] {
  return structures
    .filter((s) => !opts.systems || opts.systems.includes(s.system))
    .filter((s) => opts.includeReviewed || s.reviewStatus !== 'expert_reviewed')
    .map((s, i) => ({ s, i }))
    .sort((a, b) => (a.s.system === b.s.system ? a.i - b.i : a.s.system.localeCompare(b.s.system)))
    .map(({ s }) => ({
      id: s.id,
      system: s.system,
      name_en: s.nameEn,
      name_latin: s.nameLatin ?? '',
      current_ar: s.nameAr ?? '',
      ar_source: s.arSource ?? 'none',
      status: s.reviewStatus,
      decision: '',
      corrected_ar: '',
      reviewer: '',
      notes: '',
    }));
}

// ------------------------------------------------------------------ import

export type Decision = 'approve' | 'correct' | 'skip';

const DECISIONS: Record<string, Decision> = {
  approve: 'approve',
  ok: 'approve',
  'موافق': 'approve',
  'صحيح': 'approve',
  correct: 'correct',
  fix: 'correct',
  'تصحيح': 'correct',
  'تعديل': 'correct',
  '': 'skip',
  skip: 'skip',
};

export function parseDecision(raw: string): Decision | null {
  return DECISIONS[raw.trim().toLowerCase()] ?? null;
}

const ARABIC_LETTER = /[ء-ي]/;
const LATIN_LETTER = /[A-Za-z]/;

/** An Arabic anatomical name: Arabic letters, spaces, diacritics and a few marks; no Latin letters or digits. */
export function isPlausibleArabicName(text: string): boolean {
  const t = text.trim();
  if (t.length < 2 || t.length > 80) return false;
  if (!ARABIC_LETTER.test(t) || LATIN_LETTER.test(t) || /[0-9٠-٩]/.test(t)) return false;
  return /^[؀-ۿ\s()\-ـ،]+$/.test(t);
}

export interface ReviewIssue {
  line: number;
  id: string;
  message: string;
}

export interface ReviewResult {
  terms: TermsFile;
  approved: string[];
  corrected: string[];
  skipped: number;
  errors: ReviewIssue[];
}

function blankTerm(): TermRecord {
  return { nameAr: null, nameLatin: null, descriptionAr: null, descriptionEn: null, wikidata: null, arSource: null, reviewStatus: 'needs_expert_review' };
}

/**
 * Apply a filled review sheet to the terms file. All-or-nothing: if any row has an error, callers
 * should not write the result (`errors` lists every problem with its sheet line, header = line 1).
 */
export function applyReview(
  rows: ReviewRow[],
  terms: TermsFile,
  structuresById: ReadonlyMap<string, AnatomyStructure>,
  today: string
): ReviewResult {
  const out: TermsFile = { ...terms };
  const result: ReviewResult = { terms: out, approved: [], corrected: [], skipped: 0, errors: [] };
  const seen = new Set<string>();

  rows.forEach((r, idx) => {
    const line = idx + 2;
    const fail = (message: string) => result.errors.push({ line, id: r.id, message });
    const decision = parseDecision(r.decision);
    if (decision === null) return fail(`unknown decision "${r.decision}" (use approve / correct, or موافق / تصحيح)`);
    if (decision === 'skip') {
      result.skipped++;
      return;
    }
    const s = structuresById.get(r.id);
    if (!s) return fail('unknown id');
    if (seen.has(r.id)) return fail('id appears twice in the sheet');
    seen.add(r.id);
    const reviewer = r.reviewer.trim();
    if (!reviewer) return fail('reviewer name is required');
    // The sheet must describe what the lab shows today; otherwise the reviewer approved something else.
    if ((s.nameAr ?? '') !== r.current_ar.trim()) {
      return fail(`current_ar "${r.current_ar}" no longer matches the lab ("${s.nameAr ?? ''}"); export a fresh sheet`);
    }
    let nameAr: string;
    if (decision === 'approve') {
      if (!s.nameAr) return fail('nothing to approve: there is no Arabic name yet; use "correct" with corrected_ar');
      if (r.corrected_ar.trim()) return fail('approve with a corrected_ar is ambiguous; use "correct"');
      nameAr = s.nameAr;
    } else {
      const fixed = r.corrected_ar.trim().replace(/\s+/g, ' ');
      if (!fixed) return fail('corrected_ar is empty');
      if (!isPlausibleArabicName(fixed)) return fail(`corrected_ar "${fixed}" is not a plain Arabic name`);
      nameAr = fixed;
    }
    const note = r.notes.trim();
    out[r.id] = {
      ...(terms[r.id] ?? blankTerm()),
      nameAr,
      arSource: 'expert',
      reviewStatus: 'expert_reviewed',
      reviewedBy: reviewer,
      reviewedAt: today,
      ...(note ? { reviewNote: note } : {}),
    };
    if (!note) delete out[r.id].reviewNote;
    (decision === 'approve' ? result.approved : result.corrected).push(r.id);
  });

  return result;
}
