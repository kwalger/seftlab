/** مختبر التطبيق العملي (محاسبة 1 و2): أنواع البيانات. كل الحسابات والتصحيح تتم على جهاز المستخدم. */
export type AccId = string;
export type AccType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';

export interface Account {
  id: AccId;
  code: string;
  name: string;
  type: AccType;
  /** الجانب الطبيعي للرصيد: D مدين، C دائن (الحسابات المقابلة عكس نوعها) */
  normal: 'D' | 'C';
  group: string;
}

export interface ExpLine {
  acc: AccId;
  d?: number;
  c?: number;
}

export interface JournalStep {
  kind: 'journal';
  id: string;
  title: string;
  narrative: string;
  expected: ExpLine[];
  explain: string;
}

export type Cell = { given: string } | { ans: number; tol?: number; unit?: string };

export interface TableRow {
  label: string;
  cells: Cell[];
  emphasis?: boolean;
}

export interface TableStep {
  kind: 'table';
  id: string;
  title: string;
  note?: string;
  cols: string[];
  rows: TableRow[];
  explain: string;
}

export type Step = JournalStep | TableStep;

export type CaseId =
  | 'a1-cycle'
  | 'a1-adjusting'
  | 'a1-merch'
  | 'a1-closing'
  | 'a1-bank'
  | 'a1-receivables'
  | 'a1-depreciation'
  | 'a1-inventory'
  | 'a1-petty'
  | 'a2-partnership'
  | 'a2-corporation'
  | 'a2-bonds'
  | 'a2-cashflow'
  | 'a2-ratios';

export interface PracticeCase {
  id: CaseId;
  seed: number;
  unit: 1 | 2;
  title: string;
  scenario: string[];
  steps: Step[];
}

export interface CaseMeta {
  id: CaseId;
  unit: 1 | 2;
  title: string;
  topic: string;
  summary: string;
  ref?: string;
  minutes: number;
  build: (seed: number) => PracticeCase;
}

export interface LineAns {
  acc: string;
  side: 'D' | 'C';
  amount: string;
}

export interface GradeOut {
  score: number;
  correct: boolean;
  feedback: string[];
  /** للجداول: نتيجة كل خلية (undefined للخلايا المعطاة) */
  cells?: (boolean | undefined)[][];
}
