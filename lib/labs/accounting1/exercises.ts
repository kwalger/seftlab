import { getAccountNameAr } from './chart-of-accounts';
import {
  formatAcademicEntryLines,
  formatMoney,
  roundMoney,
  validateJournalEntry,
} from './engine';
import type {
  AccountingExercise,
  AuditFeedbackItem,
  ExerciseAuditResult,
  ExpectedJournalEntry,
  JournalEntry,
  TAccountLedger,
} from './types';

export const FREE_PRACTICE_EXERCISE_ID = 'free';

export const ACCOUNTING1_EXERCISES: AccountingExercise[] = [
  {
    id: 'ex-capital',
    number: 1,
    title: 'تكوين رأس المال (بسيط ومركب)',
    topicTag: 'تكوين رأس المال',
    difficulty: 'أساسي',
    description:
      'تأسيس منشأة فردية بتقديم رأس المال نقداً وفي البنك وبأصول عينية لتطبيق القيود البسيطة والمركبة.',
    transactions: [
      {
        id: 'cap-t1',
        date: '2026-11-01',
        textAr:
          'في 1/11: بدأ التاجر سالم أعماله التجارية برأس مال قدره 25,000 دينار أودعها في صندوق المنشأة.',
        amountHint: '25,000 د.أ',
      },
      {
        id: 'cap-t2',
        date: '2026-11-02',
        textAr:
          'في 2/11: زاد سالم رأس مال المنشأة بتقديم الأصول التالية: 15,000 في البنك، 4,000 أثاث، و 6,000 بضاعة.',
        amountHint: '25,000 د.أ (قيد مركب)',
      },
      {
        id: 'cap-t3',
        date: '2026-11-04',
        textAr:
          'في 4/11: قام سالم بشراء سيارة لخدمة المنشأة بمبلغ 12,000 دينار سُددت بشيك من البنك.',
        amountHint: '12,000 د.أ',
      },
    ],
    expectedEntries: [
      {
        transactionId: 'cap-t1',
        date: '2026-11-01',
        title: 'إيداع رأس المال في الصندوق',
        description: 'إثبات رأس المال المودع نقداً في الصندوق',
        entryType: 'simple',
        lines: [
          { accountId: 'cash', debit: 25000, credit: 0 },
          { accountId: 'capital', debit: 0, credit: 25000 },
        ],
        hintAr: 'الصندوق (أصل) يزداد فيُجعل مديناً، ورأس المال (حقوق ملكية) يزداد فيُجعل دائناً.',
      },
      {
        transactionId: 'cap-t2',
        date: '2026-11-02',
        title: 'زيادة رأس المال بأصول متعددة',
        description: 'زيادة رأس المال بتقديم بنك وأثاث وبضاعة',
        entryType: 'compound',
        lines: [
          { accountId: 'bank', debit: 15000, credit: 0 },
          { accountId: 'furniture', debit: 4000, credit: 0 },
          { accountId: 'inventory', debit: 6000, credit: 0 },
          { accountId: 'capital', debit: 0, credit: 25000 },
        ],
        hintAr: 'قيد مركب: من مذكورين (البنك 15,000، الأثاث 4,000، البضاعة 6,000) إلى حـ/ رأس المال 25,000.',
      },
      {
        transactionId: 'cap-t3',
        date: '2026-11-04',
        title: 'شراء سيارة بشيك بنكي',
        description: 'شراء سيارة للمنشأة مسددة عن طريق البنك',
        entryType: 'simple',
        lines: [
          { accountId: 'vehicles', debit: 12000, credit: 0 },
          { accountId: 'bank', debit: 0, credit: 12000 },
        ],
        hintAr: 'السيارات أصل زاد (مدين)، والبنك أصل نقص بالسداد (دائن).',
      },
    ],
  },
  {
    id: 'ex-trade',
    number: 2,
    title: 'الشراء والبيع (نقداً، على الحساب، وبكمبيالة)',
    topicTag: 'عمليات البضاعة',
    difficulty: 'أساسي',
    description:
      'تمارين عملية على معالجة المشتريات والمبيعات بمختلف طرق السداد والتحصيل في محاسبة (1).',
    transactions: [
      {
        id: 'trd-t1',
        date: '2026-11-05',
        textAr: 'في 5/11: اشترت المنشأة بضاعة بمبلغ 6,000 دينار نقداً من الصندوق.',
        amountHint: '6,000 د.أ',
      },
      {
        id: 'trd-t2',
        date: '2026-11-06',
        textAr:
          'في 6/11: اشترت المنشأة بضاعة بمبلغ 9,000 دينار من محلات النصر على الحساب.',
        amountHint: '9,000 د.أ',
      },
      {
        id: 'trd-t3',
        date: '2026-11-08',
        textAr:
          'في 8/11: باعت المنشأة بضاعة بمبلغ 8,000 دينار، حصلت 3,000 دينار نقداً والباقي بكمبيالة تستحق بعد شهر.',
        amountHint: '8,000 د.أ (قيد مركب)',
      },
      {
        id: 'trd-t4',
        date: '2026-11-10',
        textAr:
          'في 10/11: باعت المنشأة بضاعة بمبلغ 5,500 دينار للعميل خالد على الحساب.',
        amountHint: '5,500 د.أ',
      },
    ],
    expectedEntries: [
      {
        transactionId: 'trd-t1',
        date: '2026-11-05',
        title: 'شراء بضاعة نقداً',
        description: 'شراء بضاعة نقداً من الصندوق',
        entryType: 'simple',
        lines: [
          { accountId: 'purchases', debit: 6000, credit: 0 },
          { accountId: 'cash', debit: 0, credit: 6000 },
        ],
        hintAr: 'شراء البضاعة يُسجل في حـ/ المشتريات (مدين)، والدفع النقدي يجعل حـ/ الصندوق دائناً.',
      },
      {
        transactionId: 'trd-t2',
        date: '2026-11-06',
        title: 'شراء بضاعة على الحساب',
        description: 'شراء بضاعة بالأجل من الموردين',
        entryType: 'simple',
        lines: [
          { accountId: 'purchases', debit: 9000, credit: 0 },
          { accountId: 'accounts_payable', debit: 0, credit: 9000 },
        ],
        hintAr: 'الشراء على الحساب يُنشئ التزاماً على المنشأة في حـ/ الدائنون (دائن).',
      },
      {
        transactionId: 'trd-t3',
        date: '2026-11-08',
        title: 'بيع بضاعة نقداً وبكمبيالة',
        description: 'بيع بضاعة وتحصيل جزء نقداً والباقي بورقة قبض',
        entryType: 'compound',
        lines: [
          { accountId: 'cash', debit: 3000, credit: 0 },
          { accountId: 'notes_receivable', debit: 5000, credit: 0 },
          { accountId: 'sales', debit: 0, credit: 8000 },
        ],
        hintAr: 'من مذكورين: الصندوق (3,000) وأوراق القبض (5,000) إلى حـ/ المبيعات (8,000).',
      },
      {
        transactionId: 'trd-t4',
        date: '2026-11-10',
        title: 'بيع بضاعة على الحساب',
        description: 'بيع بضاعة بالأجل للعميل خالد',
        entryType: 'simple',
        lines: [
          { accountId: 'accounts_receivable', debit: 5500, credit: 0 },
          { accountId: 'sales', debit: 0, credit: 5500 },
        ],
        hintAr: 'البيع على الحساب يزيد حق المنشأة لدى العملاء في حـ/ المدينون (مدين)، وحـ/ المبيعات (دائن).',
      },
    ],
  },
  {
    id: 'ex-settlement',
    number: 3,
    title: 'سداد وتحصيل الديون والأوراق التجارية',
    topicTag: 'الديون والأوراق التجارية',
    difficulty: 'متوسط',
    description:
      'التمييز الدقيق بين سداد الدائنين، تحصيل المدينين، أوراق القبض وأوراق الدفع، والقروض البنكية.',
    transactions: [
      {
        id: 'stl-t1',
        date: '2026-11-11',
        textAr:
          'في 11/11: حصلت المنشأة قرضاً من البنك العربي بمبلغ 15,000 دينار أودع مباشرة في الحساب الجاري بالبنك.',
        amountHint: '15,000 د.أ',
      },
      {
        id: 'stl-t2',
        date: '2026-11-12',
        textAr:
          'في 12/11: اشترت المنشأة أثاثاً بمبلغ 7,000 دينار، دفعت 2,000 دينار بشيك وحررت كمبيالة بالباقي.',
        amountHint: '7,000 د.أ (قيد مركب)',
      },
      {
        id: 'stl-t3',
        date: '2026-11-14',
        textAr: 'في 14/11: سددت المنشأة للدائنين مبلغ 4,500 دينار بشيك من البنك.',
        amountHint: '4,500 د.أ',
      },
      {
        id: 'stl-t4',
        date: '2026-11-16',
        textAr:
          'في 16/11: حصّلت المنشأة مبلغ 3,200 دينار من المدينين نقداً وأودعت المبلغ بالصندوق.',
        amountHint: '3,200 د.أ',
      },
    ],
    expectedEntries: [
      {
        transactionId: 'stl-t1',
        date: '2026-11-11',
        title: 'الحصول على قرض بنكي',
        description: 'إيداع قيمة القرض في الحساب الجاري بالبنك',
        entryType: 'simple',
        lines: [
          { accountId: 'bank', debit: 15000, credit: 0 },
          { accountId: 'loans', debit: 0, credit: 15000 },
        ],
        hintAr: 'رصيد البنك زاد (مدين)، والتزام القروض زاد (دائن).',
      },
      {
        transactionId: 'stl-t2',
        date: '2026-11-12',
        title: 'شراء أثاث بشيك وكمبيالة',
        description: 'شراء أثاث وسداده بشيك وأوراق دفع',
        entryType: 'compound',
        lines: [
          { accountId: 'furniture', debit: 7000, credit: 0 },
          { accountId: 'bank', debit: 0, credit: 2000 },
          { accountId: 'notes_payable', debit: 0, credit: 5000 },
        ],
        hintAr: 'الكمبيالة التي نحررها على أنفسنا للمورد تُسجل في حـ/ أوراق الدفع (التزام دائن).',
      },
      {
        transactionId: 'stl-t3',
        date: '2026-11-14',
        title: 'سداد الدائنين بشيك',
        description: 'سداد جزء من المستحق للدائنين بشيك',
        entryType: 'simple',
        lines: [
          { accountId: 'accounts_payable', debit: 4500, credit: 0 },
          { accountId: 'bank', debit: 0, credit: 4500 },
        ],
        hintAr: 'عند السداد ينقص التزام الدائنين فيُجعل مديناً، وينقص البنك فيُجعل دائناً.',
      },
      {
        transactionId: 'stl-t4',
        date: '2026-11-16',
        title: 'تحصيل من المدينين نقداً',
        description: 'تحصيل مبلغ مستحق على المدينين في الصندوق',
        entryType: 'simple',
        lines: [
          { accountId: 'cash', debit: 3200, credit: 0 },
          { accountId: 'accounts_receivable', debit: 0, credit: 3200 },
        ],
        hintAr: 'الصندوق زاد بالتحصيل (مدين)، وحـ/ المدينون نقص (دائن).',
      },
    ],
  },
  {
    id: 'ex-drawings-ops',
    number: 4,
    title: 'المسحوبات الشخصية والإيرادات والمصروفات',
    topicTag: 'المسحوبات والتشغيل',
    difficulty: 'متوسط',
    description:
      'تطبيق المعالجة السليمة للمسحوبات الشخصية ومصروفات التشغيل الدورية وإيرادات المنشأة.',
    transactions: [
      {
        id: 'ops-t1',
        date: '2026-11-17',
        textAr:
          'في 17/11: سحب مالك المنشأة مبلغ 1,200 دينار من الصندوق لاستخدامه الشخصي.',
        amountHint: '1,200 د.أ',
      },
      {
        id: 'ops-t2',
        date: '2026-11-18',
        textAr:
          'في 18/11: سددت المنشأة رواتب الموظفين بمبلغ 2,400 دينار وإيجار المحل 1,100 دينار بشيك واحد من البنك.',
        amountHint: '3,500 د.أ (قيد مركب)',
      },
      {
        id: 'ops-t3',
        date: '2026-11-19',
        textAr:
          'في 19/11: دفعت المنشأة فاتورة الكهرباء 180 دينار ومصروف الإعلان 320 دينار نقداً من الصندوق.',
        amountHint: '500 د.أ (قيد مركب)',
      },
      {
        id: 'ops-t4',
        date: '2026-11-20',
        textAr:
          'في 20/11: قدّمت المنشأة خدمات استشارية لعميل بمبلغ 2,800 دينار وحصلت القيمة بالبنك.',
        amountHint: '2,800 د.أ',
      },
    ],
    expectedEntries: [
      {
        transactionId: 'ops-t1',
        date: '2026-11-17',
        title: 'المسحوبات الشخصية للمالك',
        description: 'سحب نقدي للمالك لأغراضه الشخصية',
        entryType: 'simple',
        lines: [
          { accountId: 'drawings', debit: 1200, credit: 0 },
          { accountId: 'cash', debit: 0, credit: 1200 },
        ],
        hintAr: 'مسحوبات المالك الشخصية لا تُحمل على المصروفات ولا على رأس المال مباشرة بل على حـ/ المسحوبات الشخصية (مدين).',
      },
      {
        transactionId: 'ops-t2',
        date: '2026-11-18',
        title: 'سداد الرواتب والإيجار بشيك',
        description: 'سداد مصروف الرواتب والأجور والإيجار بشيك',
        entryType: 'compound',
        lines: [
          { accountId: 'salaries_expense', debit: 2400, credit: 0 },
          { accountId: 'rent_expense', debit: 1100, credit: 0 },
          { accountId: 'bank', debit: 0, credit: 3500 },
        ],
        hintAr: 'المصروفات طبيعتها مدينة: من مذكورين (الرواتب والأجور 2,400، الإيجار 1,100) إلى حـ/ البنك 3,500.',
      },
      {
        transactionId: 'ops-t3',
        date: '2026-11-19',
        title: 'سداد الكهرباء والإعلان نقداً',
        description: 'سداد مصروفي الكهرباء والإعلان من الصندوق',
        entryType: 'compound',
        lines: [
          { accountId: 'electricity_expense', debit: 180, credit: 0 },
          { accountId: 'advertising_expense', debit: 320, credit: 0 },
          { accountId: 'cash', debit: 0, credit: 500 },
        ],
        hintAr: 'من مذكورين: مصروف الكهرباء (180) ومصروف الإعلان (320) إلى حـ/ الصندوق (500).',
      },
      {
        transactionId: 'ops-t4',
        date: '2026-11-20',
        title: 'تحصيل إيراد خدمات بالبنك',
        description: 'تقديم خدمات وتحصيل قيمتها في البنك',
        entryType: 'simple',
        lines: [
          { accountId: 'bank', debit: 2800, credit: 0 },
          { accountId: 'service_revenue', debit: 0, credit: 2800 },
        ],
        hintAr: 'الإيرادات طبيعتها دائنة عند التحقق، والبنك زاد بالتحصيل فيُجعل مديناً.',
      },
    ],
  },
  {
    id: 'ex-comprehensive',
    number: 5,
    title: 'الدورة المحاسبية الشاملة لمحاسبة (1)',
    topicTag: 'تطبيق شامل',
    difficulty: 'شامل',
    description:
      'اختبر مهارتك الكاملة: سجل 6 عمليات من اليومية إلى الترحيل للأستاذ وميزان المراجعة بالمجاميع والأرصدة.',
    transactions: [
      {
        id: 'cmp-t1',
        date: '2026-11-01',
        textAr:
          'في 1/11: بدأت شركة الأفق أعمالها برأس مال 40,000 دينار (30,000 في البنك و 10,000 في الصندوق).',
        amountHint: '40,000 د.أ (قيد مركب)',
      },
      {
        id: 'cmp-t2',
        date: '2026-11-03',
        textAr:
          'في 3/11: اشترت الشركة بضاعة بمبلغ 10,000 دينار، دفعت نصفها نقداً والباقي على الحساب.',
        amountHint: '10,000 د.أ (قيد مركب)',
      },
      {
        id: 'cmp-t3',
        date: '2026-11-07',
        textAr:
          'في 7/11: باعت الشركة بضاعة بمبلغ 14,000 دينار بموجب كمبيالة على العميل.',
        amountHint: '14,000 د.أ',
      },
      {
        id: 'cmp-t4',
        date: '2026-11-12',
        textAr: 'في 12/11: سددت الشركة المستحق للدائنين (5,000 دينار) بشيك بنكي.',
        amountHint: '5,000 د.أ',
      },
      {
        id: 'cmp-t5',
        date: '2026-11-18',
        textAr:
          'في 18/11: سحب المالك 1,500 دينار من الصندوق لمصروفاته الشخصية.',
        amountHint: '1,500 د.أ',
      },
      {
        id: 'cmp-t6',
        date: '2026-11-25',
        textAr:
          'في 25/11: حصلت الشركة إيراد عقار بمبلغ 2,200 دينار أودعته في الصندوق.',
        amountHint: '2,200 د.أ',
      },
    ],
    expectedEntries: [
      {
        transactionId: 'cmp-t1',
        date: '2026-11-01',
        title: 'تكوين رأس المال',
        description: 'إيداع رأس المال في البنك والصندوق',
        entryType: 'compound',
        lines: [
          { accountId: 'bank', debit: 30000, credit: 0 },
          { accountId: 'cash', debit: 10000, credit: 0 },
          { accountId: 'capital', debit: 0, credit: 40000 },
        ],
        hintAr: 'من مذكورين: البنك (30,000) والصندوق (10,000) إلى حـ/ رأس المال (40,000).',
      },
      {
        transactionId: 'cmp-t2',
        date: '2026-11-03',
        title: 'شراء بضاعة نقداً وبالأجل',
        description: 'شراء بضاعة نصفها نقداً ونصفها على الحساب',
        entryType: 'compound',
        lines: [
          { accountId: 'purchases', debit: 10000, credit: 0 },
          { accountId: 'cash', debit: 0, credit: 5000 },
          { accountId: 'accounts_payable', debit: 0, credit: 5000 },
        ],
        hintAr: 'من حـ/ المشتريات (10,000) إلى مذكورين: الصندوق (5,000) والدائنون (5,000).',
      },
      {
        transactionId: 'cmp-t3',
        date: '2026-11-07',
        title: 'بيع بضاعة بكمبيالة',
        description: 'بيع بضاعة مقابل ورقة قبض',
        entryType: 'simple',
        lines: [
          { accountId: 'notes_receivable', debit: 14000, credit: 0 },
          { accountId: 'sales', debit: 0, credit: 14000 },
        ],
        hintAr: 'الكمبيالة المستلمة من العميل هي حـ/ أوراق القبض (مدين).',
      },
      {
        transactionId: 'cmp-t4',
        date: '2026-11-12',
        title: 'سداد الدائنين بشيك',
        description: 'سداد المبلغ المستحق للدائنين بشيك',
        entryType: 'simple',
        lines: [
          { accountId: 'accounts_payable', debit: 5000, credit: 0 },
          { accountId: 'bank', debit: 0, credit: 5000 },
        ],
        hintAr: 'من حـ/ الدائنون (5,000) إلى حـ/ البنك (5,000).',
      },
      {
        transactionId: 'cmp-t5',
        date: '2026-11-18',
        title: 'مسحوبات شخصية نقداً',
        description: 'مسحوبات شخصية للمالك من الصندوق',
        entryType: 'simple',
        lines: [
          { accountId: 'drawings', debit: 1500, credit: 0 },
          { accountId: 'cash', debit: 0, credit: 1500 },
        ],
        hintAr: 'من حـ/ المسحوبات الشخصية (1,500) إلى حـ/ الصندوق (1,500).',
      },
      {
        transactionId: 'cmp-t6',
        date: '2026-11-25',
        title: 'تحصيل إيراد عقار نقداً',
        description: 'إيداع إيراد العقار في الصندوق',
        entryType: 'simple',
        lines: [
          { accountId: 'cash', debit: 2200, credit: 0 },
          { accountId: 'rent_revenue', debit: 0, credit: 2200 },
        ],
        hintAr: 'من حـ/ الصندوق (2,200) إلى حـ/ إيراد عقار (2,200).',
      },
    ],
  },
];

export function getExerciseById(id: string): AccountingExercise | undefined {
  return ACCOUNTING1_EXERCISES.find((ex) => ex.id === id);
}

interface NormalizedAccountAmount {
  accountId: string;
  debit: number;
  credit: number;
}

function aggregateEntryByAccount(
  lines: Array<{ accountId: string; debit: number; credit: number }>
): NormalizedAccountAmount[] {
  const byAccount = new Map<string, { debit: number; credit: number }>();
  for (const line of lines) {
    if (!line.accountId) continue;
    const prev = byAccount.get(line.accountId) ?? { debit: 0, credit: 0 };
    byAccount.set(line.accountId, {
      debit: roundMoney(prev.debit + Math.max(0, roundMoney(line.debit))),
      credit: roundMoney(prev.credit + Math.max(0, roundMoney(line.credit))),
    });
  }
  return Array.from(byAccount.entries())
    .filter(([, v]) => v.debit > 0 || v.credit > 0)
    .map(([accountId, v]) => ({
      accountId,
      debit: v.debit,
      credit: v.credit,
    }))
    .sort((a, b) => a.accountId.localeCompare(b.accountId));
}

function linesMatchExact(
  actual: NormalizedAccountAmount[],
  expected: NormalizedAccountAmount[]
): boolean {
  if (actual.length !== expected.length) return false;
  return expected.every((exp, idx) => {
    const act = actual[idx];
    return (
      act.accountId === exp.accountId &&
      roundMoney(act.debit) === roundMoney(exp.debit) &&
      roundMoney(act.credit) === roundMoney(exp.credit)
    );
  });
}

function linesMatchReversed(
  actual: NormalizedAccountAmount[],
  expected: NormalizedAccountAmount[]
): boolean {
  if (actual.length !== expected.length) return false;
  return expected.every((exp, idx) => {
    const act = actual[idx];
    return (
      act.accountId === exp.accountId &&
      roundMoney(act.debit) === roundMoney(exp.credit) &&
      roundMoney(act.credit) === roundMoney(exp.debit)
    );
  });
}

function scoreEntrySimilarity(
  studentEntry: JournalEntry,
  expected: ExpectedJournalEntry
): number {
  let score = 0;
  if (studentEntry.exerciseTransactionId === expected.transactionId) {
    score += 1000;
  }
  if (studentEntry.date === expected.date) {
    score += 10;
  }
  const actualAgg = aggregateEntryByAccount(studentEntry.lines);
  const expectedAgg = aggregateEntryByAccount(expected.lines);
  const expectedSet = new Set(expectedAgg.map((l) => l.accountId));

  for (const line of actualAgg) {
    if (expectedSet.has(line.accountId)) {
      score += 20;
    }
  }
  if (linesMatchExact(actualAgg, expectedAgg)) {
    score += 500;
  }
  return score;
}

function explainEntryMismatch(
  studentEntry: JournalEntry,
  expected: ExpectedJournalEntry
): { status: AuditFeedbackItem['status']; scorePct: number; reasonAr: string } {
  const validation = validateJournalEntry(studentEntry);
  const actualAgg = aggregateEntryByAccount(studentEntry.lines);
  const expectedAgg = aggregateEntryByAccount(expected.lines);

  if (!validation.isValid) {
    return {
      status: 'partial',
      scorePct: 25,
      reasonAr: `القيد غير مكتمل أو غير متزن: ${validation.errors[0] || expected.hintAr}`,
    };
  }

  if (linesMatchExact(actualAgg, expectedAgg)) {
    if (!studentEntry.posted) {
      return {
        status: 'unposted',
        scorePct: 75,
        reasonAr:
          'القيد المحاسبي صحيح ومتزن 100%، لكنه لم يُرحّل إلى دفتر الأستاذ بعد. اضغط «ترحيل إلى دفتر الأستاذ».',
      };
    }
    return {
      status: 'correct',
      scorePct: 100,
      reasonAr: 'قيد صحيح ومتزن ومُرحّل إلى دفتر الأستاذ العام.',
    };
  }

  if (linesMatchReversed(actualAgg, expectedAgg)) {
    return {
      status: 'wrong',
      scorePct: 30,
      reasonAr: `عكست الطرفين المدين والدائن لهذا القيد! ${expected.hintAr}`,
    };
  }

  const expectedAccounts = new Set(expectedAgg.map((l) => l.accountId));
  const actualAccounts = new Set(actualAgg.map((l) => l.accountId));
  const missingAccounts = [...expectedAccounts].filter(
    (id) => !actualAccounts.has(id)
  );
  const unexpectedAccounts = [...actualAccounts].filter(
    (id) => !expectedAccounts.has(id)
  );

  if (missingAccounts.length > 0 || unexpectedAccounts.length > 0) {
    const missingNames = missingAccounts.map(getAccountNameAr).join('، ');
    const unexpectedNames = unexpectedAccounts.map(getAccountNameAr).join('، ');
    const parts: string[] = [];
    if (unexpectedNames) parts.push(`حسابات غير مناسبة (${unexpectedNames})`);
    if (missingNames) parts.push(`ينقصه استخدام (${missingNames})`);
    return {
      status: 'wrong',
      scorePct: 25,
      reasonAr: `${parts.join(' و')}. ${expected.hintAr}`,
    };
  }

  // نفس الحسابات لكن المبالغ أو الطرف لحساب واحد مختلف
  const diffDetails: string[] = [];
  for (const exp of expectedAgg) {
    const act = actualAgg.find((a) => a.accountId === exp.accountId);
    if (!act) continue;
    const accName = getAccountNameAr(exp.accountId);
    if (act.debit !== exp.debit || act.credit !== exp.credit) {
      if (act.debit === exp.credit && act.credit === exp.debit) {
        diffDetails.push(
          `حـ/ ${accName} في الطرف الخطأ (المفترض ${exp.debit > 0 ? 'مدين' : 'دائن'})`
        );
      } else {
        const expSide = exp.debit > 0 ? `مدين ${formatMoney(exp.debit)}` : `دائن ${formatMoney(exp.credit)}`;
        const actSide = act.debit > 0 ? `مدين ${formatMoney(act.debit)}` : `دائن ${formatMoney(act.credit)}`;
        diffDetails.push(
          `حـ/ ${accName}: سجلت (${actSide}) والمفترض (${expSide})`
        );
      }
    }
  }

  return {
    status: 'partial',
    scorePct: 50,
    reasonAr:
      diffDetails.length > 0
        ? `${diffDetails.join('؛ ')}. ${expected.hintAr}`
        : `تأكد من القيم أو الأطراف في القيد. ${expected.hintAr}`,
  };
}

export function auditStudentSolution(
  exercise: AccountingExercise,
  entries: JournalEntry[],
  ledgers: TAccountLedger[]
): ExerciseAuditResult {
  const usedEntryIds = new Set<string>();
  const items: AuditFeedbackItem[] = [];

  for (const expected of exercise.expectedEntries) {
    const candidates = entries
      .filter((e) => !usedEntryIds.has(e.id))
      .map((entry) => ({
        entry,
        score: scoreEntrySimilarity(entry, expected),
      }))
      .sort((a, b) => b.score - a.score);

    const best = candidates[0];
    const threshold =
      best && best.entry.exerciseTransactionId === expected.transactionId
        ? 1
        : 20;

    if (!best || best.score < threshold) {
      items.push({
        transactionId: expected.transactionId,
        date: expected.date,
        title: expected.title,
        status: 'missing',
        scorePct: 0,
        reasonAr: `لم تقم بتسجيل قيد هذه العملية بعد. ${expected.hintAr}`,
        modelAcademicLines: formatAcademicEntryLines(expected.lines),
      });
      continue;
    }

    usedEntryIds.add(best.entry.id);
    const evaluation = explainEntryMismatch(best.entry, expected);

    // تحقق إضافي من ظهور جميع حسابات القيد الصحيح في دفتر الأستاذ بعد الترحيل
    const finalStatus = evaluation.status;
    let finalScore = evaluation.scorePct;
    let finalReason = evaluation.reasonAr;

    if (finalStatus === 'correct') {
      const ledgerAccountIds = new Set(ledgers.map((l) => l.account.id));
      const allAccountsInLedger = expected.lines.every((l) =>
        ledgerAccountIds.has(l.accountId)
      );
      if (!allAccountsInLedger) {
        finalScore = 85;
        finalReason =
          'القيد صحيح ومُرحّل، لكن يرجى التأكد من تحديث بطاقات دفتر الأستاذ (T-Accounts).';
      }
    }

    items.push({
      transactionId: expected.transactionId,
      date: expected.date,
      title: expected.title,
      status: finalStatus,
      scorePct: finalScore,
      reasonAr: finalReason,
      matchedEntryId: best.entry.id,
      modelAcademicLines: formatAcademicEntryLines(expected.lines),
    });
  }

  const totalTransactions = exercise.expectedEntries.length;
  const correctCount = items.filter((i) => i.status === 'correct').length;
  const postedMatchedCount = items.filter(
    (i) => i.status === 'correct' || i.scorePct >= 85
  ).length;
  const overallScorePct =
    totalTransactions > 0
      ? Math.round(
          items.reduce((sum, item) => sum + item.scorePct, 0) /
            totalTransactions
        )
      : 0;

  const extraUnbalancedCount = entries.filter(
    (e) => !validateJournalEntry(e).isValid
  ).length;
  const unpostedCount = entries.filter((e) => !e.posted).length;

  let summaryAr = '';
  if (correctCount === totalTransactions && extraUnbalancedCount === 0) {
    summaryAr =
      'ممتاز! جميع قيود اليومية وترحيل حسابات الأستاذ صحيحة ومتطابقة مع الحل النموذجي لمحاسبة (1).';
  } else if (correctCount === totalTransactions) {
    summaryAr =
      'جميع قيود التمرين صحيحة ومُرحّلة، لكن توجد قيود إضافية غير متزنة في الدفتر.';
  } else if (unpostedCount > 0 && items.some((i) => i.status === 'unposted')) {
    summaryAr = `حصلت على ${overallScorePct}% — قيودك صحيحة ولكن تبقّى ${unpostedCount} قيداً بحاجة للترحيل إلى دفتر الأستاذ.`;
  } else {
    summaryAr = `تم تدقيق ${totalTransactions} عمليات: ${correctCount} صحيحة ومُرحّلة بنجاح (${overallScorePct}%). راجع الملاحظات أدناه.`;
  }

  return {
    exerciseId: exercise.id,
    totalTransactions,
    correctCount,
    postedMatchedCount,
    overallScorePct,
    isPerfect:
      correctCount === totalTransactions &&
      extraUnbalancedCount === 0 &&
      unpostedCount === 0,
    summaryAr,
    items,
    extraUnbalancedCount,
    unpostedCount,
  };
}
