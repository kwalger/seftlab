import test from 'node:test';
import assert from 'node:assert/strict';
import { useAnatomyProgress } from './store';
import { reviewQueue } from './review';

// In Node there is no window, so the persisted store runs purely in memory.
const store = useAnatomyProgress;

test('recordAnswer counts real attempts and schedules reviews', () => {
  const { recordAnswer } = store.getState();
  recordAnswer({ targetId: 'FMA7197', mode: 'identify-mcq', correct: false, given: 'FMA7204' });
  let st = store.getState().stats.FMA7197;
  assert.equal(st.seen, 1);
  assert.equal(st.correct, 0);
  assert.equal(st.box, 0);
  assert.ok(st.lastMissAt);
  assert.deepEqual(reviewQueue(store.getState().stats, new Date(), () => true).due, ['FMA7197']);

  recordAnswer({ targetId: 'FMA7197', mode: 'identify-mcq', correct: true, given: 'FMA7197' });
  st = store.getState().stats.FMA7197;
  assert.equal(st.seen, 2);
  assert.equal(st.correct, 1);
  assert.equal(st.box, 1);
  assert.ok(st.dueAt && new Date(st.dueAt).getTime() > Date.now());
  const q = reviewQueue(store.getState().stats, new Date(), () => true);
  assert.deepEqual(q.due, []);
  assert.equal(q.upcoming.length, 1);
});

test('addMastered returns only new ids, per mode', () => {
  const { addMastered } = store.getState();
  assert.deepEqual(addMastered('label', ['a', 'b']), ['a', 'b']);
  assert.deepEqual(addMastered('label', ['b', 'c']), ['c']);
  assert.deepEqual(addMastered('locate', ['a']), ['a']);
  assert.deepEqual(Object.keys(store.getState().mastered.label).sort(), ['a', 'b', 'c']);
});

test('completeRound increments the round count', () => {
  const before = store.getState().roundsCompleted;
  store.getState().completeRound();
  assert.equal(store.getState().roundsCompleted, before + 1);
});
