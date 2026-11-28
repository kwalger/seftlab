/**
 * Chart of accounts for the accounting-cycle simulation.
 * Classification follows IAS 1 / IFRS 18 statement presentation:
 * current vs non-current assets and liabilities, equity, income and expenses.
 * All amounts in the simulation are integer fils (1 JOD = 1000 fils).
 */

export type SimAccountType = 'asset' | 'liability' | 'equity' | 'income' | 'expense';

export type SimSection =
  | 'current_asset'
  | 'non_current_asset'
  | 'current_liability'
  | 'non_current_liability'
  | 'equity'
  | 'drawings'
  | 'income'
  | 'expense';

export interface SimAccount {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  type: SimAccountType;
  section: SimSection;
  normal: 'debit' | 'credit';
  /** Contra accounts reduce the group they sit in (e.g. accumulated depreciation). */
  contra?: boolean;
  hintAr: string;
}

export const SIM_ACCOUNTS: SimAccount[] = [
  // ---------- Assets ----------
  { id: 'cash_bank', code: '1110', nameAr: 'النقدية في البنك', nameEn: 'Cash at bank', type: 'asset', section: 'current_asset', normal: 'debit', hintAr: 'أصل متداول: يزيد بالمدين عند استلام النقد وينقص بالدائن عند الدفع.' },
  { id: 'receivables', code: '1210', nameAr: 'الذمم المدينة (العملاء)', nameEn: 'Trade receivables', type: 'asset', section: 'current_asset', normal: 'debit', hintAr: 'مبالغ مستحقة على العملاء مقابل خدمات قُدّمت بالأجل.' },
  { id: 'supplies', code: '1310', nameAr: 'اللوازم المكتبية', nameEn: 'Office supplies', type: 'asset', section: 'current_asset', normal: 'debit', hintAr: 'أصل متداول حتى تُستهلك، ثم تتحول إلى مصروف.' },
  { id: 'prepaid_rent', code: '1410', nameAr: 'إيجار مدفوع مقدماً', nameEn: 'Prepaid rent', type: 'asset', section: 'current_asset', normal: 'debit', hintAr: 'منفعة مستقبلية دُفع ثمنها مسبقاً، تُستنفد مع مرور الوقت.' },
  { id: 'equipment', code: '1610', nameAr: 'المعدات', nameEn: 'Equipment', type: 'asset', section: 'non_current_asset', normal: 'debit', hintAr: 'أصل غير متداول يُقاس بالتكلفة وفق IAS 16.' },
  { id: 'acc_depreciation', code: '1615', nameAr: 'مجمع إهلاك المعدات', nameEn: 'Accumulated depreciation – equipment', type: 'asset', section: 'non_current_asset', normal: 'credit', contra: true, hintAr: 'حساب مقابل للأصل، رصيده دائن، يُطرح من تكلفة المعدات.' },

  // ---------- Liabilities ----------
  { id: 'payables', code: '2110', nameAr: 'الذمم الدائنة (الموردون)', nameEn: 'Trade payables', type: 'liability', section: 'current_liability', normal: 'credit', hintAr: 'مبالغ مستحقة للموردين عن مشتريات بالأجل.' },
  { id: 'unearned_revenue', code: '2210', nameAr: 'إيرادات مقبوضة مقدماً', nameEn: 'Contract liability (unearned revenue)', type: 'liability', section: 'current_liability', normal: 'credit', hintAr: 'التزام بتقديم خدمة قبضنا ثمنها ولم نقدّمها بعد (IFRS 15).' },
  { id: 'salaries_payable', code: '2310', nameAr: 'رواتب مستحقة', nameEn: 'Salaries payable', type: 'liability', section: 'current_liability', normal: 'credit', hintAr: 'رواتب استحقت للموظفين ولم تُدفع بعد.' },
  { id: 'bank_loan', code: '2510', nameAr: 'قرض بنكي طويل الأجل', nameEn: 'Long-term bank loan', type: 'liability', section: 'non_current_liability', normal: 'credit', hintAr: 'التزام يُسدد بعد أكثر من 12 شهراً.' },

  // ---------- Equity ----------
  { id: 'capital', code: '3110', nameAr: 'رأس المال', nameEn: "Owner's capital", type: 'equity', section: 'equity', normal: 'credit', hintAr: 'ما استثمره المالك في المنشأة.' },
  { id: 'drawings', code: '3210', nameAr: 'المسحوبات الشخصية', nameEn: "Owner's drawings", type: 'equity', section: 'drawings', normal: 'debit', contra: true, hintAr: 'ما يسحبه المالك لنفسه، يقلل حقوق الملكية وليس مصروفاً.' },

  // ---------- Income ----------
  { id: 'service_revenue', code: '4110', nameAr: 'إيرادات الخدمات', nameEn: 'Service revenue', type: 'income', section: 'income', normal: 'credit', hintAr: 'تُعترف بها عند الوفاء بالتزام الأداء (IFRS 15).' },

  // ---------- Expenses ----------
  { id: 'salaries_expense', code: '5110', nameAr: 'مصروف الرواتب', nameEn: 'Salaries expense', type: 'expense', section: 'expense', normal: 'debit', hintAr: 'تكلفة خدمات الموظفين عن الفترة.' },
  { id: 'rent_expense', code: '5120', nameAr: 'مصروف الإيجار', nameEn: 'Rent expense', type: 'expense', section: 'expense', normal: 'debit', hintAr: 'الجزء المستنفد من الإيجار خلال الفترة.' },
  { id: 'utilities_expense', code: '5130', nameAr: 'مصروف الكهرباء والمياه', nameEn: 'Utilities expense', type: 'expense', section: 'expense', normal: 'debit', hintAr: 'خدمات استُهلكت خلال الفترة.' },
  { id: 'supplies_expense', code: '5140', nameAr: 'مصروف اللوازم', nameEn: 'Supplies expense', type: 'expense', section: 'expense', normal: 'debit', hintAr: 'اللوازم التي استُهلكت فعلاً خلال الفترة.' },
  { id: 'depreciation_expense', code: '5150', nameAr: 'مصروف الإهلاك', nameEn: 'Depreciation expense', type: 'expense', section: 'expense', normal: 'debit', hintAr: 'توزيع تكلفة الأصل على عمره الإنتاجي (IAS 16).' },
  { id: 'advertising_expense', code: '5160', nameAr: 'مصروف الإعلان', nameEn: 'Advertising expense', type: 'expense', section: 'expense', normal: 'debit', hintAr: 'تكاليف ترويج تخص الفترة.' },
];

const BY_ID = new Map(SIM_ACCOUNTS.map((a) => [a.id, a]));

export function getSimAccount(id: string): SimAccount | undefined {
  return BY_ID.get(id);
}

export const SIM_TYPE_LABEL_AR: Record<SimAccountType, string> = {
  asset: 'الأصول',
  liability: 'الالتزامات',
  equity: 'حقوق الملكية',
  income: 'الإيرادات',
  expense: 'المصروفات',
};

export const SIM_TYPE_ORDER: SimAccountType[] = ['asset', 'liability', 'equity', 'income', 'expense'];

/** Parse a JOD amount typed by the student ("1,500", "1500.250", "١٥٠٠") into integer fils. */
export function parseAmountToFils(input: string): number | null {
  const western = input
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[٫]/g, '.')
    .replace(/[,،\s]/g, '');
  if (!western) return null;
  if (!/^\d+(\.\d{1,3})?$/.test(western)) return null;
  const value = Math.round(Number(western) * 1000);
  return Number.isFinite(value) ? value : null;
}

export function formatJod(fils: number, opts: { withUnit?: boolean } = {}): string {
  const negative = fils < 0;
  const abs = Math.abs(fils);
  const whole = Math.floor(abs / 1000);
  const rest = abs % 1000;
  const body = whole.toLocaleString('en-US') + (rest ? `.${String(rest).padStart(3, '0')}` : '');
  const text = negative ? `(${body})` : body;
  return opts.withUnit ? `${text} د.أ` : text;
}
