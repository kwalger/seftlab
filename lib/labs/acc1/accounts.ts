/**
 * Chart of accounts for the Accounting 1 course lab, using the names and the
 * rules from the instructor's handout «طبيعة الحسابات». Amounts are whole dinars.
 */

export type Group = 'asset' | 'liability' | 'equity' | 'revenue' | 'expense';
export type Side = 'debit' | 'credit';

export interface Acc1Account {
  id: string;
  nameAr: string;
  group: Group;
  /** current / non-current for assets and liabilities */
  sub?: 'current' | 'non_current';
  /** side the account increases on */
  normal: Side;
  meaningAr: string;
  incAr: string;
  decAr: string;
}

export const GROUP_LABEL: Record<Group, string> = {
  asset: 'الأصول',
  liability: 'الالتزامات',
  equity: 'حقوق الملكية',
  revenue: 'الإيرادات',
  expense: 'المصروفات',
};

export const GROUP_SINGULAR: Record<Group, string> = {
  asset: 'أصل',
  liability: 'التزام',
  equity: 'حقوق ملكية',
  revenue: 'إيراد',
  expense: 'مصروف',
};

export const GROUP_ORDER: Group[] = ['asset', 'liability', 'equity', 'revenue', 'expense'];

export const SIDE_LABEL: Record<Side, string> = { debit: 'مدين', credit: 'دائن' };

/** Nature of each group, as in the handout's table «طبيعة المجموعات الخمس». */
export const GROUP_NATURE: Record<Group, Side> = {
  asset: 'debit',
  liability: 'credit',
  equity: 'credit',
  revenue: 'credit',
  expense: 'debit',
};

const a = (
  id: string,
  nameAr: string,
  group: Group,
  meaningAr: string,
  incAr: string,
  decAr: string,
  extra: Partial<Acc1Account> = {}
): Acc1Account => ({ id, nameAr, group, normal: GROUP_NATURE[group], meaningAr, incAr, decAr, ...extra });

export const ACC1_ACCOUNTS: Acc1Account[] = [
  // ---- current assets
  a('cash', 'النقدية في الصندوق', 'asset', 'المبالغ النقدية الموجودة لدى المنشأة.', 'تقبض المنشأة نقداً.', 'تدفع المنشأة نقداً.', { sub: 'current' }),
  a('bank', 'النقدية في البنك', 'asset', 'أموال المنشأة المودعة في حساباتها المصرفية.', 'تودع المنشأة أو تستلم تحويلاً أو شيكاً.', 'تدفع بشيك أو تحويل.', { sub: 'current' }),
  a('receivables', 'الذمم المدينة', 'asset', 'مبالغ مستحقة للمنشأة على عملائها.', 'تقدم خدمة أو تبيع على الحساب.', 'يسدد العميل ما عليه.', { sub: 'current' }),
  a('notes_receivable', 'أوراق القبض', 'asset', 'حقوق للمنشأة مثبتة بكمبيالات.', 'تستلم ورقة قبض من عميل.', 'تُحصَّل قيمة الكمبيالة.', { sub: 'current' }),
  a('inventory', 'المخزون السلعي', 'asset', 'بضاعة تحتفظ بها المنشأة بغرض البيع.', 'تشتري بضاعة.', 'تبيع بضاعة.', { sub: 'current' }),
  a('stationery', 'القرطاسية', 'asset', 'أوراق وأقلام ومواد لم تُستهلك بعد.', 'تشتري قرطاسية وتثبتها أصلاً.', 'تستخدم المستلزمات خلال الفترة.', { sub: 'current' }),
  a('prepaid', 'مصروف مدفوع مقدماً', 'asset', 'مصروف دفعته المنشأة عن أشهر مستقبلية.', 'تدفع المصروف عن فترة مقبلة.', 'يمر الزمن وتُستهلك المنفعة.', { sub: 'current' }),
  a('accrued_revenue', 'إيرادات مستحقة القبض', 'asset', 'إيرادات تحققت ولم تُحصَّل بعد.', 'يتحقق إيراد دون قبض.', 'يُقبض المبلغ المستحق.', { sub: 'current' }),
  // ---- non-current assets
  a('land', 'الأراضي', 'asset', 'الأراضي المملوكة للمنشأة.', 'عند الشراء.', 'عند البيع.', { sub: 'non_current' }),
  a('buildings', 'المباني', 'asset', 'المباني المستخدمة في العمل.', 'عند الشراء.', 'عند البيع.', { sub: 'non_current' }),
  a('equipment', 'الأجهزة والمعدات', 'asset', 'أجهزة وآلات تستخدم لعدة سنوات.', 'عند الشراء.', 'عند الاستبعاد أو البيع.', { sub: 'non_current' }),
  a('computers', 'أجهزة الحاسوب', 'asset', 'أجهزة تستخدم في العمل لعدة سنوات.', 'عند الشراء.', 'عند الاستبعاد أو البيع.', { sub: 'non_current' }),
  a('furniture', 'الأثاث', 'asset', 'المكاتب والكراسي.', 'عند الشراء.', 'عند البيع.', { sub: 'non_current' }),
  a('vehicles', 'السيارات', 'asset', 'المركبات المستخدمة في النشاط.', 'عند امتلاكها أو شرائها.', 'عند بيعها أو شطبها.', { sub: 'non_current' }),
  // ---- liabilities
  a('payables', 'الذمم الدائنة', 'liability', 'مبالغ على المنشأة مقابل شراء على الحساب.', 'تشتري على الحساب.', 'تسدد المبلغ المستحق على المنشأة.', { sub: 'current' }),
  a('notes_payable', 'أوراق الدفع', 'liability', 'مبالغ واجبة السداد بموجب كمبيالة.', 'تصدر ورقة دفع (كمبيالة).', 'تسدد الكمبيالة.', { sub: 'current' }),
  a('accrued_expense', 'مصروفات مستحقة الدفع', 'liability', 'مصاريف تخص الفترة الحالية ولم تُدفع.', 'يستحق مصروف يخص الفترة ولم يُدفع بعد.', 'يُسدَّد المصروف المستحق.', { sub: 'current' }),
  a('unearned_revenue', 'إيرادات مقبوضة مقدماً', 'liability', 'نقد مستلم مقابل خدمة لم تقدم بعد.', 'تقبض ثمن خدمة مستقبلية.', 'تقدم الخدمة فينخفض الالتزام.', { sub: 'current' }),
  a('long_loan', 'قروض طويلة الأجل', 'liability', 'قرض لأكثر من فترة مالية.', 'تحصل المنشأة على التمويل.', 'تسدد أصل القرض.', { sub: 'non_current' }),
  // ---- equity
  a('capital', 'رأس المال', 'equity', 'ما يقدمه المالك للمنشأة نقداً أو عينياً.', 'يستثمر المالك في المنشأة.', 'يُرد رأس المال وفق الأصول.'),
  {
    ...a('drawings', 'المسحوبات الشخصية', 'equity', 'مبالغ أو أصول يأخذها المالك لاستعماله الشخصي.', 'يسحب المالك لاستخدامه الشخصي.', 'نادراً: عند تصحيح سحب سابق.'),
    // a contra-equity account: it reduces equity, so it increases on the debit side
    normal: 'debit',
  },
  // ---- revenues
  a('service_revenue', 'إيراد الخدمات', 'revenue', 'إيراد تقديم المنشأة خدمة للعميل.', 'تقدم المنشأة خدمة للعميل.', 'عند تصحيح أو إلغاء إيراد سبق تسجيله.'),
  a('sales_revenue', 'إيرادات المبيعات', 'revenue', 'إيراد بيع البضاعة للعميل.', 'تبيع المنشأة بضاعة.', 'عند تصحيح أو إلغاء إيراد سبق تسجيله.'),
  a('rent_revenue', 'إيرادات الإيجار', 'revenue', 'أجرة تستحقها المنشأة عن عقار أو أصل تؤجره.', 'تستحق المنشأة أجرة.', 'عند تصحيح أو إلغاء إيراد سبق تسجيله.'),
  a('commission_revenue', 'إيرادات العمولات', 'revenue', 'عمولات تكسبها المنشأة.', 'تستحق المنشأة عمولة.', 'عند تصحيح أو إلغاء إيراد سبق تسجيله.'),
  // ---- expenses
  a('salaries_expense', 'مصروف الرواتب', 'expense', 'تكلفة خدمات الموظفين خلال الفترة.', 'تدفع أو تستحق رواتب.', 'عند تصحيحه أو إقفاله.'),
  a('rent_expense', 'مصروف الإيجار', 'expense', 'تكلفة استخدام المكان خلال الفترة.', 'تدفع أو تستحق أجرة المكان.', 'عند تصحيحه أو إقفاله.'),
  a('electricity_expense', 'مصروف الكهرباء', 'expense', 'تكلفة الكهرباء المستخدمة.', 'تدفع أو تستحق فاتورة الكهرباء.', 'عند تصحيحه أو إقفاله.'),
  a('water_expense', 'مصروف المياه', 'expense', 'تكلفة المياه المستخدمة.', 'تدفع أو تستحق فاتورة المياه.', 'عند تصحيحه أو إقفاله.'),
  a('utilities_expense', 'مصروف المياه والكهرباء', 'expense', 'تكلفة المياه والكهرباء معاً.', 'تدفع أو تستحق الفاتورة.', 'عند تصحيحه أو إقفاله.'),
  a('advertising_expense', 'مصروف الدعاية والإعلان', 'expense', 'تكلفة الإعلان والترويج.', 'تدفع أو تستحق تكلفة إعلان.', 'عند تصحيحه أو إقفاله.'),
  a('interest_expense', 'مصروف الفوائد', 'expense', 'تكلفة الاقتراض.', 'تستحق أو تدفع فائدة.', 'عند تصحيحه أو إقفاله.'),
];

const BY_ID = new Map(ACC1_ACCOUNTS.map((x) => [x.id, x]));

export function acc(id: string): Acc1Account {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unknown account ${id}`);
  return found;
}

export const accName = (id: string) => BY_ID.get(id)?.nameAr ?? id;

/** One-line reason from the handout, e.g. «الذمم الدائنة» التزام، طبيعته دائنة: يزيد في الدائن وينقص في المدين. */
export function natureSentence(id: string): string {
  const x = acc(id);
  if (x.id === 'drawings') {
    return '«المسحوبات الشخصية» حساب يخفض حقوق الملكية، لذلك طبيعته مدينة: يزيد في المدين.';
  }
  const inc = SIDE_LABEL[x.normal];
  const dec = SIDE_LABEL[x.normal === 'debit' ? 'credit' : 'debit'];
  return `«${x.nameAr}» من ${GROUP_LABEL[x.group]}، طبيعته ${x.normal === 'debit' ? 'مدينة' : 'دائنة'}: يزيد في ال${inc} وينقص في ال${dec}.`;
}

/** Whole-dinar amounts: "1,500", "١٥٠٠", "-540", "540-", "(540)". Returns null when not a number. */
export function parseAmount(input: string): number | null {
  let s = input
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[,،\s]/g, '')
    .replace(/[−–]/g, '-');
  if (!s) return null;
  let neg = false;
  if (/^\(.*\)$/.test(s)) {
    neg = true;
    s = s.slice(1, -1);
  }
  if (s.startsWith('-')) {
    neg = !neg;
    s = s.slice(1);
  } else if (s.endsWith('-')) {
    neg = !neg;
    s = s.slice(0, -1);
  }
  if (s.startsWith('+')) s = s.slice(1);
  else if (s.endsWith('+')) s = s.slice(0, -1);
  if (!/^\d+$/.test(s)) return null;
  const v = Number(s);
  return neg ? -v : v;
}

export function fmt(n: number): string {
  return Math.abs(n).toLocaleString('en-US');
}

/** Signed form used in the equation tables: 600+ / 200- */
export function fmtSigned(n: number): string {
  if (n === 0) return '0';
  return `${fmt(n)}${n > 0 ? '+' : '-'}`;
}
