import test from 'node:test';
import assert from 'node:assert/strict';
import bodyTerms from './data/body.terms.json';
import { ANATOMY_STRUCTURES, STRUCTURE_BY_ID } from './structures';
import {
  applyReview,
  buildReviewRows,
  isPlausibleArabicName,
  parseCsv,
  parseDecision,
  readReviewSheet,
  toCsv,
  type ReviewRow,
  type TermsFile,
} from './term-review';

const terms = bodyTerms as TermsFile;
const TODAY = '2026-11-29';

function row(id: string, patch: Partial<ReviewRow>): ReviewRow {
  const r = buildReviewRows(ANATOMY_STRUCTURES, { includeReviewed: true }).find((x) => x.id === id);
  assert.ok(r, `${id} should be exportable`);
  return { ...r, ...patch };
}

test('terms file: every entry belongs to a catalog structure and has valid review fields', () => {
  for (const [id, t] of Object.entries(terms)) {
    assert.ok(STRUCTURE_BY_ID.has(id), `${id} in body.terms.json is not in the catalog`);
    assert.ok(['needs_expert_review', 'expert_reviewed'].includes(t.reviewStatus), `${id} reviewStatus`);
    if (t.reviewStatus === 'expert_reviewed') {
      assert.equal(t.arSource, 'expert', `${id}: reviewed terms are marked arSource "expert"`);
      assert.ok(t.reviewedBy?.trim(), `${id}: reviewed terms name the reviewer`);
      assert.match(t.reviewedAt ?? '', /^\d{4}-\d{2}-\d{2}$/, `${id}: reviewedAt`);
      assert.ok(t.nameAr && isPlausibleArabicName(t.nameAr), `${id}: reviewed Arabic name`);
    } else {
      assert.notEqual(t.arSource, 'expert', `${id}: an expert term must be marked expert_reviewed`);
    }
  }
});

test('CSV round trip keeps Arabic, commas, quotes and line breaks', () => {
  const rows = buildReviewRows(ANATOMY_STRUCTURES).slice(0, 3);
  rows[0].notes = 'قال: "الاسم الشائع"، لكن\nالأدق غيره, حسب المرجع';
  const csv = toCsv(rows);
  assert.ok(csv.startsWith('﻿'), 'BOM for Excel');
  const back = readReviewSheet(csv);
  assert.deepEqual(back, rows);
  // Excel in Arabic locales may save with semicolons.
  assert.deepEqual(parseCsv('a;b\r\n1;"x;y"\r\n'), [['a', 'b'], ['1', 'x;y']]);
});

test('export: only unreviewed by default, filters by system, includes structures without Arabic', () => {
  const all = buildReviewRows(ANATOMY_STRUCTURES, { includeReviewed: true });
  assert.equal(all.length, ANATOMY_STRUCTURES.length);
  const skeleton = buildReviewRows(ANATOMY_STRUCTURES, { systems: ['skeleton'] });
  assert.ok(skeleton.length > 0 && skeleton.every((r) => r.system === 'skeleton'));
  assert.ok(all.some((r) => r.current_ar === '' && r.ar_source === 'none'));
  assert.ok(all.every((r) => r.decision === '' && r.reviewer === ''));
});

test('decisions accept English and Arabic words', () => {
  assert.equal(parseDecision('Approve'), 'approve');
  assert.equal(parseDecision('موافق'), 'approve');
  assert.equal(parseDecision('تصحيح'), 'correct');
  assert.equal(parseDecision(''), 'skip');
  assert.equal(parseDecision('maybe'), null);
});

test('Arabic name check rejects Latin, digits and empty text', () => {
  assert.ok(isPlausibleArabicName('عظم الفخذ الأيمن'));
  assert.ok(isPlausibleArabicName('عضلةٌ دالِّيّة'));
  assert.ok(!isPlausibleArabicName('femur'));
  assert.ok(!isPlausibleArabicName('ضلع 3'));
  assert.ok(!isPlausibleArabicName('عظم femur'));
  assert.ok(!isPlausibleArabicName(' '));
});

test('import: approve and correct write expert entries, including derived left/right ids', () => {
  const derived = ANATOMY_STRUCTURES.find((s) => s.arSource === 'derived' && s.id.endsWith('-R'))!;
  const wikidata = ANATOMY_STRUCTURES.find((s) => s.arSource === 'wikidata' && s.reviewStatus === 'needs_expert_review')!;
  const res = applyReview(
    [
      row(wikidata.id, { decision: 'موافق', reviewer: 'د. مثال' }),
      row(derived.id, { decision: 'correct', corrected_ar: '  عضلة   تجريبية يمنى ', reviewer: 'د. مثال', notes: 'مثال' }),
      row('FMA7163', { decision: '' }),
    ],
    terms,
    STRUCTURE_BY_ID,
    TODAY
  );
  assert.deepEqual(res.errors, []);
  assert.deepEqual(res.approved, [wikidata.id]);
  assert.deepEqual(res.corrected, [derived.id]);
  assert.equal(res.skipped, 1);
  assert.deepEqual(
    { ...res.terms[wikidata.id] },
    { ...terms[wikidata.id], arSource: 'expert', reviewStatus: 'expert_reviewed', reviewedBy: 'د. مثال', reviewedAt: TODAY }
  );
  const d = res.terms[derived.id];
  assert.equal(d.nameAr, 'عضلة تجريبية يمنى');
  assert.equal(d.reviewNote, 'مثال');
  assert.equal(d.reviewStatus, 'expert_reviewed');
  // The input object is never mutated.
  assert.equal(terms[derived.id], undefined);
  assert.equal(terms[wikidata.id].reviewStatus, 'needs_expert_review');
});

test('import: every bad row is reported with its sheet line', () => {
  const withAr = ANATOMY_STRUCTURES.find((s) => s.nameAr && s.reviewStatus === 'needs_expert_review')!;
  const noAr = ANATOMY_STRUCTURES.find((s) => !s.nameAr)!;
  const res = applyReview(
    [
      row(withAr.id, { decision: 'approve' }), // no reviewer
      row(noAr.id, { decision: 'approve', reviewer: 'x' }), // nothing to approve
      row(withAr.id, { decision: 'approve', reviewer: 'x', current_ar: 'اسم قديم' }), // stale sheet
      row(withAr.id, { decision: 'correct', reviewer: 'x', corrected_ar: 'femur' }), // not Arabic
      { ...row(withAr.id, {}), id: 'FMA0', decision: 'approve', reviewer: 'x' }, // unknown id
      row(withAr.id, { decision: 'perhaps', reviewer: 'x' }), // unknown decision
    ],
    terms,
    STRUCTURE_BY_ID,
    TODAY
  );
  assert.deepEqual(
    res.errors.map((e) => e.line),
    [2, 3, 4, 5, 6, 7]
  );
  assert.equal(res.approved.length + res.corrected.length, 0);
});

test('import: an id listed twice is an error', () => {
  const s = ANATOMY_STRUCTURES.find((x) => x.nameAr && x.reviewStatus === 'needs_expert_review')!;
  const res = applyReview(
    [row(s.id, { decision: 'approve', reviewer: 'x' }), row(s.id, { decision: 'approve', reviewer: 'x' })],
    terms,
    STRUCTURE_BY_ID,
    TODAY
  );
  assert.deepEqual(res.errors.map((e) => [e.line, e.message]), [[3, 'id appears twice in the sheet']]);
});
