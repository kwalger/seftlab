export type AccountCategory =
  | 'assets'
  | 'liabilities'
  | 'equity'
  | 'revenues'
  | 'expenses';

export type NormalBalance = 'debit' | 'credit';

export interface AccountDefinition {
  id: string;
  code: string;
  nameAr: string;
  category: AccountCategory;
  categoryLabelAr: string;
  normalBalance: NormalBalance;
  description: string;
}

export type JournalEntryType = 'simple' | 'compound';

export interface JournalLine {
  id: string;
  accountId: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  id: string;
  date: string;
  type: JournalEntryType;
  description: string;
  lines: JournalLine[];
  posted: boolean;
  postedAt?: string;
  exerciseTransactionId?: string;
}

export interface JournalEntryValidation {
  isValid: boolean;
  isBalanced: boolean;
  hasEmptyAccount: boolean;
  hasDualSidedLine: boolean;
  hasZeroOnlyLines: boolean;
  hasBothSides: boolean;
  totalDebit: number;
  totalCredit: number;
  difference: number;
  resolvedType: JournalEntryType;
  errors: string[];
  academicLines: string[];
}

export interface LedgerSideRow {
  id: string;
  entryId: string;
  date: string;
  amount: number;
  counterLabel: string;
  description: string;
}

export interface TAccountBalancing {
  debitTotal: number;
  creditTotal: number;
  grandTotal: number;
  carriedBalanceAmount: number;
  carriedBalanceSide: 'debit' | 'credit' | 'none';
  broughtBalanceAmount: number;
  broughtBalanceSide: 'debit' | 'credit' | 'none';
  balanceType: 'رصيد مدين' | 'رصيد دائن' | 'حساب مقفل';
}

export interface TAccountLedger {
  account: AccountDefinition;
  debitRows: LedgerSideRow[];
  creditRows: LedgerSideRow[];
  balancing: TAccountBalancing;
}

export type TrialBalanceMode = 'totals' | 'balances';

export interface TrialBalanceRow {
  accountId: string;
  accountCode: string;
  accountNameAr: string;
  category: AccountCategory;
  totalDebit: number;
  totalCredit: number;
  debitBalance: number;
  creditBalance: number;
}

export interface TrialBalanceReport {
  rows: TrialBalanceRow[];
  sumTotalDebit: number;
  sumTotalCredit: number;
  sumDebitBalance: number;
  sumCreditBalance: number;
  isTotalsBalanced: boolean;
  isBalancesBalanced: boolean;
  postedEntriesCount: number;
  unpostedEntriesCount: number;
}

export interface ExpectedJournalLine {
  accountId: string;
  debit: number;
  credit: number;
}

export interface ExpectedJournalEntry {
  transactionId: string;
  date: string;
  title: string;
  description: string;
  entryType: JournalEntryType;
  lines: ExpectedJournalLine[];
  hintAr: string;
}

export interface ExerciseTransactionPrompt {
  id: string;
  date: string;
  textAr: string;
  amountHint?: string;
}

export interface AccountingExercise {
  id: string;
  number: number;
  title: string;
  topicTag: string;
  difficulty: 'أساسي' | 'متوسط' | 'شامل';
  description: string;
  transactions: ExerciseTransactionPrompt[];
  expectedEntries: ExpectedJournalEntry[];
}

export type AuditTransactionStatus =
  | 'correct'
  | 'partial'
  | 'wrong'
  | 'missing'
  | 'unposted';

export interface AuditFeedbackItem {
  transactionId: string;
  date: string;
  title: string;
  status: AuditTransactionStatus;
  scorePct: number;
  reasonAr: string;
  matchedEntryId?: string;
  modelAcademicLines: string[];
}

export interface ExerciseAuditResult {
  exerciseId: string;
  totalTransactions: number;
  correctCount: number;
  postedMatchedCount: number;
  overallScorePct: number;
  isPerfect: boolean;
  summaryAr: string;
  items: AuditFeedbackItem[];
  extraUnbalancedCount: number;
  unpostedCount: number;
}

export interface LabSubmissionReceipt {
  id: string;
  exerciseId: string;
  exerciseTitle: string;
  scorePct: number;
  submittedAt: string;
  storageMode: 'firestore' | 'local';
  entriesCount: number;
  postedCount: number;
}

export type LabTabId = 'journal' | 'ledger' | 'trial-balance' | 'accounts';

export interface LabWorkspaceDraft {
  version: number;
  activeExerciseId: string;
  entriesByExercise: Record<string, JournalEntry[]>;
  trialBalanceMode: TrialBalanceMode;
  activeTab: LabTabId;
  lastSavedAt: string | null;
  submissions: LabSubmissionReceipt[];
}

export interface LabState extends LabWorkspaceDraft {
  hydrated: boolean;
  lastAudit: ExerciseAuditResult | null;
  isSubmitting: boolean;
}

export type LabAction =
  | { type: 'HYDRATE_DRAFT'; payload: Partial<LabWorkspaceDraft> }
  | { type: 'SELECT_EXERCISE'; exerciseId: string }
  | { type: 'SET_ACTIVE_TAB'; tab: LabTabId }
  | { type: 'SET_TRIAL_BALANCE_MODE'; mode: TrialBalanceMode }
  | { type: 'ADD_ENTRY'; entry: JournalEntry }
  | { type: 'UPDATE_ENTRY'; entryId: string; entry: JournalEntry }
  | { type: 'DELETE_ENTRY'; entryId: string }
  | { type: 'POST_ENTRY'; entryId: string; postedAt: string }
  | { type: 'POST_ALL_BALANCED'; entryIds: string[]; postedAt: string }
  | { type: 'UNPOST_ENTRY'; entryId: string }
  | { type: 'RESET_EXERCISE_ENTRIES'; entries: JournalEntry[] }
  | { type: 'SET_AUDIT_RESULT'; audit: ExerciseAuditResult | null }
  | { type: 'SET_SUBMITTING'; isSubmitting: boolean }
  | {
      type: 'RECORD_SUBMISSION';
      receipt: LabSubmissionReceipt;
      audit: ExerciseAuditResult | null;
    };
