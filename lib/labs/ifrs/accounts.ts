import type { Account } from './types';

/** دليل حسابات مبسّط بأسماء عربية ومقابلها الإنجليزي وفق مصطلحات IFRS. */
export const CHART_OF_ACCOUNTS: Account[] = [
  { code: '1010', ar: 'النقد وما في حكمه', en: 'Cash and cash equivalents', type: 'asset', normal: 'debit' },
  { code: '1100', ar: 'ذمم مدينة تجارية', en: 'Trade receivables', type: 'asset', normal: 'debit' },
  { code: '1105', ar: 'مخصص خسائر ائتمانية متوقعة', en: 'Loss allowance (ECL)', type: 'asset', normal: 'credit' },
  { code: '1200', ar: 'المخزون', en: 'Inventories', type: 'asset', normal: 'debit' },
  { code: '1300', ar: 'مصروفات مدفوعة مقدماً', en: 'Prepayments', type: 'asset', normal: 'debit' },
  { code: '1310', ar: 'مستلزمات (مواد استهلاكية)', en: 'Supplies on hand', type: 'asset', normal: 'debit' },
  { code: '1320', ar: 'إيرادات مستحقة', en: 'Accrued income', type: 'asset', normal: 'debit' },
  { code: '1500', ar: 'ممتلكات وآلات ومعدات', en: 'Property, plant and equipment', type: 'asset', normal: 'debit' },
  { code: '1590', ar: 'مجمع الإهلاك', en: 'Accumulated depreciation', type: 'asset', normal: 'credit' },
  { code: '1700', ar: 'أصل حق الاستخدام', en: 'Right-of-use asset', type: 'asset', normal: 'debit' },
  { code: '2010', ar: 'ذمم دائنة تجارية', en: 'Trade payables', type: 'liability', normal: 'credit' },
  { code: '2100', ar: 'مصروفات مستحقة', en: 'Accrued expenses', type: 'liability', normal: 'credit' },
  { code: '2110', ar: 'رواتب مستحقة', en: 'Salaries payable', type: 'liability', normal: 'credit' },
  { code: '2120', ar: 'فوائد مستحقة الدفع', en: 'Interest payable', type: 'liability', normal: 'credit' },
  { code: '2200', ar: 'التزام عقد (إيراد مقبوض مقدماً)', en: 'Contract liability', type: 'liability', normal: 'credit' },
  { code: '2300', ar: 'قرض بنكي', en: 'Bank loan', type: 'liability', normal: 'credit' },
  { code: '2400', ar: 'التزام إيجار', en: 'Lease liability', type: 'liability', normal: 'credit' },
  { code: '2500', ar: 'ضريبة دخل مستحقة', en: 'Income tax payable', type: 'liability', normal: 'credit' },
  { code: '3010', ar: 'رأس المال', en: 'Capital', type: 'equity', normal: 'credit' },
  { code: '3100', ar: 'أرباح مبقاة', en: 'Retained earnings', type: 'equity', normal: 'credit' },
  { code: '3200', ar: 'مسحوبات المالك', en: "Owner's drawings", type: 'equity', normal: 'debit' },
  { code: '4010', ar: 'إيرادات خدمات', en: 'Service revenue', type: 'revenue', normal: 'credit' },
  { code: '4020', ar: 'إيرادات مبيعات', en: 'Sales revenue', type: 'revenue', normal: 'credit' },
  { code: '4100', ar: 'إيرادات فوائد', en: 'Interest income', type: 'revenue', normal: 'credit' },
  { code: '4200', ar: 'ربح بيع أصل', en: 'Gain on disposal', type: 'revenue', normal: 'credit' },
  { code: '5010', ar: 'تكلفة المبيعات', en: 'Cost of sales', type: 'expense', normal: 'debit' },
  { code: '5100', ar: 'مصروف رواتب', en: 'Salaries expense', type: 'expense', normal: 'debit' },
  { code: '5110', ar: 'مصروف إيجار', en: 'Rent expense', type: 'expense', normal: 'debit' },
  { code: '5120', ar: 'مصروف تأمين', en: 'Insurance expense', type: 'expense', normal: 'debit' },
  { code: '5130', ar: 'مصروف مستلزمات', en: 'Supplies expense', type: 'expense', normal: 'debit' },
  { code: '5140', ar: 'مصروف إهلاك', en: 'Depreciation expense', type: 'expense', normal: 'debit' },
  { code: '5150', ar: 'مصروف فوائد (تكلفة تمويل)', en: 'Finance cost', type: 'expense', normal: 'debit' },
  { code: '5160', ar: 'خسائر ائتمانية متوقعة', en: 'Impairment loss (ECL)', type: 'expense', normal: 'debit' },
  { code: '5170', ar: 'مصروف كهرباء وماء', en: 'Utilities expense', type: 'expense', normal: 'debit' },
  { code: '5180', ar: 'خسارة بيع أصل', en: 'Loss on disposal', type: 'expense', normal: 'debit' },
];

const BY_CODE = new Map(CHART_OF_ACCOUNTS.map((a) => [a.code, a]));

export function getAccount(code: string): Account {
  const acc = BY_CODE.get(code);
  if (!acc) throw new Error(`Unknown account code: ${code}`);
  return acc;
}

export function accountLabel(code: string): string {
  const a = BY_CODE.get(code);
  return a ? `${a.code} · ${a.ar}` : code;
}

export const ACCOUNT_TYPE_LABEL: Record<Account['type'], string> = {
  asset: 'أصل',
  liability: 'التزام',
  equity: 'حقوق ملكية',
  revenue: 'دخل / إيراد',
  expense: 'مصروف',
};
