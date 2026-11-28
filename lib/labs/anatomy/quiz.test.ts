import test from 'node:test';
import assert from 'node:assert/strict';
import { ANATOMY_STRUCTURES } from './structures';
import {
  ROUND_LENGTH,
  XP_PER_MASTERY,
  buildRound,
  checkTypedAnswer,
  createRng,
  displayName,
  editDistance,
  gradeAnswer,
  newlyMastered,
  pickDistractors,
  quizPool,
  roundXp,
} from './quiz';
import type { AnatomyStructure } from './types';

const pool = quizPool(ANATOMY_STRUCTURES);
const femur = pool.find((s) => s.nameEn === 'Left femur')!;

test('quiz pool only has structures with meshes', () => {
  assert.ok(pool.length > 50);
  assert.ok(pool.every((s) => s.meshName));
});

test('rng is deterministic', () => {
  const a = createRng(42);
  const b = createRng(42);
  for (let i = 0; i < 5; i++) assert.equal(a(), b());
});

test('distractors are distinct, exclude the target, and differ by display name', () => {
  for (const locale of ['ar', 'en'] as const) {
    for (let seed = 1; seed <= 20; seed++) {
      const target = pool[seed * 7 % pool.length];
      const d = pickDistractors(target, pool, createRng(seed), locale);
      assert.equal(d.length, 3);
      const names = [target, ...d].map((s) => displayName(s, locale));
      assert.equal(new Set(names).size, 4, names.join(' | '));
      assert.ok(!d.some((s) => s.id === target.id));
    }
  }
});

test('Arabic options never mix Arabic and English names', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const target = pool[(seed * 13) % pool.length];
    const d = pickDistractors(target, pool, createRng(seed), 'ar');
    assert.ok(d.every((s) => Boolean(s.nameAr) === Boolean(target.nameAr)), target.nameEn);
  }
});

test('mcq round: full length, target among 4 options, no repeated targets', () => {
  const round = buildRound('identify-mcq', pool, new Set(), createRng(7), 'ar');
  assert.equal(round.length, ROUND_LENGTH);
  assert.equal(new Set(round.map((q) => q.target.id)).size, ROUND_LENGTH);
  for (const q of round) {
    assert.equal(q.options.length, 4);
    assert.ok(q.options.some((o) => o.id === q.target.id));
  }
});

test('rounds put unmastered structures first', () => {
  const mastered = new Set(pool.slice(0, pool.length - 3).map((s) => s.id));
  const round = buildRound('locate', pool, mastered, createRng(3), 'en');
  const firstThree = round.slice(0, 3).map((q) => q.target.id);
  assert.ok(firstThree.every((id) => !mastered.has(id)));
});

test('typed Arabic rounds only ask structures that have an Arabic name', () => {
  const round = buildRound('identify-typed', pool, new Set(), createRng(9), 'ar');
  assert.ok(round.every((q) => q.target.nameAr));
});

test('edit distance', () => {
  assert.equal(editDistance('femur', 'femur'), 0);
  assert.equal(editDistance('femur', 'femor'), 1);
  assert.equal(editDistance('abc', 'abcdef', 2), 3);
});

test('typed answers: normalization, typos, article, and side', () => {
  const t: AnatomyStructure = { ...femur, nameAr: 'عظم الفخذ الأيسر', nameEn: 'Left femur', nameLatin: null };
  assert.ok(checkTypedAnswer('left femur', t));
  assert.ok(checkTypedAnswer('  LEFT   FEMUR ', t));
  assert.ok(checkTypedAnswer('left femr', t)); // one typo
  assert.ok(checkTypedAnswer('عظم الفخذ الايسر', t)); // hamza folded
  assert.ok(checkTypedAnswer('عظم فخذ أيسر', t)); // no article
  assert.ok(!checkTypedAnswer('right femur', t));
  assert.ok(!checkTypedAnswer('عظم الفخذ الأيمن', t));
  assert.ok(!checkTypedAnswer('femur', t));
  assert.ok(!checkTypedAnswer('', t));
});

test('grading and mastery XP count each structure once', () => {
  const [q1, q2] = buildRound('locate', pool, new Set(), createRng(11), 'en');
  const answers = [
    gradeAnswer(q1, q1.target.id),
    gradeAnswer(q1, q1.target.id), // same structure again
    gradeAnswer(q2, q1.target.id), // wrong click
    gradeAnswer(q2, null), // skipped
  ];
  assert.deepEqual(answers.map((a) => a.correct), [true, true, false, false]);
  const fresh = newlyMastered(answers, new Set());
  assert.deepEqual(fresh, [q1.target.id]);
  assert.equal(roundXp('locate', fresh), XP_PER_MASTERY.locate);
  assert.deepEqual(newlyMastered(answers, new Set([q1.target.id])), []);
});
