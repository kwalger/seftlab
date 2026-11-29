import test from 'node:test';
import assert from 'node:assert/strict';
import { ANATOMY_STRUCTURES, STRUCTURE_BY_ID } from './structures';
import { LABEL_BOARD_SIZE, buildLabelBoard, buildReviewRound, createRng, displayName, gradeLabelBoard, quizPool } from './quiz';
import { GRADUATED_BOX, REVIEW_INTERVAL_DAYS, reviewQueue, scheduleAfter } from './review';

const DAY = 24 * 60 * 60 * 1000;
const now = new Date('2026-11-29T10:00:00.000Z');

test('schedule: a miss resets to box 0 and is due now; correct answers move up and space out', () => {
  assert.deepEqual(scheduleAfter({ box: 3 }, false, now), { box: 0, dueAt: now.toISOString() });
  const first = scheduleAfter(undefined, true, now);
  assert.equal(first.box, 1);
  assert.equal(new Date(first.dueAt!).getTime() - now.getTime(), REVIEW_INTERVAL_DAYS[1] * DAY);
  const later = scheduleAfter({ box: 3 }, true, now);
  assert.equal(later.box, 4);
  assert.equal(new Date(later.dueAt!).getTime() - now.getTime(), REVIEW_INTERVAL_DAYS[4] * DAY);
  assert.deepEqual(scheduleAfter({ box: GRADUATED_BOX - 1 }, true, now), { box: GRADUATED_BOX, dueAt: null });
  assert.equal(scheduleAfter({ box: GRADUATED_BOX }, true, now).box, GRADUATED_BOX);
});

test('review queue: only missed, known, not graduated; due vs upcoming; old progress without dueAt is due', () => {
  const past = new Date(now.getTime() - DAY).toISOString();
  const future = new Date(now.getTime() + 2 * DAY).toISOString();
  const q = reviewQueue(
    {
      a: { lastMissAt: past, box: 0, dueAt: past },
      b: { lastMissAt: past, box: 2, dueAt: future },
      c: { lastMissAt: null, box: 1, dueAt: past }, // never missed
      d: { lastMissAt: past, box: GRADUATED_BOX, dueAt: null }, // graduated
      e: { lastMissAt: past }, // saved before scheduling existed
      gone: { lastMissAt: past, box: 0, dueAt: past }, // structure no longer in the catalog
    },
    now,
    (id) => id !== 'gone'
  );
  assert.deepEqual(q.due.sort(), ['a', 'e']);
  assert.deepEqual(q.upcoming, [{ id: 'b', dueAt: future }]);
});

test('label board: right size, distinct names, unmastered first, spread over parents', () => {
  const pool = quizPool(ANATOMY_STRUCTURES.filter((s) => s.system === 'skeleton'));
  const mastered = new Set(pool.slice(0, pool.length - 3).map((s) => s.id));
  const board = buildLabelBoard(pool, mastered, createRng(7), 'ar');
  assert.equal(board.length, LABEL_BOARD_SIZE);
  assert.equal(new Set(board.map((s) => displayName(s, 'ar'))).size, board.length);
  const fresh = pool.filter((s) => !mastered.has(s.id));
  for (const s of fresh) assert.ok(board.includes(s), `${s.id} is unmastered and should be on the board`);
  // With nothing mastered, a skeleton board never needs two pins under one parent.
  const open = buildLabelBoard(pool, new Set(), createRng(11), 'ar');
  const parents = open.map((s) => s.parentId).filter(Boolean);
  assert.equal(new Set(parents).size, parents.length, 'no two pins under the same parent');
});

test('label board works for a small system and relaxes the parent rule when needed', () => {
  const pool = quizPool(ANATOMY_STRUCTURES.filter((s) => s.system === 'urogenital'));
  const board = buildLabelBoard(pool, new Set(), createRng(3), 'en');
  assert.equal(board.length, Math.min(LABEL_BOARD_SIZE, pool.length));
});

test('label grading: one answer per pin, empty pins are wrong', () => {
  const pool = quizPool(ANATOMY_STRUCTURES.filter((s) => s.system === 'digestive'));
  const [a, b, c] = buildLabelBoard(pool, new Set(), createRng(1), 'en', 3);
  const answers = gradeLabelBoard([a, b, c], { [a.id]: a.id, [b.id]: c.id });
  assert.deepEqual(
    answers.map((x) => [x.targetId, x.correct, x.mode]),
    [
      [a.id, true, 'label'],
      [b.id, false, 'label'],
      [c.id, false, 'label'],
    ]
  );
  assert.equal(answers[2].given, null);
});

test('review round: identify questions across systems, options from the same system', () => {
  const targets = ['FMA24474', 'FMA7197', 'FMA7088'].map((id) => STRUCTURE_BY_ID.get(id)).filter((s) => s?.meshName);
  // FMA7088 (heart) is a group without a mesh, so it is dropped.
  assert.equal(targets.length, 2);
  const round = buildReviewRound(targets as never, ANATOMY_STRUCTURES, createRng(5), 'en');
  assert.equal(round.length, 2);
  for (const q of round) {
    assert.equal(q.mode, 'identify-mcq');
    assert.ok(q.options.some((o) => o.id === q.target.id));
    for (const o of q.options) assert.equal(o.system, q.target.system);
  }
});
