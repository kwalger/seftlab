/**
 * Journal, ledger and trial balance for the Accounting 1 course lab.
 * Pure functions over whole-dinar amounts.
 */
import { accName, acc, type Side } from './accounts';

export interface Line {
  accountId: string;
  side: Side;
  amount: number;
}

export interface JournalTask {
  id: string;
  /** "1/5" as written in the instructor's files */
  date: string;
  textAr: string;
  lines: Line[];
  explainAr: string;
}

export interface Posting {
  date: string;
  amount: number;
  /** what the doctor writes in the T-account: «إلى ح/ رأس المال», «من مذكورين» */
  labelAr: string;
}

export interface LedgerAccount {
  accountId: string;
  debits: Posting[];
  credits: Posting[];
  totalDebit: number;
  totalCredit: number;
  /** absolute balance */
  balance: number;
  /** side of the balance; null when the account is closed (balance 0) */
  balanceSide: Side | null;
}

function counterLabel(task: JournalTask, line: Line): string {
  const others = task.lines.filter((l) => l.side !== line.side);
  const name = others.length === 1 ? `ح/ ${accName(others[0].accountId)}` : 'مذكورين';
  // debit-side postings read «إلى ح/ ...», credit-side postings read «من ح/ ...»
  return line.side === 'debit' ? `إلى ${name}` : `من ${name}`;
}

export function buildLedger(tasks: JournalTask[]): LedgerAccount[] {
  const map = new Map<string, LedgerAccount>();
  for (const t of tasks) {
    for (const l of t.lines) {
      let row = map.get(l.accountId);
      if (!row) {
        row = { accountId: l.accountId, debits: [], credits: [], totalDebit: 0, totalCredit: 0, balance: 0, balanceSide: null };
        map.set(l.accountId, row);
      }
      const p = { date: t.date, amount: l.amount, labelAr: counterLabel(t, l) };
      if (l.side === 'debit') {
        row.debits.push(p);
        row.totalDebit += l.amount;
      } else {
        row.credits.push(p);
        row.totalCredit += l.amount;
      }
    }
  }
  for (const r of map.values()) {
    const net = r.totalDebit - r.totalCredit;
    r.balance = Math.abs(net);
    r.balanceSide = net > 0 ? 'debit' : net < 0 ? 'credit' : null;
  }
  return [...map.values()];
}

export function ledgerOf(ledger: LedgerAccount[], id: string): LedgerAccount {
  const r = ledger.find((x) => x.accountId === id);
  if (!r) throw new Error(`No ledger account ${id}`);
  return r;
}

export interface TbRow {
  accountId: string;
  debit: number;
  credit: number;
}

/** Trial balance by totals (ميزان المراجعة بالمجاميع). */
export function trialByTotals(ledger: LedgerAccount[], order: string[]): { rows: TbRow[]; total: [number, number] } {
  const rows = order.map((id) => {
    const r = ledgerOf(ledger, id);
    return { accountId: id, debit: r.totalDebit, credit: r.totalCredit };
  });
  return { rows, total: [rows.reduce((s, r) => s + r.debit, 0), rows.reduce((s, r) => s + r.credit, 0)] };
}

/** Trial balance by balances (ميزان المراجعة بالأرصدة). */
export function trialByBalances(ledger: LedgerAccount[], order: string[]): { rows: TbRow[]; total: [number, number] } {
  const rows = order.map((id) => {
    const r = ledgerOf(ledger, id);
    return {
      accountId: id,
      debit: r.balanceSide === 'debit' ? r.balance : 0,
      credit: r.balanceSide === 'credit' ? r.balance : 0,
    };
  });
  return { rows, total: [rows.reduce((s, r) => s + r.debit, 0), rows.reduce((s, r) => s + r.credit, 0)] };
}

/** Net income, ending capital and the statement of financial position totals from balances. */
export function statementsFrom(ledger: LedgerAccount[]) {
  const signed = (id: string) => {
    const r = ledger.find((x) => x.accountId === id);
    if (!r) return 0;
    const a = acc(id);
    return a.normal === 'debit' ? r.totalDebit - r.totalCredit : r.totalCredit - r.totalDebit;
  };
  const ids = ledger.map((r) => r.accountId);
  const of = (pred: (id: string) => boolean) => ids.filter(pred).reduce((s, id) => s + signed(id), 0);
  const revenue = of((id) => acc(id).group === 'revenue');
  const expenses = of((id) => acc(id).group === 'expense');
  const netIncome = revenue - expenses;
  const capital = signed('capital');
  const drawings = signed('drawings');
  const endingCapital = capital + netIncome - drawings;
  const currentAssets = of((id) => acc(id).group === 'asset' && acc(id).sub === 'current');
  const nonCurrentAssets = of((id) => acc(id).group === 'asset' && acc(id).sub === 'non_current');
  const liabilities = of((id) => acc(id).group === 'liability');
  return {
    revenue,
    expenses,
    netIncome,
    capital,
    drawings,
    endingCapital,
    currentAssets,
    nonCurrentAssets,
    totalAssets: currentAssets + nonCurrentAssets,
    liabilities,
    totalLiabilitiesAndEquity: liabilities + endingCapital,
  };
}
