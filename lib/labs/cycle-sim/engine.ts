/**
 * Grading, posting and reporting engine for the accounting-cycle simulation.
 * Pure functions, integer fils only, no floating-point money.
 */
import { SIM_ACCOUNTS, SimAccount, getSimAccount, formatJod } from './accounts';
import type { EntryTask, ExpectedLine, PracticeCase } from './case-alnoor';

export interface StudentLine {
  key: string;
  accountId: string;
  side: 'debit' | 'credit';
  /** fils, or null while the amount field is empty/invalid */
  amount: number | null;
}

export type IssueKind =
  | 'incomplete'
  | 'unbalanced'
  | 'wrong_side'
  | 'missing_account'
  | 'extra_account'
  | 'wrong_amount';

export interface GradeIssue {
  kind: IssueKind;
  accountId?: string;
  messageAr: string;
}

export interface GradeResult {
  correct: boolean;
  balanced: boolean;
  totalDebit: number;
  totalCredit: number;
  issues: GradeIssue[];
}

const name = (id: string) => getSimAccount(id)?.nameAr ?? id;

function aggregate(lines: { accountId: string; side: 'debit' | 'credit'; amount: number }[]) {
  const map = new Map<string, number>();
  for (const l of lines) {
    const k = `${l.accountId}|${l.side}`;
    map.set(k, (map.get(k) ?? 0) + l.amount);
  }
  return map;
}

/**
 * Grade a student's journal entry.
 * `hintLevel` 0 gives a general diagnosis only; 1+ names the exact accounts.
 * This mirrors scaffolded feedback in simulation-based learning:
 * first prompt the learner to reason, then give targeted guidance.
 */
export function gradeEntry(
  studentLines: StudentLine[],
  expected: ExpectedLine[],
  hintLevel = 0
): GradeResult {
  const issues: GradeIssue[] = [];
  const filled = studentLines.filter((l) => l.accountId && l.amount !== null && l.amount > 0);

  if (filled.length < studentLines.length || filled.length < 2) {
    issues.push({
      kind: 'incomplete',
      messageAr:
        filled.length < 2
          ? 'القيد يحتاج طرفاً مديناً وطرفاً دائناً على الأقل، مع حساب ومبلغ لكل سطر.'
          : 'يوجد سطر بدون حساب أو بمبلغ غير صالح. أكمله أو احذفه.',
    });
  }

  const totalDebit = filled.filter((l) => l.side === 'debit').reduce((s, l) => s + (l.amount ?? 0), 0);
  const totalCredit = filled.filter((l) => l.side === 'credit').reduce((s, l) => s + (l.amount ?? 0), 0);
  const balanced = totalDebit === totalCredit && totalDebit > 0;

  if (!balanced && filled.length >= 2) {
    issues.push({
      kind: 'unbalanced',
      messageAr: `القيد غير متوازن: المدين ${formatJod(totalDebit)} والدائن ${formatJod(totalCredit)} (الفرق ${formatJod(Math.abs(totalDebit - totalCredit))}).`,
    });
  }

  const got = aggregate(filled.map((l) => ({ accountId: l.accountId, side: l.side, amount: l.amount as number })));
  const want = aggregate(expected);

  const accountIssues: GradeIssue[] = [];
  for (const [k, amount] of want) {
    const [accountId, side] = k.split('|') as [string, 'debit' | 'credit'];
    const opposite = `${accountId}|${side === 'debit' ? 'credit' : 'debit'}`;
    if (got.has(k)) {
      if (got.get(k) !== amount) {
        accountIssues.push({
          kind: 'wrong_amount',
          accountId,
          messageAr: `مبلغ «${name(accountId)}» غير صحيح. راجع أرقام المستند.`,
        });
      }
    } else if (got.has(opposite)) {
      accountIssues.push({
        kind: 'wrong_side',
        accountId,
        messageAr: `«${name(accountId)}» في الطرف الخطأ. هل زاد الحساب أم نقص؟ وما طبيعة رصيده؟`,
      });
    } else {
      accountIssues.push({
        kind: 'missing_account',
        accountId,
        messageAr: `ينقص القيد حساب «${name(accountId)}».`,
      });
    }
  }
  for (const k of got.keys()) {
    const [accountId, side] = k.split('|') as [string, 'debit' | 'credit'];
    const opposite = `${accountId}|${side === 'debit' ? 'credit' : 'debit'}`;
    if (!want.has(k) && !want.has(opposite)) {
      accountIssues.push({
        kind: 'extra_account',
        accountId,
        messageAr: `حساب «${name(accountId)}» لا يتأثر بهذه العملية.`,
      });
    }
  }

  if (accountIssues.length > 0) {
    if (hintLevel >= 1) {
      issues.push(...accountIssues);
    } else {
      const wrongCount = accountIssues.length;
      issues.push({
        kind: accountIssues[0].kind,
        messageAr: `يوجد ${wrongCount === 1 ? 'خطأ واحد' : `${wrongCount} أخطاء`} في اختيار الحسابات أو أطرافها أو مبالغها. اسأل نفسك: ما الذي زاد وما الذي نقص؟`,
      });
    }
  }

  return {
    correct: issues.length === 0,
    balanced,
    totalDebit,
    totalCredit,
    issues,
  };
}

// ---------------------------------------------------------------- ledger

export interface PostedEntry {
  taskId: string;
  date: string;
  titleAr: string;
  lines: ExpectedLine[];
}

export interface LedgerAccount {
  account: SimAccount;
  debits: { taskId: string; date: string; amount: number }[];
  credits: { taskId: string; date: string; amount: number }[];
  totalDebit: number;
  totalCredit: number;
  /** signed balance in the account's normal direction */
  balance: number;
}

export function buildLedger(entries: PostedEntry[]): LedgerAccount[] {
  const map = new Map<string, LedgerAccount>();
  for (const e of entries) {
    for (const l of e.lines) {
      const account = getSimAccount(l.accountId);
      if (!account) continue;
      let row = map.get(account.id);
      if (!row) {
        row = { account, debits: [], credits: [], totalDebit: 0, totalCredit: 0, balance: 0 };
        map.set(account.id, row);
      }
      const posting = { taskId: e.taskId, date: e.date, amount: l.amount };
      if (l.side === 'debit') {
        row.debits.push(posting);
        row.totalDebit += l.amount;
      } else {
        row.credits.push(posting);
        row.totalCredit += l.amount;
      }
    }
  }
  const rows = [...map.values()];
  for (const r of rows) {
    r.balance =
      r.account.normal === 'debit' ? r.totalDebit - r.totalCredit : r.totalCredit - r.totalDebit;
  }
  const order = new Map(SIM_ACCOUNTS.map((a, i) => [a.id, i]));
  return rows.sort((a, b) => (order.get(a.account.id) ?? 0) - (order.get(b.account.id) ?? 0));
}

export interface TrialBalanceRow {
  account: SimAccount;
  debit: number;
  credit: number;
}

export function buildTrialBalance(ledger: LedgerAccount[]) {
  const rows: TrialBalanceRow[] = ledger
    .map((r) => {
      const net = r.totalDebit - r.totalCredit;
      return { account: r.account, debit: net > 0 ? net : 0, credit: net < 0 ? -net : 0 };
    })
    .filter((r) => r.debit !== 0 || r.credit !== 0);
  const totalDebit = rows.reduce((s, r) => s + r.debit, 0);
  const totalCredit = rows.reduce((s, r) => s + r.credit, 0);
  return { rows, totalDebit, totalCredit, balanced: totalDebit === totalCredit };
}

// ------------------------------------------------------------ statements

export interface StatementLine {
  account: SimAccount;
  amount: number;
}

export interface FinancialStatements {
  income: StatementLine[];
  expenses: StatementLine[];
  totalIncome: number;
  totalExpenses: number;
  profit: number;
  openingCapital: number;
  drawings: number;
  closingCapital: number;
  currentAssets: StatementLine[];
  nonCurrentAssets: StatementLine[];
  currentLiabilities: StatementLine[];
  nonCurrentLiabilities: StatementLine[];
  totalCurrentAssets: number;
  totalNonCurrentAssets: number;
  totalAssets: number;
  totalCurrentLiabilities: number;
  totalNonCurrentLiabilities: number;
  totalLiabilities: number;
  totalLiabilitiesAndEquity: number;
  /** Assets = Liabilities + Equity */
  articulates: boolean;
}

export function buildStatements(ledger: LedgerAccount[]): FinancialStatements {
  const pick = (section: SimAccount['section']) =>
    ledger
      .filter((r) => r.account.section === section && r.balance !== 0)
      .map((r) => ({
        account: r.account,
        // contra accounts are shown as negatives inside their group
        amount: r.account.contra && section !== 'drawings' ? -r.balance : r.balance,
      }));
  const sum = (lines: StatementLine[]) => lines.reduce((s, l) => s + l.amount, 0);

  const income = pick('income');
  const expenses = pick('expense');
  const totalIncome = sum(income);
  const totalExpenses = sum(expenses);
  const profit = totalIncome - totalExpenses;

  const openingCapital = ledger.find((r) => r.account.id === 'capital')?.balance ?? 0;
  const drawings = ledger.find((r) => r.account.id === 'drawings')?.balance ?? 0;
  const closingCapital = openingCapital + profit - drawings;

  const currentAssets = pick('current_asset');
  const nonCurrentAssets = pick('non_current_asset');
  const currentLiabilities = pick('current_liability');
  const nonCurrentLiabilities = pick('non_current_liability');

  const totalCurrentAssets = sum(currentAssets);
  const totalNonCurrentAssets = sum(nonCurrentAssets);
  const totalAssets = totalCurrentAssets + totalNonCurrentAssets;
  const totalCurrentLiabilities = sum(currentLiabilities);
  const totalNonCurrentLiabilities = sum(nonCurrentLiabilities);
  const totalLiabilities = totalCurrentLiabilities + totalNonCurrentLiabilities;
  const totalLiabilitiesAndEquity = totalLiabilities + closingCapital;

  return {
    income,
    expenses,
    totalIncome,
    totalExpenses,
    profit,
    openingCapital,
    drawings,
    closingCapital,
    currentAssets,
    nonCurrentAssets,
    currentLiabilities,
    nonCurrentLiabilities,
    totalCurrentAssets,
    totalNonCurrentAssets,
    totalAssets,
    totalCurrentLiabilities,
    totalNonCurrentLiabilities,
    totalLiabilities,
    totalLiabilitiesAndEquity,
    articulates: totalAssets === totalLiabilitiesAndEquity,
  };
}

export function statementAnswer(
  s: FinancialStatements,
  id: 'profit' | 'total_assets' | 'total_liabilities' | 'closing_capital'
): number {
  switch (id) {
    case 'profit':
      return s.profit;
    case 'total_assets':
      return s.totalAssets;
    case 'total_liabilities':
      return s.totalLiabilities;
    case 'closing_capital':
      return s.closingCapital;
  }
}

// --------------------------------------------------------------- scoring

/**
 * Points for one journal task: rewards first-try accuracy, costs 1 per hint,
 * and never drops to zero for a learner who persists to the right answer.
 */
export function entryPoints(wrongAttempts: number, revealed: boolean, hintsUsed = 0): number {
  if (revealed) return 1;
  const base = wrongAttempts === 0 ? 10 : wrongAttempts === 1 ? 7 : wrongAttempts === 2 ? 5 : 3;
  return Math.max(2, base - hintsUsed);
}

export function statementPoints(wrongAttempts: number, revealed: boolean): number {
  if (revealed) return 1;
  return Math.max(2, 5 - wrongAttempts);
}

export const ETHICS_POINTS = { correctFirst: 20, correctLater: 10 } as const;

export function maxScore(c: PracticeCase): number {
  return c.tasks.length * 10 + c.statementQuestions.length * 5 + ETHICS_POINTS.correctFirst;
}

/** XP added to the accounting lab on first completion (scaled by accuracy). */
export const MAX_CASE_XP = 150;

export function xpForScore(score: number, max: number): number {
  if (max <= 0) return 0;
  return Math.round((Math.max(0, Math.min(score, max)) / max) * MAX_CASE_XP);
}

export function toPosted(task: EntryTask): PostedEntry {
  return { taskId: task.id, date: task.date, titleAr: task.titleAr, lines: task.expected };
}
