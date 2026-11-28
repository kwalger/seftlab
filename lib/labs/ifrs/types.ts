export type AccountType = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';

export interface Account {
  code: string;
  ar: string;
  en: string;
  type: AccountType;
  /** الطبيعة الاعتيادية للرصيد */
  normal: 'debit' | 'credit';
}

export interface JournalLine {
  account: string; // account code
  debit: number;
  credit: number;
}

export type ExerciseKind = 'classify' | 'journal' | 'numeric' | 'mcq';

interface ExerciseBase {
  id: string;
  moduleId: ModuleId;
  kind: ExerciseKind;
  prompt: string;
  explanation: string;
  standardRef?: string;
  difficulty: 1 | 2 | 3;
}

export interface ClassifyExercise extends ExerciseBase {
  kind: 'classify';
  items: { label: string; answer: AccountType }[];
}

export interface JournalExercise extends ExerciseBase {
  kind: 'journal';
  accountChoices: string[];
  expected: JournalLine[];
}

export interface NumericField {
  key: string;
  label: string;
  answer: number;
  tolerance: number;
  unit?: string;
}

export interface NumericExercise extends ExerciseBase {
  kind: 'numeric';
  fields: NumericField[];
  table?: { headers: string[]; rows: (string | number)[][] };
}

export interface McqExercise extends ExerciseBase {
  kind: 'mcq';
  options: string[];
  answerIndex: number;
}

export type Exercise = ClassifyExercise | JournalExercise | NumericExercise | McqExercise;

export type StudentAnswer =
  | { kind: 'classify'; values: (AccountType | '')[] }
  | { kind: 'journal'; lines: { account: string; debit: string; credit: string }[] }
  | { kind: 'numeric'; values: Record<string, string> }
  | { kind: 'mcq'; index: number | null };

export interface GradeResult {
  /** 0..1 */
  score: number;
  correct: boolean;
  feedback: string[];
}

export interface ModuleLesson {
  id: string;
  order: number;
  titleAr: string;
  titleEn: string;
  standards: { code: string; title: string }[];
  summary: string;
  keyPoints: string[];
  formulas: string[];
  example: { title: string; lines: string[] };
  note?: string;
}

export const MODULE_IDS = [
  'framework',
  'journal',
  'ledger',
  'adjusting',
  'revenue',
  'inventory',
  'ppe',
  'receivables',
  'leases',
  'statements',
  'ratios',
  'cvp',
  'standards',
] as const;

export type ModuleId = (typeof MODULE_IDS)[number];
