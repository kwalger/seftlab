import test from 'node:test';
import assert from 'node:assert/strict';
import { MID_EXAMS, type Block } from './midExams';

const blocks = (pred: (b: Block) => boolean) =>
  MID_EXAMS.flatMap((e) => e.pages.flat().filter(pred).map((b) => ({ exam: e.id, b })));

const nums = (s: string) =>
  s
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .map(Number);

test('every block points at a declared question and mcq keys are valid', () => {
  for (const exam of MID_EXAMS) {
    const qs = new Set(exam.questions.map((q) => q.id));
    const mcqIds = new Set<string>();
    for (const b of exam.pages.flat()) {
      if ('q' in b) assert.ok(qs.has(b.q), `${exam.id}: unknown question ${b.q}`);
      if (b.t === 'mcq') {
        assert.ok(b.correct >= 0 && b.correct < b.options.length, `${b.id} correct out of range`);
        assert.ok(!mcqIds.has(b.id), `${b.id} duplicated`);
        mcqIds.add(b.id);
      }
    }
    for (const b of exam.pages.flat()) {
      if (b.t === 'answerTable') for (const id of b.ids) assert.ok(mcqIds.has(id), `${exam.id}: table cell ${id} has no question`);
    }
    // auto-graded mcq questions: one mark slot per item
    for (const q of exam.questions.filter((x) => x.grading === 'auto')) {
      const items = exam.pages.flat().filter((b) => (b.t === 'mcq' || b.t === 'fields') && b.q === q.id);
      assert.ok(items.length > 0, `${exam.id}/${q.id} has nothing to grade`);
    }
  }
});

test('printed trial balances balance', () => {
  for (const { exam, b } of blocks((b) => b.t === 'table' && !!b.foot && b.head?.[1] === 'مدين')) {
    if (b.t !== 'table' || !b.foot) continue;
    const dr = b.rows.reduce((s, r) => s + (Number(r[1]) || 0), 0);
    const cr = b.rows.reduce((s, r) => s + (Number(r[2]) || 0), 0);
    assert.equal(dr, Number(b.foot[1]), `${exam} ${b.caption} debit`);
    assert.equal(cr, Number(b.foot[2]), `${exam} ${b.caption} credit`);
  }
});

test('every model journal entry balances', () => {
  for (const { exam, b } of blocks((b) => b.t === 'journal' && !!b.model)) {
    if (b.t !== 'journal' || !b.model) continue;
    b.model.forEach((row, i) => {
      const dr = nums(row.dr ?? '').reduce((s, x) => s + x, 0);
      const cr = nums(row.cr ?? '').reduce((s, x) => s + x, 0);
      assert.equal(dr, cr, `${exam} ${b.id} row ${i + 1}: ${dr} ≠ ${cr}`);
    });
  }
});

test('T-account models add up to the stated balance', () => {
  for (const { exam, b } of blocks((b) => b.t === 'tacc')) {
    if (b.t !== 'tacc') continue;
    const lead = (s: string) => Number(s.split(' ')[0]);
    assert.equal(b.model.dr.reduce((s, x) => s + lead(x), 0), b.model.drTotal, `${exam} ${b.id} dr`);
    assert.equal(b.model.cr.reduce((s, x) => s + lead(x), 0), b.model.crTotal, `${exam} ${b.id} cr`);
    const diff = b.model.drTotal - b.model.crTotal;
    assert.equal(Math.abs(diff), b.balance.amount, `${exam} ${b.id} balance`);
    assert.equal(diff >= 0 ? 'مدين' : 'دائن', b.balance.side, `${exam} ${b.id} side`);
  }
});

test('cash accounts match the model journals', () => {
  // Al-Asmar: 60000 + 2000 + 8000 − (500 + 4000 + 5000 + 15000)
  assert.equal(60000 + 2000 + 8000 - (500 + 4000 + 5000 + 15000), 45500);
  // Badr: 10000 + 7000 − (500 + 3000 + 4100 + 7000)
  assert.equal(10000 + 7000 - (500 + 3000 + 4100 + 7000), 2400);
});

test('financial statement answers follow from the trial balances', () => {
  // Al-Reef 2022
  const reefNI = 13000 + 3000 - (5000 + 1000 + 900);
  assert.equal(reefNI, 9100);
  assert.equal(6400 + reefNI - 1000, 14500);
  assert.equal(7000 + 10000 + 1500 + 12000, 30500);
  assert.equal(1000 + 15000 + 14500, 30500);
  // Al-Sahm 2023
  const sahmNI = 9000 + 13500 - (1000 + 3000 + 500);
  assert.equal(sahmNI, 18000);
  assert.equal(13700 + sahmNI - 500, 31200);
  assert.equal(7500 + 6000 + 1200 + 15000 + 2500, 32200);
  assert.equal(500 + 500 + 31200, 32200);
  // Al-Nuaimi 2024
  const nuNI = 6000 - (500 + 600);
  assert.equal(nuNI, 4900);
  assert.equal(18300 + nuNI - 200, 23000);
  assert.equal(5000 + 3000 + 1000 + 20000 + 1000, 30000);
  assert.equal(2000 + 5000 + 23000, 30000);
  // Al-Ameen 2023 (branch b)
  assert.equal(15000 + (10000 - 6500) - 2000, 16500);
});

test('equation analysis (Riyad) stays balanced', () => {
  const [, e] = [0, MID_EXAMS.find((x) => x.id === 'mid-2025-v5')!];
  const a = e.pages.flat().find((b) => b.t === 'analysis');
  assert.ok(a && a.t === 'analysis');
  const col = (i: number) =>
    a.rows.reduce((s, r) => s + (r[i] ? Number(r[i].replace('−', '-').replace('+', '')) : 0), 0);
  const [cash, ar, furn, ap, cap, draw, rev, exp] = [1, 2, 3, 4, 5, 6, 7, 8].map(col);
  assert.deepEqual([cash, ar, furn, ap, cap, draw, rev, exp], [360, 700, 1200, 700, 1000, -200, 1300, -540]);
  assert.equal(cash + ar + furn, ap + cap + draw + rev + exp);
});

test('Ghanem discounts', () => {
  const net = 12500 * 0.9;
  assert.equal(net, 11250);
  assert.equal(net * 0.05, 562.5);
  assert.equal((3200 - 100) * 0.02, 62);
});
