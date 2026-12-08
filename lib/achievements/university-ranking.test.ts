import test from 'node:test';
import assert from 'node:assert/strict';
import { findUniversityRank, normalizeUniversity, rankUniversities, verifiedResults } from './university-ranking';

test('only verified lab results count, not self-reported XP', () => {
  const rows = rankUniversities([
    { profileCompletedAt: '2026-12-01', university: 'جامعة الزرقاء', labProgress: {} , ...{ totalXp: 9999 } } as never,
    { profileCompletedAt: '2026-12-01', university: 'الجامعة الأردنية', labProgress: { accountingCycle: { c1: { xp: 140 } } } },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].university, 'الجامعة الأردنية');
  assert.equal(rows[0].points, 140);
  assert.equal(rows[0].completions, 1);
});

test('anatomy mastery adds points per structure and mode', () => {
  const r = verifiedResults({
    labProgress: { anatomy: { mastered: { 'identify-mcq': { a: 1, b: 1 }, 'identify-typed': { a: 1 } } } },
  });
  assert.deepEqual(r, { points: 2 * 2 + 4, completions: 0 });
});

test('spelling variants of a university merge, non-students and placeholders are skipped', () => {
  const run = { accountingCycle: { c1: { xp: 100 } } };
  const rows = rankUniversities([
    { profileCompletedAt: '2026-12-01', university: 'جامعة اليرموك', labProgress: run },
    { profileCompletedAt: '2026-12-01', university: ' جامعة   اليرموك ', labProgress: run },
    { profileCompletedAt: '2026-12-01', university: 'جامعة إربد', labProgress: run },
    { profileCompletedAt: '2026-12-01', university: 'غير محدد', labProgress: run },
    { profileCompletedAt: '2026-12-01', university: 'جامعة إربد', role: 'teacher', labProgress: run },
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].points, 200);
  assert.equal(rows[0].students, 2);
  assert.equal(rows[1].rank, 2);
  assert.equal(normalizeUniversity('جامعة إربد'), normalizeUniversity('جامعة اربد'));
});

test('ties share a rank and lookup finds the student university', () => {
  const run = { accountingCycle: { c1: { xp: 50 } } };
  const rows = rankUniversities([
    { profileCompletedAt: '2026-12-01', university: 'أ', labProgress: run },
    { profileCompletedAt: '2026-12-01', university: 'ب', labProgress: run },
    { profileCompletedAt: '2026-12-01', university: 'ج', labProgress: { accountingCycle: { c1: { xp: 10 } } } },
  ]);
  assert.deepEqual(rows.map((r) => r.rank), [1, 1, 3]);
  assert.equal(findUniversityRank(rows, 'ج')?.rank, 3);
  assert.equal(findUniversityRank(rows, ''), null);
});

test('universities not confirmed by the student are not counted', () => {
  const rows = rankUniversities([{ university: 'جامعة الزرقاء', labProgress: { accountingCycle: { c1: { xp: 100 } } } }]);
  assert.equal(rows.length, 0);
});
