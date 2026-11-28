import { evaluateSheet, roundNum } from './formula-engine';
import {
  auditJournalSheetBalance,
  buildIntegratedStatements,
  classifyAccount,
  createDefaultWorkbookSheets,
  extractStructuredJournalEntries,
  writeStructuredEntriesToJournalSheet,
} from './templates';
import type {
  StructuredJournalEntry,
  TemplatePresetId,
  WorksheetData,
} from './types';

export interface EntryLineExplanation {
  lineId: string;
  accountName: string;
  accountCode: string;
  categoryLabelAr: string;
  sideLabelAr: 'مدين' | 'دائن';
  amount: number;
  whyAr: string;
}

export interface JournalEntryExplanation {
  entryRef: string;
  date: string;
  summaryAr: string;
  lines: EntryLineExplanation[];
  accountingEquationImpactAr: string;
}

export function explainJournalEntry(
  entry: StructuredJournalEntry
): JournalEntryExplanation {
  const lines: EntryLineExplanation[] = entry.lines.map((line) => {
    const clean = line.accountName.trim() || 'حساب غير محدد';
    const meta = classifyAccount(clean);
    const isDebit = line.side === 'debit';
    const matchesNormal =
      (isDebit && meta.normalBalance === 'debit') ||
      (!isDebit && meta.normalBalance === 'credit');

    let whyAr = '';
    if (meta.category === 'assets') {
      whyAr = isDebit
        ? `حساب «${clean}» من الأصول (طبيعته مدين)، وقد زاد بمبلغ ${line.amount} د.أ نتيجة استلام أو اقتناء الأصل، وزيادة الأصل تُسجل في الطرف المدين.`
        : `حساب «${clean}» من الأصول (طبيعته مدين)، وقد نقص بمبلغ ${line.amount} د.أ نتيجة الصرف أو التخفيض، ونقص الأصل يُسجل في الطرف الدائن.`;
    } else if (meta.category === 'liabilities') {
      whyAr = !isDebit
        ? `حساب «${clean}» من الالتزامات (طبيعته دائن)، وقد نشأ أو زاد التزام على المنشأة بمبلغ ${line.amount} د.أ، وزيادة الالتزام تُسجل دائنة.`
        : `حساب «${clean}» من الالتزامات (طبيعته دائن)، وقد انخفض بسداد الدين بمبلغ ${line.amount} د.أ، ونقص الالتزام يُسجل مديناً.`;
    } else if (meta.category === 'equity') {
      if (meta.isDrawings) {
        whyAr = isDebit
          ? `«المسحوبات الشخصية» حساب مُخفض لحقوق الملكية (طبيعته مدين)، لذا يُسجل عند سحب المالك في الطرف المدين بمبلغ ${line.amount} د.أ.`
          : `تخفيض رصيد المسحوبات الشخصية في الطرف الدائن بمبلغ ${line.amount} د.أ (عند الإقفال في رأس المال).`;
      } else {
        whyAr = !isDebit
          ? `«${clean}» من حقوق الملكية (طبيعته دائن)، وزاد استثمار المالك بمبلغ ${line.amount} د.أ، لذا سُجل دائناً.`
          : `انخفاض أو سحب من حقوق الملكية «${clean}» بمبلغ ${line.amount} د.أ يُسجل مديناً.`;
      }
    } else if (meta.category === 'revenues') {
      whyAr = !isDebit
        ? `«${clean}» من الإيرادات (طبيعته دائن لأن الإيراد يرفع حقوق الملكية)، وتحقق إيراد بمبلغ ${line.amount} د.أ فسُجل دائناً.`
        : `تخفيض أو إقفال حساب الإيراد «${clean}» بمبلغ ${line.amount} د.أ يُسجل في الطرف المدين.`;
    } else {
      whyAr = isDebit
        ? `«${clean}» من المصروفات أو المشتريات (طبيعته مدين لأنه يخفض حقوق الملكية)، وتحمّلت المنشأة مبلغ ${line.amount} د.أ فسُجل مديناً.`
        : `رد أو تخفيض أو إقفال حساب المصروف/المشتريات «${clean}» بمبلغ ${line.amount} د.أ يُسجل دائناً.`;
    }

    if (!matchesNormal && line.amount === 0) {
      whyAr = `أدخل مبلغاً في حساب «${clean}» (${meta.categoryLabelAr}) لإكمال التوضيح.`;
    }

    return {
      lineId: line.id,
      accountName: clean,
      accountCode: meta.code,
      categoryLabelAr: meta.categoryLabelAr,
      sideLabelAr: isDebit ? 'مدين' : 'دائن',
      amount: line.amount,
      whyAr,
    };
  });

  const summaryAr = entry.isBalanced
    ? `القيد رقم (${entry.entryRef}) متزن بالكامل: مجموع الطرف المدين (${entry.totalDebit} د.أ) يساوي مجموع الطرف الدائن (${entry.totalCredit} د.أ).`
    : `القيد رقم (${entry.entryRef}) يحتاج مراجعة: المدين (${entry.totalDebit} د.أ) مقابل الدائن (${entry.totalCredit} د.أ).`;

  const accountingEquationImpactAr =
    'تبقى معادلة الميزانية (الأصول = الالتزامات + حقوق الملكية) متوازنة بعد كل سطر متزن في القيد المزدوج.';

  return {
    entryRef: entry.entryRef,
    date: entry.date,
    summaryAr,
    lines,
    accountingEquationImpactAr,
  };
}

export function autoBalanceStructuredEntry(
  entry: StructuredJournalEntry
): StructuredJournalEntry {
  const diff = roundNum(entry.totalDebit - entry.totalCredit);
  if (Math.abs(diff) < 0.01) return entry;

  const targetSide: 'debit' | 'credit' = diff > 0 ? 'credit' : 'debit';
  const absDiff = roundNum(Math.abs(diff));

  // إن وُجد سطر فارغ المبلغ في الطرف الناقص، نكمله أولاً
  const nextLines = entry.lines.map((l) => ({ ...l }));
  const emptyTarget = nextLines.find(
    (l) => l.side === targetSide && l.amount === 0
  );

  if (emptyTarget) {
    emptyTarget.amount = absDiff;
  } else {
    nextLines.push({
      id: `autofix-${Date.now()}`,
      accountName: targetSide === 'credit' ? 'الصندوق' : 'المشتريات',
      side: targetSide,
      amount: absDiff,
      description: 'تسوية توازن تلقائية — راجع اسم الحساب',
    });
  }

  const nextDebit = roundNum(
    nextLines
      .filter((l) => l.side === 'debit')
      .reduce((s, l) => s + l.amount, 0)
  );
  const nextCredit = roundNum(
    nextLines
      .filter((l) => l.side === 'credit')
      .reduce((s, l) => s + l.amount, 0)
  );

  return {
    ...entry,
    lines: nextLines,
    totalDebit: nextDebit,
    totalCredit: nextCredit,
    difference: roundNum(Math.abs(nextDebit - nextCredit)),
    isBalanced: nextDebit > 0 && roundNum(nextDebit - nextCredit) === 0,
    issuesAr: [],
  };
}

export interface InvariantTestCaseResult {
  id: string;
  nameAr: string;
  passed: boolean;
  detailsAr: string;
}

export interface InvariantTestSuiteReport {
  ranAt: string;
  totalPassed: number;
  totalTests: number;
  allPassed: boolean;
  cases: InvariantTestCaseResult[];
}

export function runDoubleEntryInvariantTests(): InvariantTestSuiteReport {
  const presetsToTest: Array<{ id: TemplatePresetId; label: string }> = [
    { id: 'comprehensive', label: 'القالب الأكاديمي الشامل (8 قيود)' },
    { id: 'capital', label: 'تكوين رأس المال (بسيط ومركب)' },
    { id: 'trade', label: 'عمليات البضاعة والأوراق التجارية' },
    { id: 'services_2026', label: 'شركة الخدمات الرقمية 2026' },
  ];

  const cases: InvariantTestCaseResult[] = [];

  for (const preset of presetsToTest) {
    const sheets = createDefaultWorkbookSheets(preset.id, 'IAS1');
    const journal = sheets[0];
    const journalEv = evaluateSheet(journal.id, sheets);
    const audit = auditJournalSheetBalance(journal, journalEv);
    const integrated = buildIntegratedStatements(journal, journalEv, 'IAS1');
    const ifrs18Integrated = buildIntegratedStatements(journal, journalEv, 'IFRS18');

    const s = integrated.summary;
    const debitEqualsCredit =
      Math.abs(s.totalJournalDebit - s.totalJournalCredit) < 0.01 &&
      Math.abs(s.totalTrialDebitSum - s.totalTrialCreditSum) < 0.01 &&
      Math.abs(s.totalTrialDebitBalance - s.totalTrialCreditBalance) < 0.01;

    const eqBalanced = s.isBalanceSheetBalanced;
    const cashReconciled =
      Math.abs(s.endingCashAndBank - s.fourStatements.netCashChange) < 0.01;
    const ias1EqualsIfrs18 =
      Math.abs(s.netIncome - ifrs18Integrated.summary.netIncome) < 0.01;

    const passed =
      audit.isAllBalanced &&
      debitEqualsCredit &&
      eqBalanced &&
      cashReconciled &&
      ias1EqualsIfrs18;

    cases.push({
      id: `invariant-${preset.id}`,
      nameAr: `${preset.label}: مجموع المدين = الدائن والميزانية والتدفقات متطابقة`,
      passed,
      detailsAr: `المدين (${s.totalJournalDebit}) = الدائن (${s.totalJournalCredit}) | الأصول (${s.totalAssets}) = الخصوم والملكية (${roundNum(
        s.totalLiabilities + s.totalEquity
      )}) | صافي الدخل (IAS 1 و IFRS 18): ${s.netIncome}`,
    });
  }

  // اختبار 5: إضافة بطاقة قيد وتعديلها والتحقق من الحفاظ على التوازن بعد كل عملية
  const baseSheets = createDefaultWorkbookSheets('comprehensive', 'IAS1');
  const baseJournal = baseSheets[0];
  const baseEv = evaluateSheet(baseJournal.id, baseSheets);
  const entries = extractStructuredJournalEntries(baseJournal, baseEv);

  const addedEntry: StructuredJournalEntry = {
    entryRef: String(entries.length + 1),
    date: '2026-11-28',
    description: 'اختبار إضافة قيد مصروف إعلان نقداً',
    rows: [],
    lines: [
      { id: 't1', accountName: 'مصروف الإعلان', side: 'debit', amount: 800, description: 'حملة إعلانية' },
      { id: 't2', accountName: 'الصندوق', side: 'credit', amount: 800, description: 'سداد نقدي' },
    ],
    totalDebit: 800,
    totalCredit: 800,
    difference: 0,
    isBalanced: true,
    issuesAr: [],
  };

  const updatedJournal: WorksheetData = writeStructuredEntriesToJournalSheet(
    baseJournal,
    [...entries, addedEntry]
  );
  const updatedEv = evaluateSheet(updatedJournal.id, [updatedJournal]);
  const updatedIntegrated = buildIntegratedStatements(
    updatedJournal,
    updatedEv,
    'IFRS18'
  );
  const addedPassed =
    Math.abs(
      updatedIntegrated.summary.totalJournalDebit -
        updatedIntegrated.summary.totalJournalCredit
    ) < 0.01 &&
    updatedIntegrated.summary.isBalanceSheetBalanced &&
    Math.abs(
      updatedIntegrated.summary.endingCashAndBank -
        updatedIntegrated.summary.fourStatements.netCashChange
    ) < 0.01;

  cases.push({
    id: 'invariant-mutation-add',
    nameAr: 'التحقق التلقائي بعد إضافة قيد جديد عبر بطاقات الجوال (IFRS 18)',
    passed: addedPassed,
    detailsAr: `مجموع المدين بعد الإضافة (${updatedIntegrated.summary.totalJournalDebit}) = الدائن (${updatedIntegrated.summary.totalJournalCredit}) | الرصيد النقدي والتدفقات: ${updatedIntegrated.summary.endingCashAndBank}`,
  });

  const totalPassed = cases.filter((c) => c.passed).length;

  return {
    ranAt: new Date().toISOString(),
    totalPassed,
    totalTests: cases.length,
    allPassed: totalPassed === cases.length,
    cases,
  };
}
