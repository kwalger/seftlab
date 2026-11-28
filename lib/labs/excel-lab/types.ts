import type { AccountCategory } from '@/lib/labs/accounting1/types';

export interface CellAddress {
  row: number;
  col: number;
}

export interface CellRange {
  start: CellAddress;
  end: CellAddress;
}

export type CellAlign = 'right' | 'center' | 'left';

export type CellNumberFormat = 'general' | 'jod' | 'usd' | 'number' | 'percent';

export type CellBorderPreset =
  | 'none'
  | 'all'
  | 'outer'
  | 'double-bottom'
  | 't-top'
  | 't-right'
  | 't-left'
  | 't-both';

export type CellStylePresetId =
  | 'balanced'
  | 'warning'
  | 'error'
  | 'header'
  | 'accent'
  | 'clear';

export type StyleApplyScope = 'selection' | 'row';

export type TemplatePresetId =
  | 'comprehensive'
  | 'capital'
  | 'trade'
  | 'services_2026'
  | 'blank';

export type IncomeStatementStandard = 'IAS1' | 'IFRS18';

export type LabViewMode = 'simplified' | 'advanced';

export type MobilePrimaryTab =
  | 'journal'
  | 'ledger'
  | 'trial-balance'
  | 'statements'
  | 'more';

export interface CellStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontSize?: 11 | 12 | 14 | 16;
  align?: CellAlign;
  bgColor?: string;
  textColor?: string;
  numberFormat?: CellNumberFormat;
  borderTop?: 'thin' | 'thick' | 'double';
  borderRight?: 'thin' | 'thick' | 'double';
  borderBottom?: 'thin' | 'thick' | 'double';
  borderLeft?: 'thin' | 'thick' | 'double';
}

export interface CellData {
  raw: string;
  style?: CellStyle;
}

export interface MergeRange {
  startRow: number;
  endRow: number;
  startCol: number;
  endCol: number;
}

export type WorksheetKind =
  | 'journal'
  | 'ledger'
  | 'trial-balance'
  | 'income-statement'
  | 'balance-sheet'
  | 'equity-changes'
  | 'cash-flows'
  | 'custom';

export interface WorksheetData {
  id: string;
  name: string;
  kind: WorksheetKind;
  rowCount: number;
  colCount: number;
  colWidths: Record<number, number>;
  cells: Record<string, CellData>;
  merges: MergeRange[];
}

export type RibbonTabId = 'file' | 'home' | 'insert' | 'formulas' | 'data';

export type CellPrimitive = string | number | boolean;

export interface EvaluatedCell {
  raw: string;
  value: CellPrimitive;
  numericValue: number | null;
  displayText: string;
  isFormula: boolean;
  error?: string;
}

export interface SelectionStats {
  count: number;
  numericCount: number;
  sum: number;
  average: number;
}

export interface JournalEntryAuditIssue {
  entryRef: string;
  rows: number[];
  debitSum: number;
  creditSum: number;
  difference: number;
  reasonAr: string;
  fixSuggestionAr?: string;
}

export interface AbnormalBalanceWarning {
  accountName: string;
  code: string;
  normalBalance: 'debit' | 'credit';
  actualSide: 'debit' | 'credit';
  amount: number;
  messageAr: string;
  fixSuggestionAr: string;
}

export interface JournalBalanceAudit {
  checkedAt: string;
  entriesScanned: number;
  balancedEntriesCount: number;
  unbalancedEntries: JournalEntryAuditIssue[];
  abnormalBalances: AbnormalBalanceWarning[];
  warningCells: Record<string, string>;
  isAllBalanced: boolean;
  summaryAr: string;
}

export interface StructuredJournalLine {
  id: string;
  accountName: string;
  side: 'debit' | 'credit';
  amount: number;
  description: string;
}

export interface StructuredJournalEntry {
  entryRef: string;
  date: string;
  description: string;
  rows: number[];
  lines: StructuredJournalLine[];
  totalDebit: number;
  totalCredit: number;
  difference: number;
  isBalanced: boolean;
  issuesAr: string[];
}

export interface LedgerBucketView {
  name: string;
  code: string;
  category: AccountCategory;
  categoryLabelAr: string;
  isDrawings: boolean;
  debits: Array<{ date: string; counterLabel: string; amount: number }>;
  credits: Array<{ date: string; counterLabel: string; amount: number }>;
  debitTotal: number;
  creditTotal: number;
  balanceAmount: number;
  balanceSide: 'debit' | 'credit' | 'closed';
  isAbnormalBalance: boolean;
}

export interface StatementLineItem {
  code: string;
  name: string;
  amount: number;
  ifrs18Group?: 'operating' | 'investing' | 'financing';
}

export interface FourFinancialStatementsData {
  incomeStandard: IncomeStatementStandard;
  revenues: StatementLineItem[];
  expenses: StatementLineItem[];
  investingItems: StatementLineItem[];
  financingItems: StatementLineItem[];
  totalRevenues: number;
  totalExpenses: number;
  operatingProfit: number;
  profitBeforeFinancingAndTax: number;
  netFinancingCost: number;
  netIncome: number;
  mpmNoteAr: string;
  assets: StatementLineItem[];
  liabilities: StatementLineItem[];
  equityCapital: StatementLineItem[];
  drawingsAmount: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  isBalanceSheetBalanced: boolean;
  openingCapital: number;
  capitalAdditions: number;
  closingEquity: number;
  operatingCashFlow: number;
  investingCashFlow: number;
  financingCashFlow: number;
  netCashChange: number;
  endingCashAndBank: number;
}

export interface IntegratedStatementsSummary {
  postedEntriesCount: number;
  skippedUnbalancedCount: number;
  totalJournalDebit: number;
  totalJournalCredit: number;
  totalTrialDebitSum: number;
  totalTrialCreditSum: number;
  totalTrialDebitBalance: number;
  totalTrialCreditBalance: number;
  totalRevenues: number;
  totalExpenses: number;
  operatingProfit: number;
  netIncome: number;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  endingCashAndBank: number;
  isBalanceSheetBalanced: boolean;
  ledgerBuckets: LedgerBucketView[];
  fourStatements: FourFinancialStatementsData;
}

export interface ChangeLogItem {
  id: string;
  timestamp: string;
  actionAr: string;
  detailsAr: string;
}

export interface WorkbookSnapshot {
  version: number;
  sheets: WorksheetData[];
  activeSheetId: string;
  activeCell: CellAddress;
  selection: CellRange;
  zoom: number;
  autoSyncEnabled: boolean;
  incomeStatementStandard: IncomeStatementStandard;
  accountUsageCounts: Record<string, number>;
  changeLog: ChangeLogItem[];
  lastSavedAt: string | null;
}

export interface WorkbookState extends WorkbookSnapshot {
  hydrated: boolean;
  ribbonTab: RibbonTabId;
  editingCell: CellAddress | null;
  editDraft: string;
  auditResult: JournalBalanceAudit | null;
  clipboard: {
    rows: CellData[][];
  } | null;
  past: WorkbookSnapshot[];
  future: WorkbookSnapshot[];
}

export type WorkbookAction =
  | { type: 'HYDRATE_WORKBOOK'; payload: Partial<WorkbookSnapshot> }
  | { type: 'SET_RIBBON_TAB'; tab: RibbonTabId }
  | { type: 'SET_ACTIVE_SHEET'; sheetId: string }
  | { type: 'ADD_SHEET'; sheet: WorksheetData }
  | { type: 'RENAME_SHEET'; sheetId: string; name: string }
  | { type: 'DELETE_SHEET'; sheetId: string }
  | { type: 'SET_SELECTION'; activeCell: CellAddress; selection: CellRange }
  | { type: 'START_EDITING'; cell: CellAddress; initialValue?: string }
  | { type: 'SET_EDIT_DRAFT'; value: string }
  | { type: 'COMMIT_EDIT'; moveDirection?: 'down' | 'next' | 'none' }
  | { type: 'CANCEL_EDIT' }
  | { type: 'UPDATE_CELLS'; updates: Record<string, CellData | null> }
  | { type: 'APPLY_STYLE_TO_SELECTION'; stylePatch: Partial<CellStyle> }
  | {
      type: 'APPLY_SMART_STYLE_PRESET';
      preset: CellStylePresetId;
      scope: StyleApplyScope;
    }
  | { type: 'APPLY_BORDER_PRESET'; preset: CellBorderPreset }
  | { type: 'TOGGLE_MERGE_SELECTION' }
  | { type: 'CLEAR_SELECTION_CONTENTS' }
  | { type: 'FILL_DOWN_OR_RIGHT'; targetRange: CellRange }
  | { type: 'SET_COL_WIDTH'; col: number; width: number }
  | { type: 'INSERT_ROW_BELOW_ACTIVE' }
  | { type: 'INSERT_COL_AFTER_ACTIVE' }
  | {
      type: 'INSERT_TEMPLATE_ROWS';
      startRow: number;
      rows: Array<Record<number, CellData>>;
    }
  | {
      type: 'SYNC_INTEGRATED_STATEMENTS';
      ledgerCells: Record<string, CellData>;
      ledgerMerges: MergeRange[];
      trialCells: Record<string, CellData>;
      trialMerges: MergeRange[];
      incomeCells: Record<string, CellData>;
      incomeMerges: MergeRange[];
      balanceCells: Record<string, CellData>;
      balanceMerges: MergeRange[];
      equityCells: Record<string, CellData>;
      equityMerges: MergeRange[];
      cashFlowCells: Record<string, CellData>;
      cashFlowMerges: MergeRange[];
      audit?: JournalBalanceAudit | null;
      pushHistory?: boolean;
    }
  | { type: 'SET_AUTO_SYNC'; enabled: boolean }
  | { type: 'SET_INCOME_STANDARD'; standard: IncomeStatementStandard }
  | { type: 'SET_AUDIT_RESULT'; audit: JournalBalanceAudit | null }
  | {
      type: 'LOAD_SHEETS_PRESET';
      sheets: WorksheetData[];
      activeSheetId: string;
      noteAr?: string;
    }
  | {
      type: 'UPSERT_STRUCTURED_ENTRY';
      entry: StructuredJournalEntry;
      previousEntryRef?: string;
    }
  | { type: 'DELETE_STRUCTURED_ENTRY'; entryRef: string }
  | { type: 'AUTO_FIX_UNBALANCED_ENTRY'; entryRef: string }
  | { type: 'SET_ZOOM'; zoom: number }
  | { type: 'COPY_SELECTION' }
  | { type: 'PASTE_CLIPBOARD' }
  | { type: 'UNDO' }
  | { type: 'REDO' };
