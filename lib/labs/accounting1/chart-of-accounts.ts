import type { AccountCategory, AccountDefinition } from './types';

export const ACCOUNT_CATEGORY_META: Record<
  AccountCategory,
  { labelAr: string; badgeClass: string; order: number }
> = {
  assets: {
    labelAr: 'الأصول',
    badgeClass:
      'bg-blue-500/10 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-800',
    order: 1,
  },
  liabilities: {
    labelAr: 'الالتزامات',
    badgeClass:
      'bg-amber-500/10 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-800',
    order: 2,
  },
  equity: {
    labelAr: 'حقوق الملكية',
    badgeClass:
      'bg-purple-500/10 text-purple-700 border-purple-200 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-800',
    order: 3,
  },
  revenues: {
    labelAr: 'الإيرادات',
    badgeClass:
      'bg-emerald-500/10 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-800',
    order: 4,
  },
  expenses: {
    labelAr: 'المصروفات',
    badgeClass:
      'bg-rose-500/10 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-800',
    order: 5,
  },
};

export const ACCOUNTING1_CHART_OF_ACCOUNTS: AccountDefinition[] = [
  // الأصول (101 - 107)
  {
    id: 'cash',
    code: '101',
    nameAr: 'الصندوق',
    category: 'assets',
    categoryLabelAr: 'الأصول',
    normalBalance: 'debit',
    description: 'النقدية الموجودة في خزينة المنشأة، طبيعته مدين.',
  },
  {
    id: 'bank',
    code: '102',
    nameAr: 'البنك',
    category: 'assets',
    categoryLabelAr: 'الأصول',
    normalBalance: 'debit',
    description: 'الأرصدة النقدية المودعة في الحساب الجاري بالبنك، طبيعته مدين.',
  },
  {
    id: 'accounts_receivable',
    code: '103',
    nameAr: 'المدينون',
    category: 'assets',
    categoryLabelAr: 'الأصول',
    normalBalance: 'debit',
    description: 'المبالغ المستحقة للمنشأة على العملاء عن عمليات البيع الآجل.',
  },
  {
    id: 'notes_receivable',
    code: '104',
    nameAr: 'أوراق القبض',
    category: 'assets',
    categoryLabelAr: 'الأصول',
    normalBalance: 'debit',
    description: 'كمبيالات وسندات إذنية لصالح المنشأة مستحقة التحصيل.',
  },
  {
    id: 'furniture',
    code: '105',
    nameAr: 'الأثاث',
    category: 'assets',
    categoryLabelAr: 'الأصول',
    normalBalance: 'debit',
    description: 'أصل ثابت يشمل المكاتب والتجهيزات المكتبية للمنشأة.',
  },
  {
    id: 'vehicles',
    code: '106',
    nameAr: 'السيارات',
    category: 'assets',
    categoryLabelAr: 'الأصول',
    normalBalance: 'debit',
    description: 'أصل ثابت مخصص لنقل البضائع أو الموظفين.',
  },
  {
    id: 'inventory',
    code: '107',
    nameAr: 'البضاعة / المخزون',
    category: 'assets',
    categoryLabelAr: 'الأصول',
    normalBalance: 'debit',
    description: 'البضاعة المتاحة لدى المنشأة بغرض إعادة البيع أو التأسيس.',
  },

  // الالتزامات (201 - 203)
  {
    id: 'accounts_payable',
    code: '201',
    nameAr: 'الدائنون',
    category: 'liabilities',
    categoryLabelAr: 'الالتزامات',
    normalBalance: 'credit',
    description: 'المبالغ المستحقة على المنشأة للموردين نتيجة الشراء على الحساب.',
  },
  {
    id: 'notes_payable',
    code: '202',
    nameAr: 'أوراق الدفع',
    category: 'liabilities',
    categoryLabelAr: 'الالتزامات',
    normalBalance: 'credit',
    description: 'كمبيالات وسندات إذنية تعهدت المنشأة بسدادها للغير.',
  },
  {
    id: 'loans',
    code: '203',
    nameAr: 'القروض',
    category: 'liabilities',
    categoryLabelAr: 'الالتزامات',
    normalBalance: 'credit',
    description: 'التزامات تمويلية مستحقة على المنشأة لصالح البنوك أو المقرضين.',
  },

  // حقوق الملكية (301 - 302)
  {
    id: 'capital',
    code: '301',
    nameAr: 'رأس المال',
    category: 'equity',
    categoryLabelAr: 'حقوق الملكية',
    normalBalance: 'credit',
    description: 'ما يقدمه المالك لتأسيس المنشأة أو زيادة استثماراتها، طبيعته دائن.',
  },
  {
    id: 'drawings',
    code: '302',
    nameAr: 'المسحوبات الشخصية',
    category: 'equity',
    categoryLabelAr: 'حقوق الملكية',
    normalBalance: 'debit',
    description: 'ما يسحبه المالك لاستخدامه الشخصي (تخفّض حقوق الملكية، طبيعتها مدين).',
  },

  // الإيرادات (401 - 403)
  {
    id: 'sales',
    code: '401',
    nameAr: 'المبيعات',
    category: 'revenues',
    categoryLabelAr: 'الإيرادات',
    normalBalance: 'credit',
    description: 'قيمة البضاعة المباعة للعملاء نقداً أو بالأجل، طبيعتها دائن.',
  },
  {
    id: 'service_revenue',
    code: '402',
    nameAr: 'إيراد خدمات',
    category: 'revenues',
    categoryLabelAr: 'الإيرادات',
    normalBalance: 'credit',
    description: 'الإيرادات المكتسبة من تقديم خدمات للعملاء.',
  },
  {
    id: 'rent_revenue',
    code: '403',
    nameAr: 'إيراد عقار',
    category: 'revenues',
    categoryLabelAr: 'الإيرادات',
    normalBalance: 'credit',
    description: 'إيرادات تأجير عقارات أو مساحات مملوكة للمنشأة.',
  },

  // المصروفات (501 - 505)
  {
    id: 'purchases',
    code: '501',
    nameAr: 'المشتريات',
    category: 'expenses',
    categoryLabelAr: 'المصروفات',
    normalBalance: 'debit',
    description: 'قيمة البضاعة المشتراة بغرض إعادة البيع وفق نظام الجرد الدوري.',
  },
  {
    id: 'salaries_expense',
    code: '502',
    nameAr: 'الرواتب والأجور',
    category: 'expenses',
    categoryLabelAr: 'المصروفات',
    normalBalance: 'debit',
    description: 'أجور ومرتبات الموظفين والعاملين في المنشأة.',
  },
  {
    id: 'rent_expense',
    code: '503',
    nameAr: 'الإيجار',
    category: 'expenses',
    categoryLabelAr: 'المصروفات',
    normalBalance: 'debit',
    description: 'مصروف إيجار مقر المحل أو المكاتب الإدارية.',
  },
  {
    id: 'electricity_expense',
    code: '504',
    nameAr: 'مصروف الكهرباء',
    category: 'expenses',
    categoryLabelAr: 'المصروفات',
    normalBalance: 'debit',
    description: 'فواتير استهلاك الكهرباء والمياه والطاقة.',
  },
  {
    id: 'advertising_expense',
    code: '505',
    nameAr: 'مصروف الإعلان',
    category: 'expenses',
    categoryLabelAr: 'المصروفات',
    normalBalance: 'debit',
    description: 'تكاليف الحملات التسويقية والدعاية والإعلان.',
  },
];

const ACCOUNTS_BY_ID = new Map<string, AccountDefinition>(
  ACCOUNTING1_CHART_OF_ACCOUNTS.map((acc) => [acc.id, acc])
);

export function getAccountById(id: string): AccountDefinition | undefined {
  return ACCOUNTS_BY_ID.get(id);
}

export function getAccountNameAr(id: string): string {
  return ACCOUNTS_BY_ID.get(id)?.nameAr ?? 'حساب غير محدد';
}

export function getAccountsGroupedByCategory(): Array<{
  category: AccountCategory;
  labelAr: string;
  badgeClass: string;
  accounts: AccountDefinition[];
}> {
  const categories = (Object.keys(ACCOUNT_CATEGORY_META) as AccountCategory[]).sort(
    (a, b) => ACCOUNT_CATEGORY_META[a].order - ACCOUNT_CATEGORY_META[b].order
  );

  return categories.map((category) => ({
    category,
    labelAr: ACCOUNT_CATEGORY_META[category].labelAr,
    badgeClass: ACCOUNT_CATEGORY_META[category].badgeClass,
    accounts: ACCOUNTING1_CHART_OF_ACCOUNTS.filter(
      (acc) => acc.category === category
    ),
  }));
}
