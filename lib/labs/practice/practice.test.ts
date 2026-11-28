import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hasAccount } from './accounts';
import { CASES, buildCase } from './cases';
import {
  blankLines,
  evalCell,
  expectedAsAnswer,
  gradeJournal,
  gradeTable,
  isBalanced,
  isInput,
} from './engine';

const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 13);
const near2 = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6;

test('كل الحالات: قيود متزنة وحسابات صحيحة وأرقام نظيفة', () => {
  for (const meta of CASES) {
    for (const seed of SEEDS) {
      const c = buildCase(meta.id, seed);
      assert.ok(c.steps.length > 0);
      for (const s of c.steps) {
        if (s.kind === 'journal') {
          assert.ok(isBalanced(s.expected), `${meta.id}/${s.id} غير متزن (seed ${seed})`);
          for (const l of s.expected) {
            assert.ok(hasAccount(l.acc), `حساب ${l.acc}`);
            const v = l.d ?? l.c ?? 0;
            assert.ok(v > 0 && near2(v), `${meta.id}/${s.id} مبلغ غير صالح ${v} (seed ${seed})`);
          }
          const g = gradeJournal(s, expectedAsAnswer(s));
          assert.equal(g.correct, true, `${meta.id}/${s.id}: ${g.feedback.join('|')}`);
        } else {
          for (const row of s.rows) {
            assert.equal(row.cells.length, s.cols.length, `${meta.id}/${s.id} أعمدة`);
            for (const cell of row.cells) if (isInput(cell)) assert.ok(Number.isFinite(cell.ans) && near2(cell.ans) , `${meta.id}/${s.id} ${cell.ans}`);
          }
          const ans = s.rows.map((r) => r.cells.map((c) => (isInput(c) ? String(c.ans) : '')));
          const g = gradeTable(s, ans);
          assert.equal(g.correct, true, `${meta.id}/${s.id}: ${g.feedback.join('|')}`);
        }
      }
    }
  }
});

test('ميزان المراجعة يتوازن ومسألة البنك تتطابق', () => {
  for (const seed of SEEDS) {
    const cyc = buildCase('a1-cycle', seed);
    const tb = cyc.steps.find((s) => s.kind === 'table' && s.id === 'tb');
    assert.ok(tb && tb.kind === 'table');
    const total = tb.rows[tb.rows.length - 1].cells;
    const [d, c] = total.map((x) => (isInput(x) ? x.ans : NaN));
    assert.equal(d, c);

    const bank = buildCase('a1-bank', seed);
    const [a, b] = bank.steps
      .filter((s) => s.kind === 'table')
      .map((s) => {
        const last = s.kind === 'table' ? s.rows[s.rows.length - 1].cells[0] : undefined;
        return last && isInput(last) ? last.ans : NaN;
      });
    assert.equal(a, b);

    const rec = buildCase('a1-receivables', seed);
    const j4 = rec.steps.find((s) => s.kind === 'journal' && s.id === 'j4');
    assert.ok(j4 && j4.kind === 'journal' && (j4.expected[0].d ?? 0) > 0);

    const cf = buildCase('a2-cashflow', seed);
    const t = cf.steps[0];
    assert.ok(t.kind === 'table');
    const closing = t.rows[t.rows.length - 1].cells[0];
    assert.ok(isInput(closing) && closing.ans > 0);
  }
});

test('التصحيح يكشف الأخطاء الشائعة', () => {
  const c = buildCase('a1-cycle', 5);
  const j = c.steps[0];
  assert.ok(j.kind === 'journal');
  const good = expectedAsAnswer(j);
  const swapped = good.map((l) => ({ ...l, side: l.side === 'D' ? ('C' as const) : ('D' as const) }));
  assert.equal(gradeJournal(j, swapped).correct, false);
  assert.equal(gradeJournal(j, blankLines()).score, 0);
  const wrongAmt = good.map((l, i) => (i === 0 ? { ...l, amount: '1' } : l));
  const g = gradeJournal(j, wrongAmt);
  assert.equal(g.correct, false);
  assert.ok(g.feedback.length > 0);
});

test('معادلات الخلايا مثل Excel', () => {
  assert.equal(evalCell('=1200+300'), 1500);
  assert.equal(evalCell('=(5000-1000)*2'), 8000);
  assert.equal(evalCell('50000*10%'), 5000);
  assert.equal(evalCell('١٬٢٠٠'), 1200);
  assert.equal(evalCell('(1,000)'), -1000);
  assert.equal(evalCell('=10/0'), null);
  assert.equal(evalCell('abc'), null);
  assert.equal(evalCell('=2+'), null);
  assert.equal(evalCell(''), null);
});
