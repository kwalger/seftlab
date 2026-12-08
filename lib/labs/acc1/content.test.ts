import test from 'node:test';
import assert from 'node:assert/strict';
import { acc, ACC1_ACCOUNTS, parseAmount } from './accounts';
import { buildLedger, ledgerOf, statementsFrom, trialByBalances, trialByTotals } from './books';
import { COMPOUND, EQ_CASES, NATURE_DECK, UFUQ } from './content';
import { gradeAnalysis, gradeEntry, gradeEquationRow, gradeFields, normalizeCell, rowSides } from './grading';

test('every account used in the content exists and drawings increase on the debit side', () => {
  for (const id of NATURE_DECK) acc(id);
  assert.equal(acc('drawings').normal, 'debit');
  assert.equal(acc('payables').normal, 'credit');
  assert.equal(new Set(ACC1_ACCOUNTS.map((a) => a.id)).size, ACC1_ACCOUNTS.length);
});

test('amount parsing accepts the instructor notation', () => {
  assert.equal(parseAmount('540-'), -540);
  assert.equal(parseAmount('-540'), -540);
  assert.equal(parseAmount('600+'), 600);
  assert.equal(parseAmount('(3000)'), -3000);
  assert.equal(parseAmount('٢٬٥٠٠'.replace('٬', ',')), 2500);
  assert.equal(parseAmount('26,500'), 26500);
  assert.equal(parseAmount('abc'), null);
});

test('chapter-two cases: every row keeps the equation, balances match the instructor', () => {
  const totals: Record<string, number> = { rowad: 7360, waqe: 18050, handasia: 12300 };
  for (const c of EQ_CASES) {
    const bal: Record<string, number> = {};
    for (const r of c.rows) {
      const values: Record<string, number> = {};
      for (const col of c.columns) values[col.id] = normalizeCell(col, r.changes[col.id] ?? 0);
      const { assets, claims } = rowSides(c.columns, values);
      assert.equal(assets, claims, `${c.id} row ${r.id}`);
      for (const k of Object.keys(values)) bal[k] = (bal[k] ?? 0) + values[k];
      // the expected row passes its own grader
      assert.ok(gradeEquationRow(c.columns, r.changes, r.changes, true).correct);
    }
    const assets = c.columns.filter((x) => x.block === 'asset').reduce((s, x) => s + bal[x.id], 0);
    assert.equal(assets, totals[c.id], c.id);

    const f = (sid: string, fid: string) => c.statements.find((s) => s.id === sid)!.fields.find((x) => x.id === fid)!.expected as number;
    const revenue = bal.revenue;
    const expense = -bal.expense;
    assert.equal(f('is', 'rev'), revenue);
    assert.equal(f('is', 'texp'), expense);
    assert.equal(f('is', 'ni'), revenue - expense);
    const endCap = bal.capital + revenue - expense + bal.drawings;
    assert.equal(f('eq', 'cap1'), endCap);
    assert.equal(f('sfp', 'cap'), endCap);
    assert.equal(f('sfp', 'ta'), assets);
    assert.equal(f('sfp', 'tle'), assets);
    // detailed expenses add up to the total
    const lines = c.statements[0].fields.filter((x) => x.indent === 1);
    assert.equal(lines.reduce((s, x) => s + (x.expected as number), 0), expense);
  }
  // the rowad case: the doctor's balances row
  assert.deepEqual(
    (() => {
      const c = EQ_CASES[0];
      const b: Record<string, number> = {};
      for (const r of c.rows) for (const [k, v] of Object.entries(r.changes)) b[k] = (b[k] ?? 0) + v;
      return b;
    })(),
    { cash: 4460, capital: 6000, computers: 1000, furniture: 1200, notes_payable: 800, revenue: 1300, drawings: -200, receivables: 700, expense: -540 }
  );
});

test('Al-Ufuq: ledger, both trial balances and the statements match the solution', () => {
  const ledger = buildLedger(UFUQ.journal);
  const cash = ledgerOf(ledger, 'cash');
  assert.equal(cash.totalDebit, 37000);
  assert.equal(cash.totalCredit, 10500);
  assert.equal(cash.balance, 26500);
  assert.equal(cash.balanceSide, 'debit');
  assert.deepEqual(trialByTotals(ledger, UFUQ.tbOrder).total, [54500, 54500]);
  assert.deepEqual(trialByBalances(ledger, UFUQ.tbOrder).total, [42000, 42000]);
  assert.equal(UFUQ.tbOrder.length, ledger.length);

  const s = statementsFrom(ledger);
  assert.equal(s.netIncome, 5000);
  assert.equal(s.endingCapital, 35000);
  assert.equal(s.currentAssets, 29000);
  assert.equal(s.nonCurrentAssets, 10000);
  assert.equal(s.totalAssets, 39000);
  assert.equal(s.totalLiabilitiesAndEquity, 39000);
  const sfp = Object.fromEntries(UFUQ.positionStatement.map((x) => [x.id, x.expected]));
  assert.equal(sfp.tca, s.currentAssets);
  assert.equal(sfp.ta, s.totalAssets);
  assert.equal(UFUQ.incomeStatement.find((x) => x.id === 'ni')!.expected, s.netIncome);

  // analysis and journal agree, and transaction 10 has no entry
  for (const row of UFUQ.analysis) {
    const j = UFUQ.journal.find((t) => t.id === row.id);
    if (!row.sides) {
      assert.equal(j, undefined);
      continue;
    }
    assert.ok(j);
    for (const side of row.sides) assert.ok(j!.lines.some((l) => l.accountId === side.accountId && l.side === side.side));
  }
});

test('graders accept the expected answers and explain a wrong side', () => {
  for (const t of UFUQ.journal) assert.ok(gradeEntry(t.lines, t.lines, true).correct);
  const swapped = UFUQ.journal[2].lines.map((l) => ({ ...l, side: l.side === 'debit' ? ('credit' as const) : ('debit' as const) }));
  const fb = gradeEntry(swapped, UFUQ.journal[2].lines, true);
  assert.equal(fb.correct, false);
  assert.ok(fb.messages.some((m) => m.includes('الذمم الدائنة') && m.includes('دائن')));

  const row10 = UFUQ.analysis[9];
  assert.ok(gradeAnalysis({ isTransaction: false, sides: [] }, row10.sides, true).correct);
  assert.equal(gradeAnalysis({ isTransaction: true, sides: [] }, row10.sides, true).correct, false);

  const row3 = UFUQ.analysis[2];
  const ok = gradeAnalysis(
    {
      isTransaction: true,
      sides: [
        { accountId: 'payables', group: 'liability', change: 'inc', side: 'credit' },
        { accountId: 'computers', group: 'asset', change: 'inc', side: 'debit' },
      ],
    },
    row3.sides,
    true
  );
  assert.ok(ok.correct, ok.messages.join(' | '));

  assert.ok(gradeFields(UFUQ.equityStatement, { cap0: '30,000', ni: '5000', drw: '', cap1: '35000' }, parseAmount).correct);
  assert.deepEqual(gradeFields(UFUQ.equityStatement, { cap0: '30000', ni: '5000', drw: '', cap1: '30000' }, parseAmount).wrong, ['cap1']);
});

test('chapter-three compound exercises match the solution', () => {
  const [ex2, ex3] = COMPOUND;
  for (const ex of COMPOUND) {
    for (const t of ex.tasks) {
      const dr = t.lines.filter((l) => l.side === 'debit').reduce((s, l) => s + l.amount, 0);
      const cr = t.lines.filter((l) => l.side === 'credit').reduce((s, l) => s + l.amount, 0);
      assert.equal(dr, cr, `${ex.id}/${t.id}`);
    }
  }
  const cash2 = ledgerOf(buildLedger(ex2.tasks), 'cash');
  assert.equal(cash2.balance, 43870);
  assert.equal(Math.max(cash2.totalDebit, cash2.totalCredit), 52800);
  // compound entries post as «من مذكورين» / «إلى مذكورين»
  assert.ok(cash2.credits.some((p) => p.labelAr === 'من مذكورين' && p.amount === 630));

  const l3 = buildLedger(ex3.tasks);
  assert.equal(ledgerOf(l3, 'cash').balance, 13600);
  assert.equal(Math.max(ledgerOf(l3, 'cash').totalDebit, ledgerOf(l3, 'cash').totalCredit), 22500);
  assert.deepEqual(trialByBalances(l3, ex3.tbOrder!).total, [26500, 26500]);
  assert.equal(ex3.ledgerAccounts.length, l3.length);
});
