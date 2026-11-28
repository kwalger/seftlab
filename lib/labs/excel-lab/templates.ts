import { ACCOUNTING1_CHART_OF_ACCOUNTS } from '@/lib/labs/accounting1/chart-of-accounts';
import type { AccountCategory, NormalBalance } from '@/lib/labs/accounting1/types';
import { cellKey, evaluateSheet, roundNum } from './formula-engine';
import type {
  AbnormalBalanceWarning,
  CellData,
  EvaluatedCell,
  FourFinancialStatementsData,
  IncomeStatementStandard,
  IntegratedStatementsSummary,
  JournalBalanceAudit,
  JournalEntryAuditIssue,
  LedgerBucketView,
  MergeRange,
  StatementLineItem,
  StructuredJournalEntry,
  StructuredJournalLine,
  TemplatePresetId,
  WorksheetData,
} from './types';

export const DEFAULT_ROW_COUNT = 60;
export const DEFAULT_COL_COUNT = 26;

export const SEFT_BLUE_PRIMARY = '#1e40af';
export const SEFT_BLUE_DEEP = '#0f172a';
export const SEFT_BLUE_BANNER_BG = '#eff6ff';
export const SEFT_BLUE_BANNER_TEXT = '#1e3a8a';
export const SEFT_BLUE_SOFT_BG = '#dbeafe';

export function getDefaultJournalColWidths(): Record<number, number> {
  return {
    0: 118,
    1: 230,
    2: 125,
    3: 125,
    4: 250,
    5: 90,
  };
}

export function getDefaultLedgerColWidths(): Record<number, number> {
  return {
    0: 24,
    1: 94,
    2: 145,
    3: 106,
    4: 94,
    5: 145,
    6: 106,
    7: 30,
    8: 94,
    9: 145,
    10: 106,
    11: 94,
    12: 145,
    13: 106,
  };
}

export function getDefaultTrialColWidths(): Record<number, number> {
  return {
    0: 88,
    1: 215,
    2: 135,
    3: 135,
    4: 135,
    5: 135,
    6: 155,
  };
}

export function getDefaultIncomeColWidths(): Record<number, number> {
  return {
    0: 90,
    1: 280,
    2: 160,
    3: 185,
  };
}

export function getDefaultBalanceSheetColWidths(): Record<number, number> {
  return {
    0: 82,
    1: 215,
    2: 145,
    3: 48,
    4: 82,
    5: 245,
    6: 145,
  };
}

function makeHeaderStyle(
  bgColor = SEFT_BLUE_PRIMARY,
  textColor = '#ffffff'
): CellData['style'] {
  return {
    bold: true,
    align: 'center',
    bgColor,
    textColor,
    borderTop: 'thin',
    borderRight: 'thin',
    borderBottom: 'thin',
    borderLeft: 'thin',
  };
}

const THIN_CELL_BORDERS = {
  borderTop: 'thin' as const,
  borderRight: 'thin' as const,
  borderBottom: 'thin' as const,
  borderLeft: 'thin' as const,
};

function makeJournalTotalRowStyle(col: number): CellData['style'] {
  if (col === 0) {
    return {
      bold: true,
      align: 'center',
      bgColor: SEFT_BLUE_BANNER_BG,
      textColor: SEFT_BLUE_BANNER_TEXT,
      borderTop: 'thick',
      borderBottom: 'double',
      borderRight: 'thin',
      borderLeft: 'thin',
    };
  }
  if (col === 1) {
    return {
      bold: true,
      align: 'right',
      bgColor: SEFT_BLUE_BANNER_BG,
      textColor: SEFT_BLUE_BANNER_TEXT,
      borderTop: 'thick',
      borderBottom: 'double',
      borderRight: 'thin',
      borderLeft: 'thin',
    };
  }
  if (col === 2) {
    return {
      bold: true,
      align: 'left',
      numberFormat: 'jod',
      bgColor: '#ecfdf5',
      textColor: '#047857',
      borderTop: 'thick',
      borderBottom: 'double',
      borderRight: 'thin',
      borderLeft: 'thin',
    };
  }
  if (col === 3) {
    return {
      bold: true,
      align: 'left',
      numberFormat: 'jod',
      bgColor: SEFT_BLUE_SOFT_BG,
      textColor: SEFT_BLUE_PRIMARY,
      borderTop: 'thick',
      borderBottom: 'double',
      borderRight: 'thin',
      borderLeft: 'thin',
    };
  }
  return {
    bold: true,
    align: 'center',
    numberFormat: col === 5 ? 'jod' : 'general',
    bgColor: '#f8fafc',
    textColor: '#0f172a',
    borderTop: 'thick',
    borderBottom: 'double',
    borderRight: 'thin',
    borderLeft: 'thin',
  };
}

function makeJournalBodyStyle(col: number, boldText = false): CellData['style'] {
  return {
    align:
      col === 2 || col === 3
        ? 'left'
        : col === 0 || col === 5
        ? 'center'
        : 'right',
    numberFormat: col === 2 || col === 3 ? 'jod' : 'general',
    textColor: col === 2 ? '#047857' : col === 3 ? SEFT_BLUE_PRIMARY : undefined,
    bold: col === 2 || col === 3 || boldText,
    ...THIN_CELL_BORDERS,
  };
}

export function createJournalSheet(
  preset: TemplatePresetId = 'comprehensive'
): WorksheetData {
  const cells: Record<string, CellData> = {
    A1: {
      raw: 'دفتر اليومية العامة — مختبر المحاسبة الذكي (SEFT Lab)',
      style: {
        bold: true,
        fontSize: 14,
        align: 'center',
        bgColor: SEFT_BLUE_BANNER_BG,
        textColor: SEFT_BLUE_BANNER_TEXT,
        borderBottom: 'thick',
      },
    },
    A2: { raw: 'التاريخ', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },
    B2: {
      raw: 'البيان / اسم الحساب',
      style: makeHeaderStyle(SEFT_BLUE_PRIMARY, '#ffffff'),
    },
    C2: { raw: 'مدين (د.أ)', style: makeHeaderStyle('#1d4ed8', '#ffffff') },
    D2: { raw: 'دائن (د.أ)', style: makeHeaderStyle('#1e3a8a', '#ffffff') },
    E2: {
      raw: 'شرح القيد',
      style: makeHeaderStyle(SEFT_BLUE_PRIMARY, '#ffffff'),
    },
    F2: { raw: 'رقم القيد', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },
  };

  for (let r = 2; r < 25; r += 1) {
    for (let c = 0; c <= 5; c += 1) {
      cells[cellKey(r, c)] = { raw: '', style: makeJournalBodyStyle(c) };
    }
  }

  const fillRow = (
    rowIdx: number,
    date: string,
    account: string,
    debit: string,
    credit: string,
    desc: string,
    entryNo: string
  ) => {
    cells[cellKey(rowIdx, 0)] = { ...cells[cellKey(rowIdx, 0)], raw: date };
    cells[cellKey(rowIdx, 1)] = {
      ...cells[cellKey(rowIdx, 1)],
      raw: account,
      style: makeJournalBodyStyle(1, account.includes('مذكورين')),
    };
    cells[cellKey(rowIdx, 2)] = { ...cells[cellKey(rowIdx, 2)], raw: debit };
    cells[cellKey(rowIdx, 3)] = { ...cells[cellKey(rowIdx, 3)], raw: credit };
    cells[cellKey(rowIdx, 4)] = { ...cells[cellKey(rowIdx, 4)], raw: desc };
    cells[cellKey(rowIdx, 5)] = { ...cells[cellKey(rowIdx, 5)], raw: entryNo };
  };

  if (preset === 'comprehensive') {
    fillRow(2, '2026-11-01', 'من مذكورين / حـ/ الصندوق', '30000', '', 'تأسيس المنشأة برأس مال نقدي وبنكي', '1');
    fillRow(3, '', 'من مذكورين / حـ/ البنك', '20000', '', 'إيداع جزء من رأس المال في البنك', '1');
    fillRow(4, '', 'إلى حـ/ رأس المال', '', '50000', 'إثبات رأس المال عند التأسيس', '1');

    fillRow(5, '2026-11-03', 'من حـ/ المشتريات', '10000', '', 'شراء بضاعة نصفها نقداً والباقي على الحساب', '2');
    fillRow(6, '', 'إلى مذكورين / حـ/ الصندوق', '', '5000', 'السداد النقدي لنصف البضاعة', '2');
    fillRow(7, '', 'إلى مذكورين / حـ/ الدائنون', '', '5000', 'الباقي على الحساب للموردين', '2');

    fillRow(8, '2026-11-05', 'من حـ/ الأثاث', '6000', '', 'شراء أثاث مكتبي وتجهيزات بشيك بنكي', '3');
    fillRow(9, '', 'إلى حـ/ البنك', '', '6000', 'دفع قيمة الأثاث من البنك', '3');

    fillRow(10, '2026-11-08', 'من حـ/ البنك', '18000', '', 'بيع بضاعة وتحصيل القيمة بشيك بنكي', '4');
    fillRow(11, '', 'إلى حـ/ المبيعات', '', '18000', 'إثبات إيراد المبيعات', '4');

    fillRow(12, '2026-11-12', 'من حـ/ الصندوق', '4500', '', 'تحصيل إيرادات خدمات استشارية نقداً', '5');
    fillRow(13, '', 'إلى حـ/ إيراد خدمات', '', '4500', 'إثبات إيراد الخدمات المحصل', '5');

    fillRow(14, '2026-11-18', 'من حـ/ الرواتب والأجور', '3500', '', 'صرف رواتب الموظفين لشهر تشرين الثاني', '6');
    fillRow(15, '', 'إلى حـ/ البنك', '', '3500', 'تحويل الرواتب عبر البنك', '6');

    fillRow(16, '2026-11-22', 'من حـ/ الإيجار', '1500', '', 'سداد إيجار المقر نقداً', '7');
    fillRow(17, '', 'إلى حـ/ الصندوق', '', '1500', 'صرف الإيجار من الصندوق', '7');

    fillRow(18, '2026-11-26', 'من حـ/ المسحوبات الشخصية', '1000', '', 'سحب نقدي لاستخدام المالك الشخصي', '8');
    fillRow(19, '', 'إلى حـ/ الصندوق', '', '1000', 'تخفيض الصندوق بالمسحوبات', '8');
  } else if (preset === 'capital') {
    fillRow(2, '2026-11-01', 'من حـ/ الصندوق', '25000', '', 'بدء العمل التجاري برأس مال نقدي', '1');
    fillRow(3, '', 'إلى حـ/ رأس المال', '', '25000', 'تكوين رأس المال الأساسي', '1');

    fillRow(4, '2026-11-02', 'من مذكورين / حـ/ البنك', '15000', '', 'زيادة رأس المال بأصول متعددة', '2');
    fillRow(5, '', 'من مذكورين / حـ/ الأثاث', '4000', '', 'أثاث مقدم ضمن رأس المال', '2');
    fillRow(6, '', 'من مذكورين / حـ/ البضاعة / المخزون', '6000', '', 'بضاعة أول المدة المقدمة من المالك', '2');
    fillRow(7, '', 'إلى حـ/ رأس المال', '', '25000', 'قيد مركب لزيادة رأس المال', '2');
  } else if (preset === 'trade') {
    fillRow(2, '2026-11-01', 'من حـ/ الصندوق', '30000', '', 'تأسيس المشروع برأس مال نقدي', '1');
    fillRow(3, '', 'إلى حـ/ رأس المال', '', '30000', 'إثبات رأس المال', '1');

    fillRow(4, '2026-11-05', 'من حـ/ المشتريات', '9000', '', 'شراء بضاعة جزء نقداً والباقي على الحساب', '2');
    fillRow(5, '', 'إلى مذكورين / حـ/ الصندوق', '', '5000', 'سداد نقدي من الصندوق', '2');
    fillRow(6, '', 'إلى مذكورين / حـ/ الدائنون', '', '4000', 'الباقي على الحساب للموردين', '2');

    fillRow(7, '2026-11-08', 'من مذكورين / حـ/ الصندوق', '4000', '', 'بيع بضاعة بتحصيل نقدي وكمبيالة', '3');
    fillRow(8, '', 'من مذكورين / حـ/ أوراق القبض', '7000', '', 'كمبيالة مستحقة على العميل', '3');
    fillRow(9, '', 'إلى حـ/ المبيعات', '', '11000', 'إثبات المبيعات المركبة', '3');

    fillRow(10, '2026-11-12', 'من حـ/ الدائنون', '4000', '', 'سداد ذمة الموردين نقداً', '4');
    fillRow(11, '', 'إلى حـ/ الصندوق', '', '4000', 'صرف السداد من الصندوق', '4');
  } else if (preset === 'services_2026') {
    fillRow(2, '2026-11-01', 'من حـ/ البنك', '40000', '', 'تأسيس شركة خدمات رقمية سحابية 2026', '1');
    fillRow(3, '', 'إلى حـ/ رأس المال', '', '40000', 'إيداع رأس المال بالبنك', '1');

    fillRow(4, '2026-11-06', 'من مذكورين / حـ/ البنك', '12000', '', 'تقديم خدمات استشارات سحابية وتقنية', '2');
    fillRow(5, '', 'من مذكورين / حـ/ المدينون', '4000', '', 'رصيد مستحق على عميل مؤسسي', '2');
    fillRow(6, '', 'إلى حـ/ إيراد خدمات', '', '16000', 'الاعتراف بالإيراد وفق IFRS 15', '2');

    fillRow(7, '2026-11-14', 'من حـ/ مصروف الإعلان', '2200', '', 'حملة تسويق رقمي وترويج منصات', '3');
    fillRow(8, '', 'إلى حـ/ البنك', '', '2200', 'سداد تكلفة الحملة الرقمية', '3');

    fillRow(9, '2026-11-20', 'من حـ/ الرواتب والأجور', '4800', '', 'رواتب فريق التطوير والمحاسبة', '4');
    fillRow(10, '', 'إلى حـ/ البنك', '', '4800', 'صرف الرواتب إلكترونياً', '4');

    fillRow(11, '2026-11-25', 'من حـ/ مصروف الكهرباء', '600', '', 'فاتورة الكهرباء والطاقة السحابية', '5');
    fillRow(12, '', 'إلى حـ/ البنك', '', '600', 'سداد الفاتورة إلكترونياً', '5');
  }

  cells.A26 = { raw: 'الإجمالي', style: makeJournalTotalRowStyle(0) };
  cells.B26 = {
    raw: 'إجمالي قيود دفتر اليومية العامة',
    style: makeJournalTotalRowStyle(1),
  };
  cells.C26 = { raw: '=SUM(C3:C25)', style: makeJournalTotalRowStyle(2) };
  cells.D26 = { raw: '=SUM(D3:D25)', style: makeJournalTotalRowStyle(3) };
  cells.E26 = {
    raw: '=IF(C26=D26,"متزن (المدين = الدائن)","غير متزن! افحص الفرق")',
    style: makeJournalTotalRowStyle(4),
  };
  cells.F26 = { raw: '=C26-D26', style: makeJournalTotalRowStyle(5) };

  return {
    id: 'sheet-journal',
    name: 'دفتر اليومية العامة',
    kind: 'journal',
    rowCount: DEFAULT_ROW_COUNT,
    colCount: DEFAULT_COL_COUNT,
    colWidths: getDefaultJournalColWidths(),
    cells,
    merges: [{ startRow: 0, endRow: 0, startCol: 0, endCol: 5 }],
  };
}

export function createLedgerSheet(): WorksheetData {
  return {
    id: 'sheet-ledger',
    name: 'دفتر الأستاذ T-Accounts',
    kind: 'ledger',
    rowCount: DEFAULT_ROW_COUNT,
    colCount: DEFAULT_COL_COUNT,
    colWidths: getDefaultLedgerColWidths(),
    cells: {},
    merges: [{ startRow: 0, endRow: 0, startCol: 1, endCol: 13 }],
  };
}

export function createTrialBalanceSheet(): WorksheetData {
  return {
    id: 'sheet-trial-balance',
    name: 'ميزان المراجعة',
    kind: 'trial-balance',
    rowCount: DEFAULT_ROW_COUNT,
    colCount: DEFAULT_COL_COUNT,
    colWidths: getDefaultTrialColWidths(),
    cells: {},
    merges: [],
  };
}

export function createIncomeStatementSheet(): WorksheetData {
  return {
    id: 'sheet-income-statement',
    name: 'قائمة الدخل',
    kind: 'income-statement',
    rowCount: DEFAULT_ROW_COUNT,
    colCount: DEFAULT_COL_COUNT,
    colWidths: getDefaultIncomeColWidths(),
    cells: {},
    merges: [],
  };
}

export function createBalanceSheet(): WorksheetData {
  return {
    id: 'sheet-balance-sheet',
    name: 'قائمة المركز المالي',
    kind: 'balance-sheet',
    rowCount: DEFAULT_ROW_COUNT,
    colCount: DEFAULT_COL_COUNT,
    colWidths: getDefaultBalanceSheetColWidths(),
    cells: {},
    merges: [],
  };
}

export function createEquityChangesSheet(): WorksheetData {
  return {
    id: 'sheet-equity-changes',
    name: 'التغيرات في حقوق الملكية',
    kind: 'equity-changes',
    rowCount: DEFAULT_ROW_COUNT,
    colCount: DEFAULT_COL_COUNT,
    colWidths: getDefaultIncomeColWidths(),
    cells: {},
    merges: [],
  };
}

export function createCashFlowsSheet(): WorksheetData {
  return {
    id: 'sheet-cash-flows',
    name: 'التدفقات النقدية',
    kind: 'cash-flows',
    rowCount: DEFAULT_ROW_COUNT,
    colCount: DEFAULT_COL_COUNT,
    colWidths: getDefaultIncomeColWidths(),
    cells: {},
    merges: [],
  };
}

export function createBlankSheet(index: number): WorksheetData {
  return {
    id: `sheet-custom-${Date.now()}-${index}`,
    name: `ورقة ${index}`,
    kind: 'custom',
    rowCount: DEFAULT_ROW_COUNT,
    colCount: DEFAULT_COL_COUNT,
    colWidths: {},
    cells: {},
    merges: [],
  };
}

export function extractCleanAccountName(rawAccountText: string): string {
  let clean = rawAccountText.trim();
  if (!clean) return '';

  const patterns = [
    /^من\s+مذكورين\s*[/:،-]?\s*/i,
    /^إلى\s+مذكورين\s*[/:،-]?\s*/i,
    /^الى\s+مذكورين\s*[/:،-]?\s*/i,
    /^من\s+حـ\/\s*/i,
    /^من\s+ح\/\s*/i,
    /^إلى\s+حـ\/\s*/i,
    /^الى\s+حـ\/\s*/i,
    /^إلى\s+ح\/\s*/i,
    /^الى\s+ح\/\s*/i,
    /^حـ\/\s*/i,
    /^ح\/\s*/i,
  ];

  let changed = true;
  while (changed) {
    changed = false;
    for (const pat of patterns) {
      const next = clean.replace(pat, '').trim();
      if (next !== clean) {
        clean = next;
        changed = true;
      }
    }
  }

  return clean;
}

export interface ParsedJournalRow {
  rowIdx: number;
  date: string;
  rawAccount: string;
  accountName: string;
  debit: number;
  credit: number;
  description: string;
  entryRef: string;
}

function parseJournalRows(
  journalSheet: WorksheetData,
  evaluated: Map<string, EvaluatedCell>
): ParsedJournalRow[] {
  const rows: ParsedJournalRow[] = [];

  for (let r = 2; r < journalSheet.rowCount; r += 1) {
    const aCell = evaluated.get(cellKey(r, 0));
    const bCell = evaluated.get(cellKey(r, 1));
    const cCell = evaluated.get(cellKey(r, 2));
    const dCell = evaluated.get(cellKey(r, 3));
    const eCell = evaluated.get(cellKey(r, 4));
    const fCell = evaluated.get(cellKey(r, 5));

    const aText = String(aCell?.value ?? '').trim();
    const bText = String(bCell?.value ?? '').trim();

    if (
      aText.includes('الإجمالي') ||
      bText.includes('إجمالي') ||
      (cCell?.isFormula && cCell.raw.toUpperCase().includes('SUM('))
    ) {
      continue;
    }

    const debit = Math.max(0, roundNum(cCell?.numericValue ?? 0));
    const credit = Math.max(0, roundNum(dCell?.numericValue ?? 0));
    const entryRef = String(fCell?.value ?? '').trim();
    const desc = String(eCell?.value ?? '').trim();

    if (!bText && debit === 0 && credit === 0 && !aText) {
      continue;
    }

    rows.push({
      rowIdx: r,
      date: aText,
      rawAccount: bText,
      accountName: extractCleanAccountName(bText),
      debit,
      credit,
      description: desc,
      entryRef,
    });
  }

  return rows;
}

function groupJournalEntries(parsedRows: ParsedJournalRow[]): Array<{
  entryRef: string;
  date: string;
  rows: ParsedJournalRow[];
}> {
  if (parsedRows.length === 0) return [];

  const groups: Array<{
    entryRef: string;
    date: string;
    rows: ParsedJournalRow[];
  }> = [];

  let current: {
    entryRef: string;
    date: string;
    rows: ParsedJournalRow[];
    sawCredit: boolean;
  } | null = null;

  let autoCounter = 1;

  for (const row of parsedRows) {
    const hasExplicitRef = row.entryRef.length > 0;
    const shouldStartNew =
      !current ||
      (hasExplicitRef && current.entryRef !== row.entryRef) ||
      (!hasExplicitRef && current.sawCredit && row.debit > 0);

    if (shouldStartNew) {
      const refLabel = hasExplicitRef ? row.entryRef : String(autoCounter);
      autoCounter += 1;
      current = {
        entryRef: refLabel,
        date: row.date,
        rows: [row],
        sawCredit: row.credit > 0 && row.debit === 0,
      };
      groups.push(current);
    } else if (current) {
      if (!current.date && row.date) current.date = row.date;
      if (row.credit > 0 && row.debit === 0) current.sawCredit = true;
      current.rows.push(row);
    }
  }

  return groups;
}

export function extractStructuredJournalEntries(
  journalSheet: WorksheetData,
  evaluated: Map<string, EvaluatedCell>
): StructuredJournalEntry[] {
  const parsedRows = parseJournalRows(journalSheet, evaluated);
  const groups = groupJournalEntries(parsedRows);

  return groups.map((group) => {
    const debitSum = roundNum(group.rows.reduce((s, r) => s + r.debit, 0));
    const creditSum = roundNum(group.rows.reduce((s, r) => s + r.credit, 0));
    const diff = roundNum(Math.abs(debitSum - creditSum));
    const issuesAr: string[] = [];

    const lines: StructuredJournalLine[] = group.rows.map((r, idx) => {
      const side: 'debit' | 'credit' =
        r.credit > 0 && r.debit === 0
          ? 'credit'
          : r.debit > 0
          ? 'debit'
          : r.rawAccount.trim().startsWith('إلى') ||
            r.rawAccount.trim().startsWith('الى')
          ? 'credit'
          : 'debit';

      if (!r.accountName && (r.debit > 0 || r.credit > 0)) {
        issuesAr.push(`السطر ${idx + 1}: ينقصه اسم الحساب`);
      }
      if (r.debit > 0 && r.credit > 0) {
        issuesAr.push(`السطر ${idx + 1}: يحتوي على مبلغ بالمدين والدائن معاً`);
      }

      return {
        id: `entry-${group.entryRef}-row-${r.rowIdx}`,
        accountName: r.accountName,
        side,
        amount: side === 'debit' ? r.debit : r.credit,
        description: r.description,
      };
    });

    if (debitSum === 0 && creditSum === 0) {
      issuesAr.push('لم تُدخل مبالغ بعد في هذا القيد');
    } else if (diff > 0) {
      const lackingSide = debitSum > creditSum ? 'الدائن' : 'المدين';
      issuesAr.push(
        `غير متزن بمقدار ${diff} د.أ (أضف ${diff} د.أ لطرف ${lackingSide})`
      );
    }

    const firstDesc =
      group.rows.find((r) => r.description.trim())?.description.trim() || '';

    return {
      entryRef: group.entryRef,
      date: group.date || new Date().toISOString().slice(0, 10),
      description: firstDesc,
      rows: group.rows.map((r) => r.rowIdx),
      lines,
      totalDebit: debitSum,
      totalCredit: creditSum,
      difference: diff,
      isBalanced: debitSum > 0 && diff === 0 && issuesAr.length === 0,
      issuesAr,
    };
  });
}

export function writeStructuredEntriesToJournalSheet(
  journalSheet: WorksheetData,
  entries: StructuredJournalEntry[]
): WorksheetData {
  const nextCells: Record<string, CellData> = {
    A1: journalSheet.cells.A1 ?? {
      raw: 'دفتر اليومية العامة — مختبر المحاسبة الذكي (SEFT Lab)',
      style: {
        bold: true,
        fontSize: 14,
        align: 'center',
        bgColor: SEFT_BLUE_BANNER_BG,
        textColor: SEFT_BLUE_BANNER_TEXT,
        borderBottom: 'thick',
      },
    },
    A2: journalSheet.cells.A2 ?? {
      raw: 'التاريخ',
      style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff'),
    },
    B2: journalSheet.cells.B2 ?? {
      raw: 'البيان / اسم الحساب',
      style: makeHeaderStyle(SEFT_BLUE_PRIMARY, '#ffffff'),
    },
    C2: journalSheet.cells.C2 ?? {
      raw: 'مدين (د.أ)',
      style: makeHeaderStyle('#1d4ed8', '#ffffff'),
    },
    D2: journalSheet.cells.D2 ?? {
      raw: 'دائن (د.أ)',
      style: makeHeaderStyle('#1e3a8a', '#ffffff'),
    },
    E2: journalSheet.cells.E2 ?? {
      raw: 'شرح القيد',
      style: makeHeaderStyle(SEFT_BLUE_PRIMARY, '#ffffff'),
    },
    F2: journalSheet.cells.F2 ?? {
      raw: 'رقم القيد',
      style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff'),
    },
  };

  let cursorRow = 2;
  entries.forEach((entry, entryIdx) => {
    const refStr = String(entryIdx + 1);
    const debitLines = entry.lines.filter((l) => l.side === 'debit');
    const creditLines = entry.lines.filter((l) => l.side === 'credit');
    const orderedLines = [...debitLines, ...creditLines];
    const hasMultiDebit = debitLines.length > 1;
    const hasMultiCredit = creditLines.length > 1;

    orderedLines.forEach((line, lineIdx) => {
      const cleanName = extractCleanAccountName(line.accountName);
      const prefix =
        line.side === 'debit'
          ? hasMultiDebit
            ? 'من مذكورين / حـ/ '
            : 'من حـ/ '
          : hasMultiCredit
          ? 'إلى مذكورين / حـ/ '
          : 'إلى حـ/ ';

      nextCells[cellKey(cursorRow, 0)] = {
        raw: lineIdx === 0 ? entry.date : '',
        style: makeJournalBodyStyle(0),
      };
      nextCells[cellKey(cursorRow, 1)] = {
        raw: cleanName ? `${prefix}${cleanName}` : prefix.trim(),
        style: makeJournalBodyStyle(
          1,
          (line.side === 'debit' && hasMultiDebit) ||
            (line.side === 'credit' && hasMultiCredit)
        ),
      };
      nextCells[cellKey(cursorRow, 2)] = {
        raw: line.side === 'debit' && line.amount > 0 ? String(line.amount) : '',
        style: makeJournalBodyStyle(2),
      };
      nextCells[cellKey(cursorRow, 3)] = {
        raw: line.side === 'credit' && line.amount > 0 ? String(line.amount) : '',
        style: makeJournalBodyStyle(3),
      };
      nextCells[cellKey(cursorRow, 4)] = {
        raw: line.description || (lineIdx === 0 ? entry.description : ''),
        style: makeJournalBodyStyle(4),
      };
      nextCells[cellKey(cursorRow, 5)] = {
        raw: refStr,
        style: makeJournalBodyStyle(5),
      };
      cursorRow += 1;
    });
  });

  const minBlankEndRow = Math.max(25, cursorRow + 2);
  const totalRowIdx = minBlankEndRow;
  const totalRowNum = totalRowIdx + 1;

  for (let r = cursorRow; r < totalRowIdx; r += 1) {
    for (let c = 0; c <= 5; c += 1) {
      nextCells[cellKey(r, c)] = { raw: '', style: makeJournalBodyStyle(c) };
    }
  }

  nextCells[cellKey(totalRowIdx, 0)] = {
    raw: 'الإجمالي',
    style: makeJournalTotalRowStyle(0),
  };
  nextCells[cellKey(totalRowIdx, 1)] = {
    raw: 'إجمالي قيود دفتر اليومية العامة',
    style: makeJournalTotalRowStyle(1),
  };
  nextCells[cellKey(totalRowIdx, 2)] = {
    raw: `=SUM(C3:C${totalRowIdx})`,
    style: makeJournalTotalRowStyle(2),
  };
  nextCells[cellKey(totalRowIdx, 3)] = {
    raw: `=SUM(D3:D${totalRowIdx})`,
    style: makeJournalTotalRowStyle(3),
  };
  nextCells[cellKey(totalRowIdx, 4)] = {
    raw: `=IF(C${totalRowNum}=D${totalRowNum},"متزن (المدين = الدائن)","غير متزن! افحص الفرق")`,
    style: makeJournalTotalRowStyle(4),
  };
  nextCells[cellKey(totalRowIdx, 5)] = {
    raw: `=C${totalRowNum}-D${totalRowNum}`,
    style: makeJournalTotalRowStyle(5),
  };

  return {
    ...journalSheet,
    rowCount: Math.max(journalSheet.rowCount, totalRowIdx + 35),
    cells: nextCells,
  };
}

export function classifyAccount(accountName: string): {
  code: string;
  category: AccountCategory;
  categoryLabelAr: string;
  normalBalance: NormalBalance;
  isDrawings: boolean;
  ifrs18Group: 'operating' | 'investing' | 'financing';
} {
  const key = accountName.trim();
  const exact = ACCOUNTING1_CHART_OF_ACCOUNTS.find((a) => a.nameAr === key);
  const partial =
    exact ||
    ACCOUNTING1_CHART_OF_ACCOUNTS.find(
      (a) => key.includes(a.nameAr) || a.nameAr.includes(key)
    );

  if (partial) {
    const ifrs18Group: 'operating' | 'investing' | 'financing' =
      partial.id === 'rent_revenue'
        ? 'investing'
        : partial.id === 'loans'
        ? 'financing'
        : 'operating';
    return {
      code: partial.code,
      category: partial.category,
      categoryLabelAr: partial.categoryLabelAr,
      normalBalance: partial.normalBalance,
      isDrawings: partial.id === 'drawings',
      ifrs18Group,
    };
  }

  if (key.includes('مسحوبات')) {
    return {
      code: '302',
      category: 'equity',
      categoryLabelAr: 'حقوق الملكية',
      normalBalance: 'debit',
      isDrawings: true,
      ifrs18Group: 'financing',
    };
  }
  if (
    key.includes('رأس المال') ||
    key.includes('راس المال') ||
    key.includes('احتياطي')
  ) {
    return {
      code: '301',
      category: 'equity',
      categoryLabelAr: 'حقوق الملكية',
      normalBalance: 'credit',
      isDrawings: false,
      ifrs18Group: 'financing',
    };
  }
  if (
    key.includes('إيراد عقار') ||
    key.includes('فوائد دائنة') ||
    key.includes('أرباح استثمار') ||
    key.includes('عوائد استثمار')
  ) {
    return {
      code: '403',
      category: 'revenues',
      categoryLabelAr: 'الإيرادات',
      normalBalance: 'credit',
      isDrawings: false,
      ifrs18Group: 'investing',
    };
  }
  if (
    key.includes('إيراد') ||
    key.includes('ايراد') ||
    key.includes('مبيعات') ||
    key.includes('عمولة مكتسبة')
  ) {
    return {
      code: '409',
      category: 'revenues',
      categoryLabelAr: 'الإيرادات',
      normalBalance: 'credit',
      isDrawings: false,
      ifrs18Group: 'operating',
    };
  }
  if (key.includes('فائدة') || key.includes('فوائد') || key.includes('تمويل')) {
    return {
      code: '508',
      category: 'expenses',
      categoryLabelAr: 'المصروفات',
      normalBalance: 'debit',
      isDrawings: false,
      ifrs18Group: 'financing',
    };
  }
  if (
    key.includes('مصروف') ||
    key.includes('مصاريف') ||
    key.includes('مشتريات') ||
    key.includes('رواتب') ||
    key.includes('أجور') ||
    key.includes('اجور') ||
    key.includes('إيجار') ||
    key.includes('ايجار') ||
    key.includes('كهرباء') ||
    key.includes('إعلان') ||
    key.includes('اعلان') ||
    key.includes('تأمين') ||
    key.includes('استهلاك') ||
    key.includes('إهلاك') ||
    key.includes('اهلاك')
  ) {
    return {
      code: '509',
      category: 'expenses',
      categoryLabelAr: 'المصروفات',
      normalBalance: 'debit',
      isDrawings: false,
      ifrs18Group: 'operating',
    };
  }
  if (
    key.includes('دائن') ||
    key.includes('قرض') ||
    key.includes('قروض') ||
    key.includes('أوراق الدفع') ||
    key.includes('اوراق الدفع') ||
    key.includes('مورد') ||
    key.includes('التزام') ||
    key.includes('مستحق') ||
    key.includes('ضريبة')
  ) {
    return {
      code: '209',
      category: 'liabilities',
      categoryLabelAr: 'الالتزامات',
      normalBalance: 'credit',
      isDrawings: false,
      ifrs18Group: 'financing',
    };
  }

  return {
    code: '109',
    category: 'assets',
    categoryLabelAr: 'الأصول',
    normalBalance: 'debit',
    isDrawings: false,
    ifrs18Group: 'operating',
  };
}

export function auditJournalSheetBalance(
  journalSheet: WorksheetData,
  evaluated: Map<string, EvaluatedCell>
): JournalBalanceAudit {
  const parsedRows = parseJournalRows(journalSheet, evaluated);
  const groups = groupJournalEntries(parsedRows);

  const warningCells: Record<string, string> = {};
  const unbalancedEntries: JournalEntryAuditIssue[] = [];
  let balancedEntriesCount = 0;

  const accountNetTotals = new Map<
    string,
    { code: string; normalBalance: NormalBalance; debit: number; credit: number }
  >();

  for (const group of groups) {
    let debitSum = 0;
    let creditSum = 0;
    let missingAccount = false;
    let dualSidedRow = false;

    for (const r of group.rows) {
      debitSum = roundNum(debitSum + r.debit);
      creditSum = roundNum(creditSum + r.credit);
      if (!r.accountName && (r.debit > 0 || r.credit > 0)) {
        missingAccount = true;
        warningCells[cellKey(r.rowIdx, 1)] = 'يرجى كتابة اسم الحساب';
      }
      if (r.debit > 0 && r.credit > 0) {
        dualSidedRow = true;
        warningCells[cellKey(r.rowIdx, 2)] =
          'لا يجوز وضع مبلغ بالمدين والدائن في السطر نفسه';
        warningCells[cellKey(r.rowIdx, 3)] =
          'لا يجوز وضع مبلغ بالمدين والدائن في السطر نفسه';
      }
    }

    const diff = roundNum(Math.abs(debitSum - creditSum));
    const hasBalancedAmounts =
      debitSum > 0 && diff === 0 && !missingAccount && !dualSidedRow;

    if (hasBalancedAmounts) {
      balancedEntriesCount += 1;
      for (const r of group.rows) {
        if (!r.accountName) continue;
        const meta = classifyAccount(r.accountName);
        const cur = accountNetTotals.get(r.accountName) || {
          code: meta.code,
          normalBalance: meta.normalBalance,
          debit: 0,
          credit: 0,
        };
        cur.debit = roundNum(cur.debit + r.debit);
        cur.credit = roundNum(cur.credit + r.credit);
        accountNetTotals.set(r.accountName, cur);
      }
    } else {
      const reasonParts: string[] = [];
      let fixSuggestionAr = 'راجع تساوي مجموع المدين والدائن في أسطر القيد.';

      if (missingAccount) {
        reasonParts.push('ينقصه اسم الحساب');
        fixSuggestionAr = 'اختر اسم الحساب من شجرة الحسابات في السطر الناقص.';
      }
      if (dualSidedRow) {
        reasonParts.push('سطر يحتوي على مدين ودائن معاً');
        fixSuggestionAr = 'افصل المدين عن الدائن في سطرين مستقلين.';
      }
      if (diff > 0) {
        const lackingSide = debitSum > creditSum ? 'الدائن' : 'المدين';
        reasonParts.push(
          `مجموع المدين (${debitSum}) لا يساوي الدائن (${creditSum}) — الفرق: ${diff}`
        );
        fixSuggestionAr = `أضف مبلغ ${diff} د.أ في طرف ${lackingSide} أو استخدم زر الإصلاح التلقائي.`;
      } else if (debitSum === 0 && creditSum === 0) {
        reasonParts.push('لم تُدخل مبالغ بعد');
        fixSuggestionAr = 'أدخل المبلغ في طرف المدين والمبلغ المقابل في الدائن.';
      }

      const reason = reasonParts.join('؛ ');
      for (const r of group.rows) {
        warningCells[cellKey(r.rowIdx, 2)] = reason;
        warningCells[cellKey(r.rowIdx, 3)] = reason;
      }

      unbalancedEntries.push({
        entryRef: group.entryRef,
        rows: group.rows.map((r) => r.rowIdx + 1),
        debitSum,
        creditSum,
        difference: diff,
        reasonAr: reason,
        fixSuggestionAr,
      });
    }
  }

  const abnormalBalances: AbnormalBalanceWarning[] = [];
  for (const [accName, totals] of accountNetTotals.entries()) {
    if (totals.debit === totals.credit) continue;
    const actualSide: 'debit' | 'credit' =
      totals.debit > totals.credit ? 'debit' : 'credit';
    const amount = roundNum(Math.abs(totals.debit - totals.credit));
    if (actualSide !== totals.normalBalance) {
      abnormalBalances.push({
        accountName: accName,
        code: totals.code,
        normalBalance: totals.normalBalance,
        actualSide,
        amount,
        messageAr: `تنبيه محاسبي: حساب «${accName}» طبيعته ${
          totals.normalBalance === 'debit' ? 'مدين' : 'دائن'
        } ولكنه أظهر رصيداً معاكساً (${
          actualSide === 'debit' ? 'مدين' : 'دائن'
        } بمبلغ ${amount} د.أ).`,
        fixSuggestionAr:
          'تحقق من عدم عكس طرفي القيد أو وجود سداد يتجاوز الرصيد المتاح في الحساب.',
      });
    }
  }

  const isAllBalanced = groups.length > 0 && unbalancedEntries.length === 0;
  const summaryAr =
    groups.length === 0
      ? 'لا توجد قيود مسجلة في دفتر اليومية العامة لفحصها.'
      : isAllBalanced
      ? `تم فحص ${groups.length} قيود محاسبية: جميعها متزنة (المدين = الدائن).`
      : `تم فحص ${groups.length} قيود: ${balancedEntriesCount} متزن و ${unbalancedEntries.length} غير متزن (راجع الشرح والاقتراحات).`;

  return {
    checkedAt: new Date().toISOString(),
    entriesScanned: groups.length,
    balancedEntriesCount,
    unbalancedEntries,
    abnormalBalances,
    warningCells,
    isAllBalanced,
    summaryAr,
  };
}

function classifyCashCounterparty(accountName: string): 'operating' | 'investing' | 'financing' {
  const clean = accountName.trim();
  if (
    clean.includes('رأس المال') ||
    clean.includes('راس المال') ||
    clean.includes('مسحوبات') ||
    clean.includes('قرض') ||
    clean.includes('قروض')
  ) {
    return 'financing';
  }
  if (
    clean.includes('أثاث') ||
    clean.includes('سيارات') ||
    clean.includes('معدات') ||
    clean.includes('أجهزة') ||
    clean.includes('مباني') ||
    clean.includes('أراضي') ||
    clean.includes('استثمار')
  ) {
    return 'investing';
  }
  return 'operating';
}

function isCashEquivalentAccount(accountName: string): boolean {
  const k = accountName.trim();
  return k === 'الصندوق' || k === 'البنك' || k.includes('نقدية');
}

export function buildIntegratedStatements(
  journalSheet: WorksheetData,
  evaluated: Map<string, EvaluatedCell>,
  incomeStandard: IncomeStatementStandard = 'IAS1'
): {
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
  summary: IntegratedStatementsSummary;
} {
  const parsedRows = parseJournalRows(journalSheet, evaluated);
  const groups = groupJournalEntries(parsedRows);

  interface TMovement {
    date: string;
    counterLabel: string;
    amount: number;
  }
  interface TBucket {
    name: string;
    code: string;
    category: AccountCategory;
    categoryLabelAr: string;
    normalBalance: NormalBalance;
    isDrawings: boolean;
    ifrs18Group: 'operating' | 'investing' | 'financing';
    debits: TMovement[];
    credits: TMovement[];
  }

  const buckets = new Map<string, TBucket>();
  let postedEntriesCount = 0;
  let skippedUnbalancedCount = 0;
  let totalJournalDebit = 0;
  let totalJournalCredit = 0;

  let operatingCashFlow = 0;
  let investingCashFlow = 0;
  let financingCashFlow = 0;
  let capitalAdditions = 0;

  const ensureBucket = (name: string): TBucket => {
    const key = name.trim();
    const existing = buckets.get(key);
    if (existing) return existing;

    const meta = classifyAccount(key);
    const created: TBucket = {
      name: key,
      code: meta.code,
      category: meta.category,
      categoryLabelAr: meta.categoryLabelAr,
      normalBalance: meta.normalBalance,
      isDrawings: meta.isDrawings,
      ifrs18Group: meta.ifrs18Group,
      debits: [],
      credits: [],
    };
    buckets.set(key, created);
    return created;
  };

  for (const group of groups) {
    const debitLines = group.rows.filter(
      (r) => r.debit > 0 && r.credit === 0 && r.accountName
    );
    const creditLines = group.rows.filter(
      (r) => r.credit > 0 && r.debit === 0 && r.accountName
    );
    const debitSum = roundNum(group.rows.reduce((s, r) => s + r.debit, 0));
    const creditSum = roundNum(group.rows.reduce((s, r) => s + r.credit, 0));

    totalJournalDebit = roundNum(totalJournalDebit + debitSum);
    totalJournalCredit = roundNum(totalJournalCredit + creditSum);

    if (
      debitLines.length === 0 ||
      creditLines.length === 0 ||
      debitSum <= 0 ||
      debitSum !== creditSum
    ) {
      skippedUnbalancedCount += 1;
      continue;
    }

    postedEntriesCount += 1;
    const entryDate = group.date || '—';

    const counterForDebits =
      creditLines.length > 1
        ? 'إلى مذكورين'
        : `إلى حـ/ ${creditLines[0].accountName}`;
    const counterForCredits =
      debitLines.length > 1
        ? 'من مذكورين'
        : `من حـ/ ${debitLines[0].accountName}`;

    for (const dl of debitLines) {
      ensureBucket(dl.accountName).debits.push({
        date: dl.date || entryDate,
        counterLabel: counterForDebits,
        amount: dl.debit,
      });
    }
    for (const cl of creditLines) {
      ensureBucket(cl.accountName).credits.push({
        date: cl.date || entryDate,
        counterLabel: counterForCredits,
        amount: cl.credit,
      });
      const clMeta = classifyAccount(cl.accountName);
      if (clMeta.category === 'equity' && !clMeta.isDrawings && group.entryRef !== '1') {
        capitalAdditions = roundNum(capitalAdditions + cl.credit);
      }
    }

    // تصنيف التدفقات النقدية للعمليات المتزنة التي تمس الصندوق أو البنك
    const netCashDelta = roundNum(
      debitLines
        .filter((d) => isCashEquivalentAccount(d.accountName))
        .reduce((s, d) => s + d.debit, 0) -
        creditLines
          .filter((c) => isCashEquivalentAccount(c.accountName))
          .reduce((s, c) => s + c.credit, 0)
    );

    if (netCashDelta !== 0) {
      const nonCashLines = [...debitLines, ...creditLines].filter(
        (l) => !isCashEquivalentAccount(l.accountName)
      );
      let cashClass: 'operating' | 'investing' | 'financing' = 'operating';
      if (nonCashLines.length > 0) {
        const classes = nonCashLines.map((l) => classifyCashCounterparty(l.accountName));
        if (classes.includes('financing')) cashClass = 'financing';
        else if (classes.includes('investing')) cashClass = 'investing';
      }

      if (cashClass === 'financing') {
        financingCashFlow = roundNum(financingCashFlow + netCashDelta);
      } else if (cashClass === 'investing') {
        investingCashFlow = roundNum(investingCashFlow + netCashDelta);
      } else {
        operatingCashFlow = roundNum(operatingCashFlow + netCashDelta);
      }
    }
  }

  const orderedBuckets = Array.from(buckets.values()).sort((a, b) =>
    a.code.localeCompare(b.code, 'en')
  );

  // بناء بيانات الأستاذ للعرض المتجاوب والتفاعلي
  const ledgerBuckets: LedgerBucketView[] = orderedBuckets.map((b) => {
    const debitTotal = roundNum(b.debits.reduce((s, m) => s + m.amount, 0));
    const creditTotal = roundNum(b.credits.reduce((s, m) => s + m.amount, 0));
    const diff = roundNum(Math.abs(debitTotal - creditTotal));
    const balanceSide: 'debit' | 'credit' | 'closed' =
      debitTotal > creditTotal
        ? 'debit'
        : creditTotal > debitTotal
        ? 'credit'
        : 'closed';
    const isAbnormalBalance =
      balanceSide !== 'closed' && balanceSide !== b.normalBalance;

    return {
      name: b.name,
      code: b.code,
      category: b.category,
      categoryLabelAr: b.categoryLabelAr,
      isDrawings: b.isDrawings,
      debits: b.debits,
      credits: b.credits,
      debitTotal,
      creditTotal,
      balanceAmount: diff,
      balanceSide,
      isAbnormalBalance,
    };
  });

  // =========================================================================
  // 1) بناء ورقة دفتر الأستاذ T-Accounts
  // =========================================================================
  const ledgerCells: Record<string, CellData> = {
    B1: {
      raw: 'دفتر الأستاذ العام وحسابات حرف (T-Accounts) — مُرحّل لحظياً',
      style: {
        bold: true,
        fontSize: 14,
        align: 'center',
        bgColor: SEFT_BLUE_BANNER_BG,
        textColor: SEFT_BLUE_BANNER_TEXT,
        borderBottom: 'thick',
      },
    },
  };
  const ledgerMerges: MergeRange[] = [
    { startRow: 0, endRow: 0, startCol: 1, endCol: 13 },
  ];

  if (orderedBuckets.length === 0) {
    ledgerCells.B3 = {
      raw: 'سجّل أول قيد متزن في اليومية لتوليد بطاقات الأستاذ (T-Accounts) تلقائياً.',
      style: {
        bold: true,
        align: 'center',
        bgColor: '#f8fafc',
        textColor: '#475569',
        ...THIN_CELL_BORDERS,
      },
    };
    ledgerMerges.push({ startRow: 2, endRow: 2, startCol: 1, endCol: 13 });
  }

  let cursorRow = 2;
  for (let i = 0; i < orderedBuckets.length; i += 2) {
    const pair = [orderedBuckets[i], orderedBuckets[i + 1]].filter(
      Boolean
    ) as TBucket[];

    let maxMovements = 1;
    for (const b of pair) {
      maxMovements = Math.max(maxMovements, b.debits.length, b.credits.length);
    }
    const bodyRowsCount = maxMovements + 1;
    const headerRow = cursorRow;
    const sideLabelRow = cursorRow + 1;
    const colHeadRow = cursorRow + 2;
    const firstBodyRow = cursorRow + 3;
    const totalRow = firstBodyRow + bodyRowsCount;
    const broughtRow = totalRow + 1;

    pair.forEach((bucket, slotIdx) => {
      const sc = slotIdx === 0 ? 1 : 8;
      const ec = sc + 5;

      ledgerCells[cellKey(headerRow, sc)] = {
        raw: `حـ/ ${bucket.name} (${bucket.code})`,
        style: makeHeaderStyle(SEFT_BLUE_PRIMARY, '#ffffff'),
      };
      ledgerMerges.push({
        startRow: headerRow,
        endRow: headerRow,
        startCol: sc,
        endCol: ec,
      });

      ledgerCells[cellKey(sideLabelRow, sc)] = {
        raw: 'منه (مدين)',
        style: {
          bold: true,
          align: 'center',
          bgColor: '#ecfdf5',
          textColor: '#047857',
          borderTop: 'thick',
          borderRight: 'thin',
          borderBottom: 'thick',
          borderLeft: 'thin',
        },
      };
      ledgerMerges.push({
        startRow: sideLabelRow,
        endRow: sideLabelRow,
        startCol: sc,
        endCol: sc + 2,
      });

      ledgerCells[cellKey(sideLabelRow, sc + 3)] = {
        raw: 'له (دائن)',
        style: {
          bold: true,
          align: 'center',
          bgColor: SEFT_BLUE_SOFT_BG,
          textColor: SEFT_BLUE_PRIMARY,
          borderTop: 'thick',
          borderRight: 'thick',
          borderBottom: 'thick',
          borderLeft: 'thin',
        },
      };
      ledgerMerges.push({
        startRow: sideLabelRow,
        endRow: sideLabelRow,
        startCol: sc + 3,
        endCol: ec,
      });

      const subHeaders = [
        'التاريخ',
        'البيان',
        'المبلغ',
        'التاريخ',
        'البيان',
        'المبلغ',
      ];
      for (let c = 0; c < 6; c += 1) {
        ledgerCells[cellKey(colHeadRow, sc + c)] = {
          raw: subHeaders[c],
          style: {
            bold: true,
            align: 'center',
            bgColor: '#f8fafc',
            borderBottom: 'thin',
            borderRight: c === 3 ? 'thick' : 'thin',
            borderLeft: 'thin',
          },
        };
      }

      for (let r = 0; r < bodyRowsCount; r += 1) {
        const targetR = firstBodyRow + r;
        const dMov = bucket.debits[r];
        const cMov = bucket.credits[r];

        ledgerCells[cellKey(targetR, sc)] = {
          raw: dMov?.date || '',
          style: {
            align: 'center',
            borderRight: 'thin',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
        ledgerCells[cellKey(targetR, sc + 1)] = {
          raw: dMov?.counterLabel || '',
          style: {
            align: 'right',
            borderRight: 'thin',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
        ledgerCells[cellKey(targetR, sc + 2)] = {
          raw: dMov ? String(dMov.amount) : '',
          style: {
            align: 'left',
            numberFormat: 'jod',
            textColor: '#047857',
            bold: Boolean(dMov),
            borderRight: 'thin',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };

        ledgerCells[cellKey(targetR, sc + 3)] = {
          raw: cMov?.date || '',
          style: {
            align: 'center',
            borderRight: 'thick',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
        ledgerCells[cellKey(targetR, sc + 4)] = {
          raw: cMov?.counterLabel || '',
          style: {
            align: 'right',
            borderRight: 'thin',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
        ledgerCells[cellKey(targetR, sc + 5)] = {
          raw: cMov ? String(cMov.amount) : '',
          style: {
            align: 'left',
            numberFormat: 'jod',
            textColor: SEFT_BLUE_PRIMARY,
            bold: Boolean(cMov),
            borderRight: 'thin',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
      }

      const debitSum = roundNum(
        bucket.debits.reduce((s, m) => s + m.amount, 0)
      );
      const creditSum = roundNum(
        bucket.credits.reduce((s, m) => s + m.amount, 0)
      );
      const carriedDiff = roundNum(Math.abs(debitSum - creditSum));

      if (debitSum > creditSum) {
        const carryRowIdx = firstBodyRow + bucket.credits.length;
        ledgerCells[cellKey(carryRowIdx, sc + 4)] = {
          raw: 'رصيد مرحّل',
          style: {
            bold: true,
            italic: true,
            align: 'right',
            bgColor: '#fffbeb',
            textColor: '#b45309',
            borderRight: 'thin',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
        ledgerCells[cellKey(carryRowIdx, sc + 5)] = {
          raw: String(carriedDiff),
          style: {
            bold: true,
            align: 'left',
            numberFormat: 'jod',
            bgColor: '#fffbeb',
            textColor: '#b45309',
            borderRight: 'thin',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
      } else if (creditSum > debitSum) {
        const carryRowIdx = firstBodyRow + bucket.debits.length;
        ledgerCells[cellKey(carryRowIdx, sc + 1)] = {
          raw: 'رصيد مرحّل',
          style: {
            bold: true,
            italic: true,
            align: 'right',
            bgColor: '#fffbeb',
            textColor: '#b45309',
            borderRight: 'thin',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
        ledgerCells[cellKey(carryRowIdx, sc + 2)] = {
          raw: String(carriedDiff),
          style: {
            bold: true,
            align: 'left',
            numberFormat: 'jod',
            bgColor: '#fffbeb',
            textColor: '#b45309',
            borderRight: 'thin',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
      }

      const debitRange = `${cellKey(firstBodyRow, sc + 2)}:${cellKey(
        totalRow - 1,
        sc + 2
      )}`;
      const creditRange = `${cellKey(firstBodyRow, sc + 5)}:${cellKey(
        totalRow - 1,
        sc + 5
      )}`;

      ledgerCells[cellKey(totalRow, sc)] = {
        raw: 'المجموع',
        style: {
          bold: true,
          align: 'center',
          bgColor: '#f1f5f9',
          borderTop: 'thin',
          borderBottom: 'double',
          borderRight: 'thin',
        },
      };
      ledgerCells[cellKey(totalRow, sc + 1)] = {
        raw: '',
        style: { bgColor: '#f1f5f9', borderTop: 'thin', borderBottom: 'double' },
      };
      ledgerCells[cellKey(totalRow, sc + 2)] = {
        raw: `=SUM(${debitRange})`,
        style: {
          bold: true,
          align: 'left',
          numberFormat: 'jod',
          bgColor: '#f1f5f9',
          borderTop: 'thin',
          borderBottom: 'double',
          borderLeft: 'thin',
        },
      };

      ledgerCells[cellKey(totalRow, sc + 3)] = {
        raw: 'المجموع',
        style: {
          bold: true,
          align: 'center',
          bgColor: '#f1f5f9',
          borderTop: 'thin',
          borderBottom: 'double',
          borderRight: 'thick',
        },
      };
      ledgerCells[cellKey(totalRow, sc + 4)] = {
        raw: '',
        style: { bgColor: '#f1f5f9', borderTop: 'thin', borderBottom: 'double' },
      };
      ledgerCells[cellKey(totalRow, sc + 5)] = {
        raw: `=SUM(${creditRange})`,
        style: {
          bold: true,
          align: 'left',
          numberFormat: 'jod',
          bgColor: '#f1f5f9',
          borderTop: 'thin',
          borderBottom: 'double',
          borderLeft: 'thin',
        },
      };

      if (debitSum > creditSum) {
        ledgerCells[cellKey(broughtRow, sc + 1)] = {
          raw: 'رصيد منقول (مدين)',
          style: {
            bold: true,
            align: 'right',
            bgColor: '#ecfdf5',
            textColor: '#047857',
            borderRight: 'thin',
            borderBottom: 'thin',
          },
        };
        ledgerCells[cellKey(broughtRow, sc + 2)] = {
          raw: String(carriedDiff),
          style: {
            bold: true,
            align: 'left',
            numberFormat: 'jod',
            bgColor: '#ecfdf5',
            textColor: '#047857',
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
        ledgerCells[cellKey(broughtRow, sc + 3)] = {
          raw: '',
          style: { borderRight: 'thick' },
        };
      } else if (creditSum > debitSum) {
        ledgerCells[cellKey(broughtRow, sc + 3)] = {
          raw: '',
          style: { borderRight: 'thick' },
        };
        ledgerCells[cellKey(broughtRow, sc + 4)] = {
          raw: 'رصيد منقول (دائن)',
          style: {
            bold: true,
            align: 'right',
            bgColor: SEFT_BLUE_SOFT_BG,
            textColor: SEFT_BLUE_PRIMARY,
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
        ledgerCells[cellKey(broughtRow, sc + 5)] = {
          raw: String(carriedDiff),
          style: {
            bold: true,
            align: 'left',
            numberFormat: 'jod',
            bgColor: SEFT_BLUE_SOFT_BG,
            textColor: SEFT_BLUE_PRIMARY,
            borderLeft: 'thin',
            borderBottom: 'thin',
          },
        };
      } else {
        ledgerCells[cellKey(broughtRow, sc + 1)] = {
          raw: 'حساب مقفل (رصيد صفر)',
          style: {
            bold: true,
            align: 'center',
            bgColor: '#f8fafc',
            textColor: '#475569',
          },
        };
      }
    });

    cursorRow = broughtRow + 2;
  }

  // =========================================================================
  // 2) ميزان المراجعة بالمجاميع والأرصدة
  // =========================================================================
  const trialCells: Record<string, CellData> = {
    A1: {
      raw: 'ميزان المراجعة (بالمجاميع والأرصدة) — مترابط لحظياً',
      style: {
        bold: true,
        fontSize: 14,
        align: 'center',
        bgColor: SEFT_BLUE_BANNER_BG,
        textColor: SEFT_BLUE_BANNER_TEXT,
        borderBottom: 'thick',
      },
    },
    A2: { raw: 'الرمز', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },
    B2: { raw: 'اسم الحساب', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },
    C2: {
      raw: 'ميزان المراجعة بالمجاميع',
      style: makeHeaderStyle(SEFT_BLUE_PRIMARY, '#ffffff'),
    },
    E2: {
      raw: 'ميزان المراجعة بالأرصدة',
      style: makeHeaderStyle('#1d4ed8', '#ffffff'),
    },
    G2: { raw: 'نوع الرصيد', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },

    A3: { raw: 'رقم الحساب', style: makeHeaderStyle('#f1f5f9', '#0f172a') },
    B3: { raw: 'الحساب', style: makeHeaderStyle('#f1f5f9', '#0f172a') },
    C3: { raw: 'مجموع المدين', style: makeHeaderStyle('#ecfdf5', '#047857') },
    D3: {
      raw: 'مجموع الدائن',
      style: makeHeaderStyle(SEFT_BLUE_BANNER_BG, SEFT_BLUE_PRIMARY),
    },
    E3: { raw: 'رصيد مدين', style: makeHeaderStyle('#ecfdf5', '#047857') },
    F3: {
      raw: 'رصيد دائن',
      style: makeHeaderStyle(SEFT_BLUE_BANNER_BG, SEFT_BLUE_PRIMARY),
    },
    G3: { raw: 'حالة الرصيد', style: makeHeaderStyle('#f8fafc', '#334155') },
  };
  const trialMerges: MergeRange[] = [
    { startRow: 0, endRow: 0, startCol: 0, endCol: 6 },
    { startRow: 1, endRow: 1, startCol: 2, endCol: 3 },
    { startRow: 1, endRow: 1, startCol: 4, endCol: 5 },
  ];

  let totalTrialDebitSum = 0;
  let totalTrialCreditSum = 0;
  let totalTrialDebitBalance = 0;
  let totalTrialCreditBalance = 0;

  const firstAccountRow = 3;
  if (orderedBuckets.length === 0) {
    trialCells[cellKey(3, 0)] = { raw: '—', style: { align: 'center', ...THIN_CELL_BORDERS } };
    trialCells[cellKey(3, 1)] = {
      raw: 'لا توجد حسابات مرحلة بعد',
      style: { align: 'right', textColor: '#64748b', ...THIN_CELL_BORDERS },
    };
    trialCells[cellKey(3, 2)] = { raw: '0', style: { align: 'left', numberFormat: 'jod', ...THIN_CELL_BORDERS } };
    trialCells[cellKey(3, 3)] = { raw: '0', style: { align: 'left', numberFormat: 'jod', ...THIN_CELL_BORDERS } };
    trialCells[cellKey(3, 4)] = { raw: '=IF(C4>D4,C4-D4,0)', style: { align: 'left', numberFormat: 'jod', ...THIN_CELL_BORDERS } };
    trialCells[cellKey(3, 5)] = { raw: '=IF(D4>C4,D4-C4,0)', style: { align: 'left', numberFormat: 'jod', ...THIN_CELL_BORDERS } };
    trialCells[cellKey(3, 6)] = { raw: '—', style: { align: 'center', ...THIN_CELL_BORDERS } };
  } else {
    orderedBuckets.forEach((bucket, idx) => {
      const r = firstAccountRow + idx;
      const rowNum = r + 1;
      const dSum = roundNum(bucket.debits.reduce((s, m) => s + m.amount, 0));
      const cSum = roundNum(bucket.credits.reduce((s, m) => s + m.amount, 0));
      const dBal = dSum > cSum ? roundNum(dSum - cSum) : 0;
      const cBal = cSum > dSum ? roundNum(cSum - dSum) : 0;

      totalTrialDebitSum = roundNum(totalTrialDebitSum + dSum);
      totalTrialCreditSum = roundNum(totalTrialCreditSum + cSum);
      totalTrialDebitBalance = roundNum(totalTrialDebitBalance + dBal);
      totalTrialCreditBalance = roundNum(totalTrialCreditBalance + cBal);

      trialCells[cellKey(r, 0)] = { raw: bucket.code, style: { align: 'center', ...THIN_CELL_BORDERS } };
      trialCells[cellKey(r, 1)] = { raw: `حـ/ ${bucket.name}`, style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } };
      trialCells[cellKey(r, 2)] = { raw: String(dSum), style: { align: 'left', numberFormat: 'jod', ...THIN_CELL_BORDERS } };
      trialCells[cellKey(r, 3)] = { raw: String(cSum), style: { align: 'left', numberFormat: 'jod', ...THIN_CELL_BORDERS } };
      trialCells[cellKey(r, 4)] = {
        raw: `=IF(C${rowNum}>D${rowNum},C${rowNum}-D${rowNum},0)`,
        style: { align: 'left', numberFormat: 'jod', textColor: '#047857', bold: true, ...THIN_CELL_BORDERS },
      };
      trialCells[cellKey(r, 5)] = {
        raw: `=IF(D${rowNum}>C${rowNum},D${rowNum}-C${rowNum},0)`,
        style: { align: 'left', numberFormat: 'jod', textColor: SEFT_BLUE_PRIMARY, bold: true, ...THIN_CELL_BORDERS },
      };
      trialCells[cellKey(r, 6)] = {
        raw: `=IF(C${rowNum}>D${rowNum},"رصيد مدين",IF(D${rowNum}>C${rowNum},"رصيد دائن","حساب مقفل"))`,
        style: { align: 'center', ...THIN_CELL_BORDERS },
      };
    });
  }

  const lastDataRowNum = firstAccountRow + Math.max(orderedBuckets.length, 1);
  const sumRowIdx = lastDataRowNum;
  const sumRowNum = sumRowIdx + 1;

  trialCells[cellKey(sumRowIdx, 0)] = {
    raw: '—',
    style: { bold: true, align: 'center', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thick', borderBottom: 'double' },
  };
  trialCells[cellKey(sumRowIdx, 1)] = {
    raw: 'المجموع الكلي لميزان المراجعة',
    style: { bold: true, align: 'right', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thick', borderBottom: 'double' },
  };
  trialCells[cellKey(sumRowIdx, 2)] = {
    raw: `=SUM(C4:C${lastDataRowNum})`,
    style: { bold: true, align: 'left', numberFormat: 'jod', bgColor: '#ecfdf5', textColor: '#047857', borderTop: 'thick', borderBottom: 'double' },
  };
  trialCells[cellKey(sumRowIdx, 3)] = {
    raw: `=SUM(D4:D${lastDataRowNum})`,
    style: { bold: true, align: 'left', numberFormat: 'jod', bgColor: SEFT_BLUE_SOFT_BG, textColor: SEFT_BLUE_PRIMARY, borderTop: 'thick', borderBottom: 'double' },
  };
  trialCells[cellKey(sumRowIdx, 4)] = {
    raw: `=SUM(E4:E${lastDataRowNum})`,
    style: { bold: true, align: 'left', numberFormat: 'jod', bgColor: '#ecfdf5', textColor: '#047857', borderTop: 'thick', borderBottom: 'double' },
  };
  trialCells[cellKey(sumRowIdx, 5)] = {
    raw: `=SUM(F4:F${lastDataRowNum})`,
    style: { bold: true, align: 'left', numberFormat: 'jod', bgColor: SEFT_BLUE_SOFT_BG, textColor: SEFT_BLUE_PRIMARY, borderTop: 'thick', borderBottom: 'double' },
  };
  trialCells[cellKey(sumRowIdx, 6)] = {
    raw: `=IF(E${sumRowNum}=F${sumRowNum},IF(C${sumRowNum}=D${sumRowNum},"ميزان متزن","اختلاف بالمجاميع"),"اختلاف بالأرصدة")`,
    style: { bold: true, align: 'center', bgColor: SEFT_BLUE_SOFT_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thick', borderBottom: 'double' },
  };

  // =========================================================================
  // تجميع بيانات القوائم الأربع
  // =========================================================================
  const revenueItems: StatementLineItem[] = [];
  const expenseItems: StatementLineItem[] = [];
  const investingItems: StatementLineItem[] = [];
  const financingItems: StatementLineItem[] = [];

  const assetItems: StatementLineItem[] = [];
  const liabilityItems: StatementLineItem[] = [];
  const equityItems: StatementLineItem[] = [];
  let drawingsAmount = 0;
  let endingCashAndBank = 0;

  for (const b of orderedBuckets) {
    const dSum = roundNum(b.debits.reduce((s, m) => s + m.amount, 0));
    const cSum = roundNum(b.credits.reduce((s, m) => s + m.amount, 0));

    if (b.category === 'revenues') {
      const bal = roundNum(cSum - dSum);
      if (bal !== 0) {
        if (b.ifrs18Group === 'investing') {
          investingItems.push({ code: b.code, name: b.name, amount: bal, ifrs18Group: 'investing' });
        } else {
          revenueItems.push({ code: b.code, name: b.name, amount: bal, ifrs18Group: 'operating' });
        }
      }
    } else if (b.category === 'expenses') {
      const bal = roundNum(dSum - cSum);
      if (bal !== 0) {
        if (b.ifrs18Group === 'financing') {
          financingItems.push({ code: b.code, name: b.name, amount: bal, ifrs18Group: 'financing' });
        } else {
          expenseItems.push({ code: b.code, name: b.name, amount: bal, ifrs18Group: 'operating' });
        }
      }
    } else if (b.category === 'assets') {
      const bal = roundNum(dSum - cSum);
      if (bal !== 0) {
        assetItems.push({ code: b.code, name: b.name, amount: bal });
        if (isCashEquivalentAccount(b.name)) {
          endingCashAndBank = roundNum(endingCashAndBank + bal);
        }
      }
    } else if (b.category === 'liabilities') {
      const bal = roundNum(cSum - dSum);
      if (bal !== 0) liabilityItems.push({ code: b.code, name: b.name, amount: bal });
    } else if (b.category === 'equity') {
      if (b.isDrawings) {
        drawingsAmount = roundNum(drawingsAmount + (dSum - cSum));
      } else {
        const bal = roundNum(cSum - dSum);
        if (bal !== 0) equityItems.push({ code: b.code, name: b.name, amount: bal });
      }
    }
  }

  const allRevenuesCombined = [...revenueItems, ...investingItems];
  const allExpensesCombined = [...expenseItems, ...financingItems];
  const totalRevenues = roundNum(
    allRevenuesCombined.reduce((s, i) => s + i.amount, 0)
  );
  const totalExpenses = roundNum(
    allExpensesCombined.reduce((s, i) => s + i.amount, 0)
  );

  const operatingRevSum = roundNum(
    revenueItems.reduce((s, i) => s + i.amount, 0)
  );
  const operatingExpSum = roundNum(
    expenseItems.reduce((s, i) => s + i.amount, 0)
  );
  const operatingProfit = roundNum(operatingRevSum - operatingExpSum);

  const netInvestingIncome = roundNum(
    investingItems.reduce((s, i) => s + i.amount, 0)
  );
  const profitBeforeFinancingAndTax = roundNum(operatingProfit + netInvestingIncome);
  const netFinancingCost = roundNum(
    financingItems.reduce((s, i) => s + i.amount, 0)
  );
  const netIncome = roundNum(profitBeforeFinancingAndTax - netFinancingCost);

  // =========================================================================
  // 3) بناء ورقة قائمة الدخل وفق القالب المحدد (IAS 1 أو IFRS 18)
  // =========================================================================
  const incomeCells: Record<string, CellData> = {
    A1: {
      raw:
        incomeStandard === 'IFRS18'
          ? 'قائمة الأرباح والخسائر وفق معيار IFRS 18 الجديد (2027) — التشغيل / الاستثمار / التمويل'
          : 'قائمة الدخل الشاملة وفق المعيار الحالي (IAS 1) — مترابطة لحظياً',
      style: {
        bold: true,
        fontSize: 14,
        align: 'center',
        bgColor: SEFT_BLUE_BANNER_BG,
        textColor: SEFT_BLUE_BANNER_TEXT,
        borderBottom: 'thick',
      },
    },
    A2: { raw: 'الرمز', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },
    B2: {
      raw: 'البند / اسم الحساب',
      style: makeHeaderStyle(SEFT_BLUE_PRIMARY, '#ffffff'),
    },
    C2: { raw: 'المبلغ (د.أ)', style: makeHeaderStyle('#1d4ed8', '#ffffff') },
    D2: {
      raw: incomeStandard === 'IFRS18' ? 'فئة IFRS 18' : 'التبويب المحاسبي',
      style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff'),
    },
  };
  const incomeMerges: MergeRange[] = [
    { startRow: 0, endRow: 0, startCol: 0, endCol: 3 },
  ];

  let ir = 2;

  if (incomeStandard === 'IAS1') {
    incomeCells[cellKey(ir, 0)] = {
      raw: 'أولاً: الإيرادات (IAS 1)',
      style: {
        bold: true,
        align: 'right',
        bgColor: SEFT_BLUE_SOFT_BG,
        textColor: SEFT_BLUE_BANNER_TEXT,
        ...THIN_CELL_BORDERS,
      },
    };
    incomeMerges.push({ startRow: ir, endRow: ir, startCol: 0, endCol: 3 });
    ir += 1;

    const revStartRowNum = ir + 1;
    const revList =
      allRevenuesCombined.length > 0
        ? allRevenuesCombined
        : [
            {
              code: '400',
              name: 'لا توجد إيرادات مسجلة في اليومية بعد',
              amount: 0,
            },
          ];

    for (const item of revList) {
      incomeCells[cellKey(ir, 0)] = { raw: item.code, style: { align: 'center', ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 1)] = { raw: `حـ/ ${item.name}`, style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 2)] = {
        raw: String(item.amount),
        style: { align: 'left', numberFormat: 'jod', textColor: '#047857', bold: true, ...THIN_CELL_BORDERS },
      };
      incomeCells[cellKey(ir, 3)] = { raw: 'إيرادات', style: { align: 'center', textColor: '#047857', ...THIN_CELL_BORDERS } };
      ir += 1;
    }
    const revEndRowNum = ir;
    const revTotalRowNum = ir + 1;

    incomeCells[cellKey(ir, 0)] = {
      raw: '—',
      style: { bold: true, align: 'center', bgColor: '#ecfdf5', borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 1)] = {
      raw: 'إجمالي الإيرادات',
      style: { bold: true, align: 'right', bgColor: '#ecfdf5', textColor: '#065f46', borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 2)] = {
      raw: `=SUM(C${revStartRowNum}:C${revEndRowNum})`,
      style: { bold: true, align: 'left', numberFormat: 'jod', bgColor: '#ecfdf5', textColor: '#047857', borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 3)] = {
      raw: 'مجموع الإيرادات',
      style: { bold: true, align: 'center', bgColor: '#ecfdf5', textColor: '#065f46', borderTop: 'thin', borderBottom: 'thick' },
    };
    ir += 1;

    incomeCells[cellKey(ir, 0)] = {
      raw: 'ثانياً: المشتريات والمصروفات',
      style: {
        bold: true,
        align: 'right',
        bgColor: SEFT_BLUE_SOFT_BG,
        textColor: SEFT_BLUE_BANNER_TEXT,
        ...THIN_CELL_BORDERS,
      },
    };
    incomeMerges.push({ startRow: ir, endRow: ir, startCol: 0, endCol: 3 });
    ir += 1;

    const expStartRowNum = ir + 1;
    const expList =
      allExpensesCombined.length > 0
        ? allExpensesCombined
        : [
            {
              code: '500',
              name: 'لا توجد مصروفات أو مشتريات مسجلة بعد',
              amount: 0,
            },
          ];

    for (const item of expList) {
      incomeCells[cellKey(ir, 0)] = { raw: item.code, style: { align: 'center', ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 1)] = { raw: `حـ/ ${item.name}`, style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 2)] = {
        raw: String(item.amount),
        style: { align: 'left', numberFormat: 'jod', textColor: '#b91c1c', bold: true, ...THIN_CELL_BORDERS },
      };
      incomeCells[cellKey(ir, 3)] = { raw: 'مصروفات / تكاليف', style: { align: 'center', textColor: '#b91c1c', ...THIN_CELL_BORDERS } };
      ir += 1;
    }
    const expEndRowNum = ir;
    const expTotalRowNum = ir + 1;

    incomeCells[cellKey(ir, 0)] = {
      raw: '—',
      style: { bold: true, align: 'center', bgColor: '#fff1f2', borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 1)] = {
      raw: 'إجمالي المصروفات والمشتريات',
      style: { bold: true, align: 'right', bgColor: '#fff1f2', textColor: '#9f1239', borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 2)] = {
      raw: `=SUM(C${expStartRowNum}:C${expEndRowNum})`,
      style: { bold: true, align: 'left', numberFormat: 'jod', bgColor: '#fff1f2', textColor: '#b91c1c', borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 3)] = {
      raw: 'مجموع المصروفات',
      style: { bold: true, align: 'center', bgColor: '#fff1f2', textColor: '#9f1239', borderTop: 'thin', borderBottom: 'thick' },
    };
    ir += 1;

    const netRowNum = ir + 1;
    incomeCells[cellKey(ir, 0)] = {
      raw: 'النتيجة',
      style: { bold: true, align: 'center', bgColor: SEFT_BLUE_PRIMARY, textColor: '#ffffff', borderTop: 'thick', borderBottom: 'double' },
    };
    incomeCells[cellKey(ir, 1)] = {
      raw: 'صافي الربح / (الخسارة) للفترة المالية',
      style: { bold: true, fontSize: 14, align: 'right', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thick', borderBottom: 'double' },
    };
    incomeCells[cellKey(ir, 2)] = {
      raw: `=C${revTotalRowNum}-C${expTotalRowNum}`,
      style: {
        bold: true,
        fontSize: 14,
        align: 'left',
        numberFormat: 'jod',
        bgColor: netIncome >= 0 ? '#ecfdf5' : '#ffe4e6',
        textColor: netIncome >= 0 ? '#047857' : '#b91c1c',
        borderTop: 'thick',
        borderBottom: 'double',
      },
    };
    incomeCells[cellKey(ir, 3)] = {
      raw: `=IF(C${netRowNum}>0,"صافي ربح",IF(C${netRowNum}<0,"صافي خسارة","نقطة تعادل"))`,
      style: {
        bold: true,
        align: 'center',
        bgColor: netIncome >= 0 ? '#ecfdf5' : '#ffe4e6',
        textColor: netIncome >= 0 ? '#047857' : '#b91c1c',
        borderTop: 'thick',
        borderBottom: 'double',
      },
    };
  } else {
    // قالب IFRS 18 الجديد (التشغيل -> الربح التشغيلي -> الاستثمار -> الربح قبل التمويل والضريبة -> التمويل -> صافي الربح)
    incomeCells[cellKey(ir, 0)] = {
      raw: '1. فئة التشغيل (Operating Category — IFRS 18)',
      style: { bold: true, align: 'right', bgColor: SEFT_BLUE_SOFT_BG, textColor: SEFT_BLUE_BANNER_TEXT, ...THIN_CELL_BORDERS },
    };
    incomeMerges.push({ startRow: ir, endRow: ir, startCol: 0, endCol: 3 });
    ir += 1;

    const opStartRowNum = ir + 1;
    const opRows: Array<{ code: string; label: string; signedAmount: number }> = [
      ...revenueItems.map((r) => ({ code: r.code, label: `إيراد: حـ/ ${r.name}`, signedAmount: r.amount })),
      ...expenseItems.map((e) => ({ code: e.code, label: `تكلفة / مصروف: حـ/ ${e.name}`, signedAmount: -e.amount })),
    ];
    if (opRows.length === 0) {
      opRows.push({ code: 'OP', label: 'لا توجد عمليات تشغيلية مسجلة بعد', signedAmount: 0 });
    }
    for (const op of opRows) {
      incomeCells[cellKey(ir, 0)] = { raw: op.code, style: { align: 'center', ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 1)] = { raw: op.label, style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 2)] = {
        raw: String(op.signedAmount),
        style: {
          align: 'left',
          numberFormat: 'jod',
          textColor: op.signedAmount >= 0 ? '#047857' : '#b91c1c',
          bold: true,
          ...THIN_CELL_BORDERS,
        },
      };
      incomeCells[cellKey(ir, 3)] = { raw: 'فئة التشغيل', style: { align: 'center', textColor: SEFT_BLUE_PRIMARY, ...THIN_CELL_BORDERS } };
      ir += 1;
    }
    const opEndRowNum = ir;
    const opTotalRowNum = ir + 1;

    incomeCells[cellKey(ir, 0)] = {
      raw: 'مجموع 1',
      style: { bold: true, align: 'center', bgColor: SEFT_BLUE_BANNER_BG, borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 1)] = {
      raw: 'الربح / (الخسارة) التشغيلي (مجموع فرعي إلزامي)',
      style: { bold: true, align: 'right', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 2)] = {
      raw: `=SUM(C${opStartRowNum}:C${opEndRowNum})`,
      style: { bold: true, align: 'left', numberFormat: 'jod', bgColor: SEFT_BLUE_BANNER_BG, textColor: operatingProfit >= 0 ? '#047857' : '#b91c1c', borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 3)] = {
      raw: 'Subtotal — IFRS 18',
      style: { bold: true, align: 'center', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thin', borderBottom: 'thick' },
    };
    ir += 1;

    // 2. فئة الاستثمار
    incomeCells[cellKey(ir, 0)] = {
      raw: '2. فئة الاستثمار (Investing Category — IFRS 18)',
      style: { bold: true, align: 'right', bgColor: SEFT_BLUE_SOFT_BG, textColor: SEFT_BLUE_BANNER_TEXT, ...THIN_CELL_BORDERS },
    };
    incomeMerges.push({ startRow: ir, endRow: ir, startCol: 0, endCol: 3 });
    ir += 1;

    const invStartRowNum = ir + 1;
    const invList =
      investingItems.length > 0
        ? investingItems
        : [{ code: 'INV', name: 'عوائد استثمارية وعقارية (لا يوجد حالياً)', amount: 0 }];

    for (const inv of invList) {
      incomeCells[cellKey(ir, 0)] = { raw: inv.code, style: { align: 'center', ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 1)] = { raw: `حـ/ ${inv.name}`, style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 2)] = { raw: String(inv.amount), style: { align: 'left', numberFormat: 'jod', textColor: '#047857', bold: true, ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 3)] = { raw: 'فئة الاستثمار', style: { align: 'center', textColor: '#1d4ed8', ...THIN_CELL_BORDERS } };
      ir += 1;
    }
    const invEndRowNum = ir;
    const beforeFinRowNum = ir + 1;

    incomeCells[cellKey(ir, 0)] = {
      raw: 'مجموع 2',
      style: { bold: true, align: 'center', bgColor: SEFT_BLUE_BANNER_BG, borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 1)] = {
      raw: 'الربح قبل التمويل وضرائب الدخل (مجموع فرعي إلزامي)',
      style: { bold: true, align: 'right', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 2)] = {
      raw: `=C${opTotalRowNum}+SUM(C${invStartRowNum}:C${invEndRowNum})`,
      style: { bold: true, align: 'left', numberFormat: 'jod', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_PRIMARY, borderTop: 'thin', borderBottom: 'thick' },
    };
    incomeCells[cellKey(ir, 3)] = {
      raw: 'Subtotal — IFRS 18',
      style: { bold: true, align: 'center', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thin', borderBottom: 'thick' },
    };
    ir += 1;

    // 3. فئة التمويل
    incomeCells[cellKey(ir, 0)] = {
      raw: '3. فئة التمويل (Financing Category — IFRS 18)',
      style: { bold: true, align: 'right', bgColor: SEFT_BLUE_SOFT_BG, textColor: SEFT_BLUE_BANNER_TEXT, ...THIN_CELL_BORDERS },
    };
    incomeMerges.push({ startRow: ir, endRow: ir, startCol: 0, endCol: 3 });
    ir += 1;

    const finStartRowNum = ir + 1;
    const finList =
      financingItems.length > 0
        ? financingItems
        : [{ code: 'FIN', name: 'تكاليف تمويل وفوائد قروض (لا يوجد حالياً)', amount: 0 }];
    for (const fin of finList) {
      incomeCells[cellKey(ir, 0)] = { raw: fin.code, style: { align: 'center', ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 1)] = { raw: `حـ/ ${fin.name}`, style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 2)] = { raw: String(-fin.amount), style: { align: 'left', numberFormat: 'jod', textColor: '#b91c1c', bold: true, ...THIN_CELL_BORDERS } };
      incomeCells[cellKey(ir, 3)] = { raw: 'فئة التمويل', style: { align: 'center', textColor: '#9f1239', ...THIN_CELL_BORDERS } };
      ir += 1;
    }
    const finEndRowNum = ir;

    const netRowNum = ir + 1;
    incomeCells[cellKey(ir, 0)] = {
      raw: 'النتيجة',
      style: { bold: true, align: 'center', bgColor: SEFT_BLUE_PRIMARY, textColor: '#ffffff', borderTop: 'thick', borderBottom: 'double' },
    };
    incomeCells[cellKey(ir, 1)] = {
      raw: 'صافي الربح / (الخسارة) للفترة (متطابق رياضياً مع IAS 1)',
      style: { bold: true, fontSize: 14, align: 'right', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thick', borderBottom: 'double' },
    };
    incomeCells[cellKey(ir, 2)] = {
      raw: `=C${beforeFinRowNum}+SUM(C${finStartRowNum}:C${finEndRowNum})`,
      style: {
        bold: true,
        fontSize: 14,
        align: 'left',
        numberFormat: 'jod',
        bgColor: netIncome >= 0 ? '#ecfdf5' : '#ffe4e6',
        textColor: netIncome >= 0 ? '#047857' : '#b91c1c',
        borderTop: 'thick',
        borderBottom: 'double',
      },
    };
    incomeCells[cellKey(ir, 3)] = {
      raw: `=IF(C${netRowNum}>0,"صافي ربح",IF(C${netRowNum}<0,"صافي خسارة","نقطة تعادل"))`,
      style: {
        bold: true,
        align: 'center',
        bgColor: netIncome >= 0 ? '#ecfdf5' : '#ffe4e6',
        textColor: netIncome >= 0 ? '#047857' : '#b91c1c',
        borderTop: 'thick',
        borderBottom: 'double',
      },
    };
    ir += 1;

    incomeCells[cellKey(ir, 0)] = {
      raw: `إفصاح مقاييس الأداء الإدارة (MPMs): هامش الربح التشغيلي = ${
        operatingRevSum > 0 ? roundNum((operatingProfit / operatingRevSum) * 100) : 0
      }% — راجع المصدر الرسمي لمعيار IFRS 18`,
      style: { italic: true, align: 'right', bgColor: '#f8fafc', textColor: '#334155', ...THIN_CELL_BORDERS },
    };
    incomeMerges.push({ startRow: ir, endRow: ir, startCol: 0, endCol: 3 });
  }

  // =========================================================================
  // 4) قائمة المركز المالي (Balance Sheet)
  // =========================================================================
  const totalAssets = roundNum(assetItems.reduce((s, i) => s + i.amount, 0));
  const totalLiabilities = roundNum(
    liabilityItems.reduce((s, i) => s + i.amount, 0)
  );
  const capitalTotal = roundNum(equityItems.reduce((s, i) => s + i.amount, 0));
  const openingCapital = roundNum(Math.max(0, capitalTotal - capitalAdditions));
  const totalEquity = roundNum(capitalTotal + netIncome - drawingsAmount);
  const isBalanceSheetBalanced =
    orderedBuckets.length > 0 &&
    Math.abs(totalAssets - (totalLiabilities + totalEquity)) < 0.01;

  const balanceCells: Record<string, CellData> = {
    A1: {
      raw: 'قائمة المركز المالي (الميزانية العمومية) — الأصول = الالتزامات + حقوق الملكية',
      style: {
        bold: true,
        fontSize: 14,
        align: 'center',
        bgColor: SEFT_BLUE_BANNER_BG,
        textColor: SEFT_BLUE_BANNER_TEXT,
        borderBottom: 'thick',
      },
    },
    A2: { raw: 'جانب الأصول (الموجودات)', style: makeHeaderStyle(SEFT_BLUE_PRIMARY, '#ffffff') },
    D2: { raw: '', style: { bgColor: '#f1f5f9' } },
    E2: { raw: 'جانب الالتزامات وحقوق الملكية', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },

    A3: { raw: 'الرمز', style: makeHeaderStyle('#eff6ff', '#1e3a8a') },
    B3: { raw: 'حساب الأصل', style: makeHeaderStyle('#eff6ff', '#1e3a8a') },
    C3: { raw: 'الرصيد (د.أ)', style: makeHeaderStyle('#eff6ff', '#1e3a8a') },
    D3: { raw: '', style: { bgColor: '#f1f5f9' } },
    E3: { raw: 'الرمز', style: makeHeaderStyle('#f1f5f9', '#0f172a') },
    F3: { raw: 'الالتزام / حق الملكية', style: makeHeaderStyle('#f1f5f9', '#0f172a') },
    G3: { raw: 'الرصيد (د.أ)', style: makeHeaderStyle('#f1f5f9', '#0f172a') },
  };
  const balanceMerges: MergeRange[] = [
    { startRow: 0, endRow: 0, startCol: 0, endCol: 6 },
    { startRow: 1, endRow: 1, startCol: 0, endCol: 2 },
    { startRow: 1, endRow: 1, startCol: 4, endCol: 6 },
  ];

  const rightRows: Array<{ code: string; label: string; amount: number }> =
    assetItems.length > 0
      ? assetItems.map((a) => ({ code: a.code, label: `حـ/ ${a.name}`, amount: a.amount }))
      : [{ code: '100', label: 'لا توجد أصول مسجلة بعد', amount: 0 }];

  const leftRows: Array<{
    code: string;
    label: string;
    amount: number;
    isHighlight?: boolean;
    isNegative?: boolean;
  }> = [];
  for (const liab of liabilityItems) {
    leftRows.push({ code: liab.code, label: `حـ/ ${liab.name} (التزام)`, amount: liab.amount });
  }
  for (const eq of equityItems) {
    leftRows.push({ code: eq.code, label: `حـ/ ${eq.name} (حق ملكية)`, amount: eq.amount });
  }
  if (netIncome !== 0 || orderedBuckets.length > 0) {
    leftRows.push({
      code: 'P&L',
      label: 'صافي الربح / (الخسارة) من قائمة الدخل',
      amount: netIncome,
      isHighlight: true,
    });
  }
  if (drawingsAmount !== 0) {
    leftRows.push({
      code: '302',
      label: 'يُطرح: المسحوبات الشخصية',
      amount: -drawingsAmount,
      isNegative: true,
    });
  }
  if (leftRows.length === 0) {
    leftRows.push({ code: '200/300', label: 'لا توجد التزامات أو حقوق ملكية بعد', amount: 0 });
  }

  const maxSideRows = Math.max(rightRows.length, leftRows.length);
  const bsStartRowIdx = 3;

  for (let i = 0; i < maxSideRows; i += 1) {
    const r = bsStartRowIdx + i;
    const rAsset = rightRows[i];
    const rLiab = leftRows[i];

    balanceCells[cellKey(r, 0)] = { raw: rAsset ? rAsset.code : '', style: { align: 'center', ...THIN_CELL_BORDERS } };
    balanceCells[cellKey(r, 1)] = { raw: rAsset ? rAsset.label : '', style: { align: 'right', bold: Boolean(rAsset), ...THIN_CELL_BORDERS } };
    balanceCells[cellKey(r, 2)] = {
      raw: rAsset ? String(rAsset.amount) : '',
      style: { align: 'left', numberFormat: 'jod', textColor: '#047857', bold: Boolean(rAsset), ...THIN_CELL_BORDERS },
    };
    balanceCells[cellKey(r, 3)] = { raw: '', style: { bgColor: '#f8fafc' } };

    balanceCells[cellKey(r, 4)] = { raw: rLiab ? rLiab.code : '', style: { align: 'center', ...THIN_CELL_BORDERS } };
    balanceCells[cellKey(r, 5)] = {
      raw: rLiab ? rLiab.label : '',
      style: {
        align: 'right',
        bold: Boolean(rLiab),
        bgColor: rLiab?.isHighlight ? '#eff6ff' : rLiab?.isNegative ? '#fff1f2' : undefined,
        textColor: rLiab?.isHighlight ? SEFT_BLUE_PRIMARY : rLiab?.isNegative ? '#b91c1c' : undefined,
        ...THIN_CELL_BORDERS,
      },
    };
    balanceCells[cellKey(r, 6)] = {
      raw: rLiab ? String(rLiab.amount) : '',
      style: {
        align: 'left',
        numberFormat: 'jod',
        bgColor: rLiab?.isHighlight ? '#eff6ff' : rLiab?.isNegative ? '#fff1f2' : undefined,
        textColor: rLiab?.isNegative ? '#b91c1c' : SEFT_BLUE_PRIMARY,
        bold: Boolean(rLiab),
        ...THIN_CELL_BORDERS,
      },
    };
  }

  const bsLastDataRowNum = bsStartRowIdx + maxSideRows;
  const bsTotalRowIdx = bsLastDataRowNum;
  const bsTotalRowNum = bsTotalRowIdx + 1;

  balanceCells[cellKey(bsTotalRowIdx, 0)] = {
    raw: '—',
    style: { bold: true, align: 'center', bgColor: SEFT_BLUE_BANNER_BG, borderTop: 'thick', borderBottom: 'double' },
  };
  balanceCells[cellKey(bsTotalRowIdx, 1)] = {
    raw: 'إجمالي الأصول',
    style: { bold: true, align: 'right', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thick', borderBottom: 'double' },
  };
  balanceCells[cellKey(bsTotalRowIdx, 2)] = {
    raw: `=SUM(C4:C${bsLastDataRowNum})`,
    style: { bold: true, align: 'left', numberFormat: 'jod', bgColor: '#ecfdf5', textColor: '#047857', borderTop: 'thick', borderBottom: 'double' },
  };
  balanceCells[cellKey(bsTotalRowIdx, 3)] = {
    raw: 'يساوي',
    style: { bold: true, align: 'center', bgColor: '#f1f5f9', textColor: SEFT_BLUE_PRIMARY },
  };
  balanceCells[cellKey(bsTotalRowIdx, 4)] = {
    raw: '—',
    style: { bold: true, align: 'center', bgColor: SEFT_BLUE_BANNER_BG, borderTop: 'thick', borderBottom: 'double' },
  };
  balanceCells[cellKey(bsTotalRowIdx, 5)] = {
    raw: 'إجمالي الالتزامات وحقوق الملكية',
    style: { bold: true, align: 'right', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thick', borderBottom: 'double' },
  };
  balanceCells[cellKey(bsTotalRowIdx, 6)] = {
    raw: `=SUM(G4:G${bsLastDataRowNum})`,
    style: { bold: true, align: 'left', numberFormat: 'jod', bgColor: SEFT_BLUE_SOFT_BG, textColor: SEFT_BLUE_PRIMARY, borderTop: 'thick', borderBottom: 'double' },
  };

  const verifyRowIdx = bsTotalRowIdx + 1;
  balanceCells[cellKey(verifyRowIdx, 0)] = {
    raw: `=IF(ABS(C${bsTotalRowNum}-G${bsTotalRowNum})<0.01,"المعادلة المحاسبية متزنة 100% (الأصول = الالتزامات + حقوق الملكية)","يرجى مراجعة توازن القيود في اليومية")`,
    style: {
      bold: true,
      align: 'center',
      bgColor: isBalanceSheetBalanced ? '#ecfdf5' : '#eff6ff',
      textColor: isBalanceSheetBalanced ? '#047857' : SEFT_BLUE_BANNER_TEXT,
      ...THIN_CELL_BORDERS,
    },
  };
  balanceMerges.push({ startRow: verifyRowIdx, endRow: verifyRowIdx, startCol: 0, endCol: 6 });

  // =========================================================================
  // 5) قائمة التغيرات في حقوق الملكية (Statement of Changes in Equity)
  // =========================================================================
  const equityCells: Record<string, CellData> = {
    A1: {
      raw: 'قائمة التغيرات في حقوق الملكية — تتبع حركة رأس المال والربح والمسحوبات',
      style: { bold: true, fontSize: 14, align: 'center', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderBottom: 'thick' },
    },
    A2: { raw: 'الرمز', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },
    B2: { raw: 'البند', style: makeHeaderStyle(SEFT_BLUE_PRIMARY, '#ffffff') },
    C2: { raw: 'المبلغ (د.أ)', style: makeHeaderStyle('#1d4ed8', '#ffffff') },
    D2: { raw: 'الأثر على حقوق الملكية', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },

    A3: { raw: '301', style: { align: 'center', ...THIN_CELL_BORDERS } },
    B3: { raw: 'رأس المال الأساسي (أول التأسيس)', style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } },
    C3: { raw: String(openingCapital), style: { align: 'left', numberFormat: 'jod', textColor: SEFT_BLUE_PRIMARY, bold: true, ...THIN_CELL_BORDERS } },
    D3: { raw: 'أساس حقوق الملكية', style: { align: 'center', ...THIN_CELL_BORDERS } },

    A4: { raw: '301+', style: { align: 'center', ...THIN_CELL_BORDERS } },
    B4: { raw: 'يُضاف: إضافات رأس المال خلال الفترة', style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } },
    C4: { raw: String(capitalAdditions), style: { align: 'left', numberFormat: 'jod', textColor: '#047857', bold: true, ...THIN_CELL_BORDERS } },
    D4: { raw: 'زيادة استثمار المالك', style: { align: 'center', textColor: '#047857', ...THIN_CELL_BORDERS } },

    A5: { raw: 'P&L', style: { align: 'center', ...THIN_CELL_BORDERS } },
    B5: { raw: 'يُضاف / يُطرح: صافي الربح أو الخسارة من قائمة الدخل', style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } },
    C5: { raw: String(netIncome), style: { align: 'left', numberFormat: 'jod', textColor: netIncome >= 0 ? '#047857' : '#b91c1c', bold: true, ...THIN_CELL_BORDERS } },
    D5: { raw: netIncome >= 0 ? 'تضاف الأرباح للملكية' : 'تخفض الخسارة الملكية', style: { align: 'center', ...THIN_CELL_BORDERS } },

    A6: { raw: '302', style: { align: 'center', ...THIN_CELL_BORDERS } },
    B6: { raw: 'يُطرح: المسحوبات الشخصية للمالك', style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } },
    C6: { raw: String(-drawingsAmount), style: { align: 'left', numberFormat: 'jod', textColor: '#b91c1c', bold: true, ...THIN_CELL_BORDERS } },
    D6: { raw: 'تخفيض حقوق الملكية', style: { align: 'center', textColor: '#b91c1c', ...THIN_CELL_BORDERS } },

    A7: { raw: '—', style: { bold: true, align: 'center', bgColor: SEFT_BLUE_PRIMARY, textColor: '#ffffff', borderTop: 'thick', borderBottom: 'double' } },
    B7: { raw: 'صافي حقوق الملكية في نهاية الفترة', style: { bold: true, fontSize: 14, align: 'right', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thick', borderBottom: 'double' } },
    C7: { raw: '=SUM(C3:C6)', style: { bold: true, fontSize: 14, align: 'left', numberFormat: 'jod', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_PRIMARY, borderTop: 'thick', borderBottom: 'double' } },
    D7: { raw: 'مطابق مع المركز المالي', style: { bold: true, align: 'center', bgColor: '#ecfdf5', textColor: '#047857', borderTop: 'thick', borderBottom: 'double' } },
  };
  const equityMerges: MergeRange[] = [
    { startRow: 0, endRow: 0, startCol: 0, endCol: 3 },
  ];

  // =========================================================================
  // 6) قائمة التدفقات النقدية (Statement of Cash Flows)
  // =========================================================================
  const netCashChange = roundNum(
    operatingCashFlow + investingCashFlow + financingCashFlow
  );
  const cashFlowCells: Record<string, CellData> = {
    A1: {
      raw: 'قائمة التدفقات النقدية (الصندوق + البنك) — مصنفة حسب الأنشطة الثلاثة',
      style: { bold: true, fontSize: 14, align: 'center', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderBottom: 'thick' },
    },
    A2: { raw: 'الرمز', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },
    B2: { raw: 'النشاط النقدي', style: makeHeaderStyle(SEFT_BLUE_PRIMARY, '#ffffff') },
    C2: { raw: 'صافي التدفق (د.أ)', style: makeHeaderStyle('#1d4ed8', '#ffffff') },
    D2: { raw: 'التفسير المحاسبي', style: makeHeaderStyle(SEFT_BLUE_DEEP, '#ffffff') },

    A3: { raw: 'CFO', style: { align: 'center', ...THIN_CELL_BORDERS } },
    B3: { raw: 'صافي التدفقات النقدية من الأنشطة التشغيلية', style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } },
    C3: { raw: String(operatingCashFlow), style: { align: 'left', numberFormat: 'jod', textColor: operatingCashFlow >= 0 ? '#047857' : '#b91c1c', bold: true, ...THIN_CELL_BORDERS } },
    D3: { raw: 'المبيعات المحصلة والمشتريات والمصاريف المدفوعة', style: { align: 'right', ...THIN_CELL_BORDERS } },

    A4: { raw: 'CFI', style: { align: 'center', ...THIN_CELL_BORDERS } },
    B4: { raw: 'صافي التدفقات النقدية من الأنشطة الاستثمارية', style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } },
    C4: { raw: String(investingCashFlow), style: { align: 'left', numberFormat: 'jod', textColor: investingCashFlow >= 0 ? '#047857' : '#b91c1c', bold: true, ...THIN_CELL_BORDERS } },
    D4: { raw: 'شراء وبيع الأصول الثابتة والتجهيزات', style: { align: 'right', ...THIN_CELL_BORDERS } },

    A5: { raw: 'CFF', style: { align: 'center', ...THIN_CELL_BORDERS } },
    B5: { raw: 'صافي التدفقات النقدية من الأنشطة التمويلية', style: { align: 'right', bold: true, ...THIN_CELL_BORDERS } },
    C5: { raw: String(financingCashFlow), style: { align: 'left', numberFormat: 'jod', textColor: financingCashFlow >= 0 ? '#047857' : '#b91c1c', bold: true, ...THIN_CELL_BORDERS } },
    D5: { raw: 'رأس المال والقروض والمسحوبات الشخصية', style: { align: 'right', ...THIN_CELL_BORDERS } },

    A6: { raw: '—', style: { bold: true, align: 'center', bgColor: SEFT_BLUE_PRIMARY, textColor: '#ffffff', borderTop: 'thick', borderBottom: 'double' } },
    B6: { raw: 'رصيد النقدية وما يعادلها في نهاية الفترة (الصندوق + البنك)', style: { bold: true, fontSize: 14, align: 'right', bgColor: SEFT_BLUE_BANNER_BG, textColor: SEFT_BLUE_BANNER_TEXT, borderTop: 'thick', borderBottom: 'double' } },
    C6: { raw: '=SUM(C3:C5)', style: { bold: true, fontSize: 14, align: 'left', numberFormat: 'jod', bgColor: '#ecfdf5', textColor: '#047857', borderTop: 'thick', borderBottom: 'double' } },
    D6: { raw: `مطابق للصندوق + البنك (${endingCashAndBank})`, style: { bold: true, align: 'center', bgColor: '#ecfdf5', textColor: '#047857', borderTop: 'thick', borderBottom: 'double' } },
  };
  const cashFlowMerges: MergeRange[] = [
    { startRow: 0, endRow: 0, startCol: 0, endCol: 3 },
  ];

  const fourStatements: FourFinancialStatementsData = {
    incomeStandard,
    revenues: revenueItems,
    expenses: expenseItems,
    investingItems,
    financingItems,
    totalRevenues,
    totalExpenses,
    operatingProfit,
    profitBeforeFinancingAndTax,
    netFinancingCost,
    netIncome,
    mpmNoteAr:
      incomeStandard === 'IFRS18'
        ? `مقياس الأداء التشغيلي (MPM): الربح التشغيلي = ${operatingProfit} د.أ بنسبة هامش ${
            operatingRevSum > 0
              ? roundNum((operatingProfit / operatingRevSum) * 100)
              : 0
          }%`
        : 'مُعدّة وفق التبويب التقليدي IAS 1',
    assets: assetItems,
    liabilities: liabilityItems,
    equityCapital: equityItems,
    drawingsAmount,
    totalAssets,
    totalLiabilities,
    totalEquity,
    isBalanceSheetBalanced,
    openingCapital,
    capitalAdditions,
    closingEquity: totalEquity,
    operatingCashFlow,
    investingCashFlow,
    financingCashFlow,
    netCashChange,
    endingCashAndBank,
  };

  return {
    ledgerCells,
    ledgerMerges,
    trialCells,
    trialMerges,
    incomeCells,
    incomeMerges,
    balanceCells,
    balanceMerges,
    equityCells,
    equityMerges,
    cashFlowCells,
    cashFlowMerges,
    summary: {
      postedEntriesCount,
      skippedUnbalancedCount,
      totalJournalDebit,
      totalJournalCredit,
      totalTrialDebitSum,
      totalTrialCreditSum,
      totalTrialDebitBalance,
      totalTrialCreditBalance,
      totalRevenues,
      totalExpenses,
      operatingProfit,
      netIncome,
      totalAssets,
      totalLiabilities,
      totalEquity,
      endingCashAndBank,
      isBalanceSheetBalanced,
      ledgerBuckets,
      fourStatements,
    },
  };
}

export function createDefaultWorkbookSheets(
  journalPreset: TemplatePresetId = 'comprehensive',
  incomeStandard: IncomeStatementStandard = 'IAS1'
): WorksheetData[] {
  const journal = createJournalSheet(journalPreset);
  const ledger = createLedgerSheet();
  const trialBalance = createTrialBalanceSheet();
  const incomeStatement = createIncomeStatementSheet();
  const balanceSheet = createBalanceSheet();
  const equityChanges = createEquityChangesSheet();
  const cashFlows = createCashFlowsSheet();

  const initialSheets = [journal];
  const journalEv = evaluateSheet(journal.id, initialSheets);
  const integrated = buildIntegratedStatements(
    journal,
    journalEv,
    incomeStandard
  );

  ledger.cells = integrated.ledgerCells;
  ledger.merges = integrated.ledgerMerges;

  trialBalance.cells = integrated.trialCells;
  trialBalance.merges = integrated.trialMerges;

  incomeStatement.cells = integrated.incomeCells;
  incomeStatement.merges = integrated.incomeMerges;

  balanceSheet.cells = integrated.balanceCells;
  balanceSheet.merges = integrated.balanceMerges;

  equityChanges.cells = integrated.equityCells;
  equityChanges.merges = integrated.equityMerges;

  cashFlows.cells = integrated.cashFlowCells;
  cashFlows.merges = integrated.cashFlowMerges;

  return [
    journal,
    ledger,
    trialBalance,
    incomeStatement,
    balanceSheet,
    equityChanges,
    cashFlows,
  ];
}
