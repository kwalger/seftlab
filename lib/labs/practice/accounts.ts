import type { Account, AccType } from './types';

const A = (
  id: string,
  code: string,
  name: string,
  type: AccType,
  group: string,
  contra = false
): Account => {
  const natural: 'D' | 'C' = type === 'asset' || type === 'expense' ? 'D' : 'C';
  const normal = contra ? (natural === 'D' ? 'C' : 'D') : natural;
  return { id, code, name, type, normal, group };
};

const CA = 'الأصول المتداولة';
const FA = 'الأصول الثابتة';
const CL = 'الالتزامات';
const EQ = 'حقوق الملكية';
const RV = 'الإيرادات';
const EX = 'المصروفات';

/** دليل الحسابات (ترتيبه هو ترتيب ميزان المراجعة). */
export const ACCOUNTS: Account[] = [
  A('cash', '101', 'الصندوق (النقدية)', 'asset', CA),
  A('bank', '102', 'البنك', 'asset', CA),
  A('petty_cash', '103', 'صندوق المصاريف النثرية', 'asset', CA),
  A('ar', '110', 'المدينون (ذمم العملاء)', 'asset', CA),
  A('notes_rec', '111', 'أوراق القبض', 'asset', CA),
  A('allowance', '112', 'مخصص الديون المشكوك فيها', 'asset', CA, true),
  A('accrued_rev', '113', 'إيرادات مستحقة', 'asset', CA),
  A('inventory', '120', 'المخزون', 'asset', CA),
  A('supplies', '121', 'لوازم مكتبية', 'asset', CA),
  A('prepaid_ins', '122', 'تأمين مدفوع مقدماً', 'asset', CA),
  A('equipment', '150', 'المعدات', 'asset', FA),
  A('acc_dep', '151', 'مجمع إهلاك المعدات', 'asset', FA, true),
  A('ap', '201', 'الدائنون (الموردون)', 'liability', CL),
  A('notes_pay', '202', 'أوراق الدفع', 'liability', CL),
  A('salaries_pay', '203', 'رواتب مستحقة', 'liability', CL),
  A('unearned_rev', '204', 'إيرادات مقبوضة مقدماً', 'liability', CL),
  A('div_pay', '205', 'توزيعات أرباح مستحقة', 'liability', CL),
  A('bonds_pay', '250', 'سندات مستحقة الدفع', 'liability', CL),
  A('disc_bonds', '251', 'خصم إصدار السندات', 'liability', CL, true),
  A('prem_bonds', '252', 'علاوة إصدار السندات', 'liability', CL),
  A('capital', '301', 'رأس المال', 'equity', EQ),
  A('drawings', '302', 'المسحوبات الشخصية', 'equity', EQ, true),
  A('capital_a', '303', 'رأس مال الشريك (أ)', 'equity', EQ),
  A('capital_b', '304', 'رأس مال الشريك (ب)', 'equity', EQ),
  A('share_cap', '310', 'رأس مال الأسهم العادية', 'equity', EQ),
  A('share_prem', '311', 'علاوة إصدار الأسهم', 'equity', EQ),
  A('ret_earn', '312', 'الأرباح المحتجزة', 'equity', EQ),
  A('dividends', '313', 'توزيعات الأرباح المعلنة', 'equity', EQ, true),
  A('income_summary', '399', 'ملخص الدخل', 'equity', EQ),
  A('sales', '401', 'المبيعات', 'revenue', RV),
  A('sales_ret', '402', 'مردودات المبيعات', 'revenue', RV, true),
  A('sales_disc', '403', 'خصم مسموح به', 'revenue', RV, true),
  A('service_rev', '404', 'إيرادات الخدمات', 'revenue', RV),
  A('int_rev', '405', 'إيراد فوائد', 'revenue', RV),
  A('cogs', '501', 'تكلفة البضاعة المباعة', 'expense', EX),
  A('salaries_exp', '510', 'مصروف الرواتب', 'expense', EX),
  A('rent_exp', '511', 'مصروف الإيجار', 'expense', EX),
  A('utilities_exp', '512', 'مصروف المرافق', 'expense', EX),
  A('ins_exp', '513', 'مصروف التأمين', 'expense', EX),
  A('supplies_exp', '514', 'مصروف اللوازم', 'expense', EX),
  A('dep_exp', '515', 'مصروف الإهلاك', 'expense', EX),
  A('bad_debt_exp', '516', 'مصروف الديون المعدومة', 'expense', EX),
  A('bank_charges', '517', 'مصروف رسوم بنكية', 'expense', EX),
  A('postage_exp', '518', 'مصروف بريد', 'expense', EX),
  A('transport_exp', '519', 'مصروف مواصلات', 'expense', EX),
  A('cash_short', '520', 'عجز وزيادة النقدية', 'expense', EX),
  A('int_exp', '521', 'مصروف فوائد', 'expense', EX),
];

const BY_ID = new Map(ACCOUNTS.map((a) => [a.id, a] as const));
const ORDER = new Map(ACCOUNTS.map((a, i) => [a.id, i] as const));

export function getAccount(id: string): Account {
  const a = BY_ID.get(id);
  if (!a) throw new Error(`حساب غير معروف: ${id}`);
  return a;
}
export const hasAccount = (id: string) => BY_ID.has(id);
export const accountName = (id: string) => BY_ID.get(id)?.name ?? id;
export const accountOrder = (id: string) => ORDER.get(id) ?? 999;

export interface AccountGroup {
  group: string;
  accounts: Account[];
}
export function groupedAccounts(): AccountGroup[] {
  const out: AccountGroup[] = [];
  for (const a of ACCOUNTS) {
    let g = out.find((x) => x.group === a.group);
    if (!g) {
      g = { group: a.group, accounts: [] };
      out.push(g);
    }
    g.accounts.push(a);
  }
  return out;
}
