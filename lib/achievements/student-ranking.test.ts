import test from 'node:test';
import assert from 'node:assert/strict';
import { findStudentRank, isLaunchUniversity, rankStudents, verifiedResults } from './student-ranking';

const doc = (id: string, data: Record<string, unknown>) => ({ id, data: { email: `${id}@x.com`, ...data } });

test('only Zarqa University students are listed, in Arabic or English spelling', () => {
  assert.ok(isLaunchUniversity('جامعة الزرقاء'));
  assert.ok(isLaunchUniversity('جامعه الزرقاء الخاصة'));
  assert.ok(isLaunchUniversity('Zarqa University'));
  assert.equal(isLaunchUniversity('الجامعة الأردنية'), false);
  const rows = rankStudents([
    doc('a', { fullName: 'أحمد', university: 'جامعة الزرقاء' }),
    doc('b', { fullName: 'بشرى', university: 'الجامعة الأردنية' }),
    doc('c', { fullName: 'Cara', university: 'Zarqa University' }),
  ]);
  assert.deepEqual(rows.map((r) => r.username).sort(), ['a', 'c']);
});

test('ranked by verified lab results only; registered students with no results are still listed', () => {
  const rows = rankStudents([
    doc('low', { fullName: 'سامر', university: 'جامعة الزرقاء', totalXp: 9999 }),
    doc('top', { fullName: 'ليان', university: 'جامعة الزرقاء', labProgress: { accountingCycle: { 'acc1-course': { xp: 140 } } } }),
    doc('mid', {
      fullName: 'مراد',
      university: 'جامعة الزرقاء',
      labProgress: { anatomy: { mastered: { 'identify-typed': { a: 1, b: 1 } } } },
    }),
  ]);
  assert.deepEqual(
    rows.map((r) => [r.username, r.points, r.rank]),
    [
      ['top', 140, 1],
      ['mid', 8, 2],
      ['low', 0, 3],
    ]
  );
  assert.equal(findStudentRank(rows, 'MID')?.rank, 2);
  assert.equal(findStudentRank(rows, ''), null);
});

test('teachers, admins and students who hid their profile are left out; ties share a rank', () => {
  const run = { accountingCycle: { x: { xp: 50 } } };
  const rows = rankStudents([
    doc('t', { fullName: 'مدرس', university: 'جامعة الزرقاء', role: 'teacher', labProgress: run }),
    doc('h', { fullName: 'مخفي', university: 'جامعة الزرقاء', isPublicToCompanies: false, labProgress: run }),
    doc('a', { fullName: 'أ', university: 'جامعة الزرقاء', labProgress: run }),
    doc('b', { fullName: 'ب', university: 'جامعة الزرقاء', labProgress: run }),
  ]);
  assert.deepEqual(rows.map((r) => r.rank), [1, 1]);
  assert.deepEqual(verifiedResults({ labProgress: run }), { points: 50, completions: 1 });
});
