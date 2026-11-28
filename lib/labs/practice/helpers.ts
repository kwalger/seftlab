import { accountName } from './accounts';
import { balancesOf, fmt, trialBalance } from './engine';
import type { Cell, ExpLine, JournalStep, TableStep } from './types';

export const D = (acc: string, amt: number): ExpLine => ({ acc, d: amt });
export const Cr = (acc: string, amt: number): ExpLine => ({ acc, c: amt });
export const giv = (v: string | number): Cell => ({ given: typeof v === 'number' ? fmt(v) : v });
export const inp = (ans: number, tol?: number, unit?: string): Cell => ({ ans, tol, unit });
export const f = fmt;

export function jr(
  id: string,
  n: number,
  narrative: string,
  expected: ExpLine[],
  explain: string
): JournalStep {
  return { kind: 'journal', id, title: `المعاملة ${n}`, narrative, expected, explain };
}

/** ميزان مراجعة كجدول: الأرصدة تُحسب من القيود الصحيحة نفسها. */
export function trialBalanceStep(id: string, title: string, entries: ExpLine[][]): TableStep {
  const tb = trialBalance(balancesOf(entries));
  return {
    kind: 'table',
    id,
    title,
    note: 'اكتب رصيد كل حساب في جانبه الطبيعي (مدين أو دائن) واترك الجانب الآخر فارغاً. يمكنك كتابة معادلة مثل =5000+1200.',
    cols: ['مدين', 'دائن'],
    rows: [
      ...tb.rows.map((r) => ({ label: accountName(r.acc), cells: [inp(r.debit), inp(r.credit)] })),
      { label: 'المجموع', emphasis: true, cells: [inp(tb.totalD), inp(tb.totalC)] },
    ],
    explain:
      'ميزان المراجعة يجمع أرصدة الحسابات بعد الترحيل؛ تساوي المجموعين دليل على اتزان الترحيل (لا على صحته المطلقة).',
  };
}
