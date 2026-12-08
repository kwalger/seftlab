import test from 'node:test';
import assert from 'node:assert/strict';
import { ALNOOR_CASE } from './case-alnoor';
import { generateCycleCase } from './case-generator';
import { buildLedger, buildStatements, buildTrialBalance, gradeEntry, toPosted } from './engine';

const SEEDS = Array.from({ length: 500 }, (_, i) => (i + 1) * 2654435761 >>> 0 || 7);

test('seed 0 is the original hand-checked case', () => {
  assert.equal(generateCycleCase(0), ALNOOR_CASE);
});

test('same seed gives the same case; different seeds vary', () => {
  assert.deepEqual(generateCycleCase(42), generateCycleCase(42));
  const companies = new Set(SEEDS.slice(0, 50).map((s) => generateCycleCase(s).companyAr));
  const capitals = new Set(SEEDS.slice(0, 50).map((s) => generateCycleCase(s).tasks[0].expected[0].amount));
  assert.ok(companies.size > 10);
  assert.ok(capitals.size > 10);
});

test('every generated case is internally consistent', () => {
  for (const seed of SEEDS) {
    const c = generateCycleCase(seed);
    assert.deepEqual(
      c.tasks.map((t) => `${t.id}:${t.kind}`),
      ALNOOR_CASE.tasks.map((t) => `${t.id}:${t.kind}`),
      `structure for seed ${seed}`
    );
    for (const t of c.tasks) {
      for (const l of t.expected) {
        assert.ok(Number.isInteger(l.amount) && l.amount > 0, `amount ${seed}/${t.id}`);
        // whole dinars keep the exercise about accounting, not arithmetic noise
        assert.equal(l.amount % 1000, 0, `whole dinars ${seed}/${t.id}`);
      }
      // the expected answer must pass its own grader
      const lines = t.expected.map((l, i) => ({ key: String(i), ...l }));
      assert.ok(gradeEntry(lines, t.expected).correct, `self-grade ${seed}/${t.id}`);
    }

    // the bank never goes negative, transaction by transaction
    let bank = 0;
    for (const t of c.tasks) {
      for (const l of t.expected) {
        if (l.accountId === 'cash_bank') bank += l.side === 'debit' ? l.amount : -l.amount;
      }
      assert.ok(bank >= 0, `bank negative after ${t.id} for seed ${seed}`);
    }

    const ledger = buildLedger(c.tasks.map(toPosted));
    for (const acc of ledger) assert.ok(acc.balance >= 0, `${acc.account.id} abnormal balance for seed ${seed}`);
    assert.ok(buildTrialBalance(ledger).balanced, `trial balance ${seed}`);
    const s = buildStatements(ledger);
    assert.ok(s.articulates, `statements articulate ${seed}`);
    assert.ok(s.profit > 0, `profit positive ${seed}`);
  }
});
