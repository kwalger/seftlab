import test from 'node:test';
import assert from 'node:assert/strict';
import * as eng from './engine.ts';
import { generateExercise, generateExam } from './generators.ts';
import { gradeAnswer, parseNumber } from './grading.ts';
import { MODULE_IDS } from './types.ts';
import type { Exercise, StudentAnswer } from './types.ts';

test('FIFO and weighted average', () => {
  const layers = [
    { units: 100, unitCost: 10 },
    { units: 200, unitCost: 12 },
    { units: 100, unitCost: 14 },
  ];
  const f = eng.fifo(layers, 250);
  assert.equal(f.cogs, 100 * 10 + 150 * 12);
  assert.equal(f.endingValue, 50 * 12 + 100 * 14);
  const wa = eng.weightedAverage(layers, 250);
  assert.equal(wa.unitCost, 12);
  assert.equal(wa.cogs, 3000);
  assert.equal(eng.nrvWriteDown(2000, 1700), 300);
  assert.equal(eng.nrvWriteDown(2000, 2200), 0);
});

test('depreciation and disposal', () => {
  assert.equal(eng.straightLine(50000, 5000, 5), 9000);
  const ddb = eng.decliningBalanceSchedule(50000, 5000, 5, 0.4);
  assert.equal(ddb[0].depreciation, 20000);
  assert.equal(ddb[1].depreciation, 12000);
  assert.equal(ddb[4].carrying, 5000);
  assert.equal(eng.disposalGainLoss(30000, 32000), -2000);
});

test('lease schedule closes to zero', () => {
  const pv = eng.presentValueAnnuity(10000, 8, 3);
  assert.ok(Math.abs(pv - 25770.97) < 0.01);
  const s = eng.leaseSchedule(10000, 8, 3);
  assert.ok(Math.abs(s[2].closing) < 0.1);
});

test('ledger and trial balance', () => {
  const ledger = eng.buildLedger([
    [
      { account: '1010', debit: 100, credit: 0 },
      { account: '3010', debit: 0, credit: 100 },
    ],
    [
      { account: '1500', debit: 40, credit: 0 },
      { account: '1010', debit: 0, credit: 40 },
    ],
  ]);
  assert.equal(ledger['1010'].balance, 60);
  const tb = eng.trialBalance(ledger);
  assert.equal(tb.totalDebit, 100);
  assert.equal(tb.totalCredit, 100);
  assert.ok(tb.balanced);
});

test('income statement, cash flow, ratios, cvp', () => {
  const i = eng.incomeStatement({
    revenue: 500000,
    cogs: 300000,
    operatingExpenses: 60000,
    depreciation: 20000,
    financeCost: 10000,
    taxRatePct: 20,
  });
  assert.equal(i.grossProfit, 200000);
  assert.equal(i.profitBeforeTax, 110000);
  assert.equal(i.netProfit, 88000);
  const cf = eng.cashFlowIndirect({
    netProfit: 88000,
    depreciation: 20000,
    receivablesOpening: 40000,
    receivablesClosing: 50000,
    inventoryOpening: 30000,
    inventoryClosing: 25000,
    payablesOpening: 20000,
    payablesClosing: 30000,
    capex: 40000,
    loanProceeds: 10000,
    drawingsOrDividends: 20000,
  });
  assert.equal(cf.operating, 88000 + 20000 - 10000 + 5000 + 10000);
  assert.equal(cf.netChange, cf.operating - 40000 - 10000);
  const c = eng.cvp(100, 60, 20000);
  assert.equal(c.breakEvenUnits, 500);
  assert.equal(eng.marginOfSafetyPct(800, 500), 37.5);
  assert.equal(eng.incomeStatement({ revenue: 100, cogs: 120, operatingExpenses: 0, depreciation: 0, financeCost: 0, taxRatePct: 20 }).tax, 0);
  assert.equal(eng.allocateTransactionPrice(900, [800, 200]).join(), '720,180');
});

test('parseNumber handles Arabic digits and separators', () => {
  assert.equal(parseNumber('١٢٬٣٤٥٫٥'), 12345.5);
  assert.equal(parseNumber('1,250'), 1250);
  assert.equal(parseNumber('(500)'), -500);
  assert.equal(parseNumber('12%'), 12);
  assert.equal(parseNumber('abc'), null);
});

/** يبني إجابة صحيحة من بيانات التمرين نفسه للتأكد أن المصحّح يقبل الحل الصحيح. */
function perfectAnswer(ex: Exercise): StudentAnswer {
  switch (ex.kind) {
    case 'classify':
      return { kind: 'classify', values: ex.items.map((i) => i.answer) };
    case 'journal':
      return {
        kind: 'journal',
        lines: ex.expected.map((l) => ({ account: l.account, debit: l.debit ? String(l.debit) : '', credit: l.credit ? String(l.credit) : '' })),
      };
    case 'numeric':
      return { kind: 'numeric', values: Object.fromEntries(ex.fields.map((f) => [f.key, String(f.answer)])) };
    case 'mcq':
      return { kind: 'mcq', index: ex.answerIndex };
  }
}

test('every module generates valid, self-consistent exercises', () => {
  for (const m of MODULE_IDS) {
    for (let seed = 1; seed <= 300; seed++) {
      for (const d of [1, 2, 3] as const) {
        const ex = generateExercise(m, seed, d);
        assert.equal(ex.moduleId, m);
        assert.ok(ex.prompt.length > 10);
        assert.ok(ex.explanation.length > 5);
        if (ex.kind === 'journal') {
          const dr = ex.expected.reduce((s, l) => s + l.debit, 0);
          const cr = ex.expected.reduce((s, l) => s + l.credit, 0);
          assert.equal(Math.round(dr * 100), Math.round(cr * 100), `${ex.id} unbalanced`);
          for (const l of ex.expected) assert.ok(ex.accountChoices.includes(l.account));
          assert.ok(Number.isInteger(dr), `${ex.id} non-integer ${dr}`);
        }
        if (ex.kind === 'numeric') {
          for (const f of ex.fields) assert.ok(Number.isFinite(f.answer), `${ex.id}/${f.key} NaN`);
          if (m === 'statements') {
            const pbt = ex.fields.find((f) => f.key === 'pbt');
            assert.ok(pbt && pbt.answer > 0, `${ex.id} non-positive profit before tax`);
          }
        }
        if (ex.kind === 'mcq') assert.ok(ex.answerIndex >= 0 && ex.answerIndex < 4);
        const res = gradeAnswer(ex, perfectAnswer(ex));
        assert.ok(res.correct, `${ex.id} perfect answer rejected: ${res.feedback.join(' | ')}`);
        assert.equal(res.score, 1);
      }
    }
  }
});

test('determinism: same seed gives the same exercise', () => {
  for (const m of MODULE_IDS) {
    assert.deepEqual(generateExercise(m, 42, 2), generateExercise(m, 42, 2));
  }
});

test('wrong answers are rejected', () => {
  const j = generateExercise('journal', 5, 1);
  if (j.kind === 'journal') {
    const swapped = j.expected.map((l) => ({ account: l.account, debit: l.credit ? String(l.credit) : '', credit: l.debit ? String(l.debit) : '' }));
    const res = gradeAnswer(j, { kind: 'journal', lines: swapped });
    assert.equal(res.correct, false);
    assert.ok(res.feedback.some((f) => f.includes('المعاكس')));
    const unbalanced = gradeAnswer(j, { kind: 'journal', lines: [{ account: j.expected[0].account, debit: '10', credit: '' }] });
    assert.equal(unbalanced.correct, false);
  }
  const n = generateExercise('cvp', 9, 1);
  if (n.kind === 'numeric') {
    const res = gradeAnswer(n, { kind: 'numeric', values: {} });
    assert.equal(res.score, 0);
  }
});

test('exam has 15 exercises', () => {
  const exam = generateExam(7);
  assert.equal(exam.length, 15);
  assert.equal(new Set(exam.map((e) => e.id)).size, 15);
});
