/**
 * Course content for the Accounting 1 lab, taken from the instructor's files:
 *  - stage 1: «طبيعة الحسابات»
 *  - stage 2: «أمثلة الفصل الثاني» (الرواد، تكنولوجيا الواقع، الاستشارات الهندسية)
 *  - stage 3: «سؤال محاسبة 1» (منشأة الأفق للخدمات المحاسبية)
 *  - stage 4: «حل أسئلة الفصل الثالث» (التمرين الثاني والثالث)
 * Every figure is re-derived in content.test.ts from the transactions.
 */
import type { Side } from './accounts';
import type { JournalTask } from './books';
import type { AnalysisSide, EqColumn, Field } from './grading';

const D = (accountId: string, amount: number) => ({ accountId, side: 'debit' as Side, amount });
const C = (accountId: string, amount: number) => ({ accountId, side: 'credit' as Side, amount });

// ============================================================ stage 1

/** Accounts drilled in stage 1, from the handout's chart of accounts. */
export const NATURE_DECK: string[] = [
  'cash',
  'bank',
  'receivables',
  'notes_receivable',
  'stationery',
  'prepaid',
  'furniture',
  'vehicles',
  'payables',
  'notes_payable',
  'unearned_revenue',
  'long_loan',
  'capital',
  'drawings',
  'service_revenue',
  'rent_revenue',
  'salaries_expense',
  'rent_expense',
  'electricity_expense',
];

/** «مفاتيح الكلمات» from the chapter-two examples. */
export const KEYWORDS: { wordAr: string; accountAr: string }[] = [
  { wordAr: 'نقداً', accountAr: 'النقدية في الصندوق' },
  { wordAr: 'بنك / بشيك', accountAr: 'النقدية في البنك' },
  { wordAr: 'على الحساب', accountAr: 'ذمم دائنة (التزام)، أو ذمم مدينة إذا العميل هو اللي عليه' },
  { wordAr: 'بكمبيالة', accountAr: 'أوراق دفع (التزام)' },
  { wordAr: 'تقديم خدمات', accountAr: 'الإيرادات' },
  { wordAr: 'دفع مصاريف لخدمات للشركة', accountAr: 'المصروفات' },
  { wordAr: 'استخدام شخصي', accountAr: 'المسحوبات الشخصية' },
];

// ============================================================ stage 2

export interface EqRow {
  id: string;
  labelAr: string;
  textAr: string;
  changes: Record<string, number>;
  explainAr: string;
}

export interface EqCase {
  id: string;
  titleAr: string;
  subtitleAr: string;
  introAr: string;
  columns: EqColumn[];
  rows: EqRow[];
  /** income statement, statement of changes in equity, statement of financial position */
  statements: { id: string; titleAr: string; fields: Field[] }[];
  notesAr?: string[];
}

const col = (id: string, labelAr: string, block: EqColumn['block']): EqColumn => ({ id, labelAr, block });

export const EQ_CASES: EqCase[] = [
  {
    id: 'rowad',
    titleAr: 'مكتب الرواد للاستشارات',
    subtitleAr: 'رياض · 8 عمليات · آب 2022',
    introAr:
      'أفتتح رياض في 1/8/2022 مكتب استشارات محاسبية وضريبية باسم الرواد للاستشارات، وخلال الشهر تمت العمليات التالية.',
    columns: [
      col('cash', 'النقدية في الصندوق', 'asset'),
      col('receivables', 'ذمم مدينة', 'asset'),
      col('furniture', 'أثاث', 'asset'),
      col('computers', 'أجهزة', 'asset'),
      col('notes_payable', 'أوراق دفع', 'liability'),
      col('capital', 'رأس المال', 'capital'),
      col('revenue', '+الإيرادات', 'revenue'),
      col('expense', '−المصروفات', 'expense'),
      col('drawings', '−مسحوبات شخصية', 'drawings'),
    ],
    rows: [
      { id: '1', labelAr: '1', textAr: 'في 1/8 استثمر رياض مبلغ 6000 دينار نقداً في عمله.', changes: { cash: 6000, capital: 6000 }, explainAr: 'نقداً = الصندوق يزيد، ومساهمة المالك بتزيد رأس المال.' },
      { id: '2', labelAr: '2', textAr: 'في 2/8 اشترت الرواد أجهزة حاسوب بقيمة 1000 دينار نقداً.', changes: { computers: 1000, cash: -1000 }, explainAr: 'أصل زاد (أجهزة) وأصل نقص (الصندوق)، والمعادلة ما تغير مجموعها.' },
      { id: '3', labelAr: '3', textAr: 'في 3/8 اشترت أثاثاً مكتبياً بمبلغ 1200 دينار من محلات العماد على الحساب بموجب كمبيالة تسدد على ثلاثة أشهر بالتساوي.', changes: { furniture: 1200, notes_payable: 1200 }, explainAr: 'بكمبيالة = أوراق دفع (التزام) يزيد، والأثاث يزيد.' },
      { id: '4', labelAr: '4', textAr: 'في 10/8 قبضت الرواد مبلغ 600 دينار نقداً مقابل خدمات لأحد العملاء.', changes: { cash: 600, revenue: 600 }, explainAr: 'تقديم خدمات = إيرادات، ونقداً = الصندوق.' },
      { id: '5', labelAr: '5', textAr: 'في 15/8 سحب رياض نقداً مبلغ 200 دينار لاستخدامه الشخصي.', changes: { cash: -200, drawings: -200 }, explainAr: 'استخدام شخصي = مسحوبات شخصية، بتنقص حقوق الملكية.' },
      { id: '6', labelAr: '6', textAr: 'في 20/8 قدمت الرواد خدمة لإحدى العملاء بقيمة 700 دينار لم تقبض بعد.', changes: { receivables: 700, revenue: 700 }, explainAr: 'الخدمة قُدّمت فالإيراد تحقق، والمبلغ صار على العميل = ذمم مدينة.' },
      { id: '7', labelAr: '7', textAr: 'في 25/8 سددت الرواد الدفعة الأولى من ثمن الأثاث لمحلات العماد بقيمة 400 دينار نقداً.', changes: { cash: -400, notes_payable: -400 }, explainAr: 'سداد جزء من الكمبيالة: الالتزام بنقص والصندوق بنقص.' },
      { id: '8', labelAr: '8', textAr: 'في 30/8 دفعت المصروفات التالية نقداً: 300 دينار أجرة المكتب، 200 دينار راتب موظف، 40 دينار كهرباء.', changes: { cash: -540, expense: -540 }, explainAr: 'بالجدول بنجمعها 540، بس بقائمة الدخل لازم نفصّلها: إيجار 300، رواتب 200، كهرباء 40.' },
    ],
    statements: [
      {
        id: 'is',
        titleAr: 'قائمة الدخل عن الفترة المنتهية في 31/8/2022',
        fields: [
          { id: 'rev', labelAr: 'إيراد الخدمات', expected: 1300, whyAr: '600 نقداً + 700 على الحساب.' },
          { id: 'rent', labelAr: 'م. إيجار المكتب', expected: 300, indent: 1, whyAr: 'المصاريف بتتفصّل بالقائمة، ممنوع نكتب مجموعها كامل.' },
          { id: 'sal', labelAr: 'م. رواتب', expected: 200, indent: 1 },
          { id: 'elec', labelAr: 'م. كهرباء', expected: 40, indent: 1 },
          { id: 'texp', labelAr: 'مجموع المصاريف', expected: 540, total: true },
          { id: 'ni', labelAr: 'صافي الدخل', expected: 760, total: true, whyAr: 'الإيرادات − المصاريف.' },
        ],
      },
      {
        id: 'eq',
        titleAr: 'قائمة التغير في حقوق الملكية',
        fields: [
          { id: 'cap0', labelAr: 'رأس المال في بداية المدة', expected: 6000 },
          { id: 'ni', labelAr: '+ صافي الدخل', expected: 760, whyAr: 'من قائمة الدخل.' },
          { id: 'drw', labelAr: '− المسحوبات الشخصية', expected: 200 },
          { id: 'cap1', labelAr: 'رأس المال في نهاية المدة', expected: 6560, total: true, whyAr: '6000 + 760 − 200.' },
        ],
      },
      {
        id: 'sfp',
        titleAr: 'قائمة المركز المالي كما هي في 31/8/2022',
        fields: [
          { id: 'cash', labelAr: 'النقدية في الصندوق', expected: 4460, whyAr: 'رصيد عمود الصندوق بالجدول.' },
          { id: 'ar', labelAr: 'ذمم مدينة', expected: 700 },
          { id: 'comp', labelAr: 'أجهزة حاسوب', expected: 1000 },
          { id: 'furn', labelAr: 'أثاث', expected: 1200 },
          { id: 'ta', labelAr: 'إجمالي الأصول', expected: 7360, total: true },
          { id: 'np', labelAr: 'أوراق دفع', expected: 800, whyAr: '1200 − 400 اللي انسددت.' },
          { id: 'cap', labelAr: 'رأس المال', expected: 6560, whyAr: 'رأس المال آخر المدة من قائمة حقوق الملكية.' },
          { id: 'tle', labelAr: 'إجمالي الالتزامات وحقوق الملكية', expected: 7360, total: true },
        ],
      },
    ],
  },
  {
    id: 'waqe',
    titleAr: 'شركة تكنولوجيا الواقع',
    subtitleAr: 'حسام ومحمد · 9 عمليات · كانون الثاني 2022',
    introAr:
      'في 1/1/2022 استثمر حسام ومحمد مبلغ 15000 دينار نقداً لإنشاء شركة برمجة باسم شركة تكنولوجيا الواقع. والعمليات التالية تمت خلال شهر كانون الثاني 2022.',
    columns: [
      col('cash', 'النقدية في الصندوق', 'asset'),
      col('computers', 'أجهزة حاسوب', 'asset'),
      col('stationery', 'قرطاسية', 'asset'),
      col('receivables', 'ذمم مدينة', 'asset'),
      col('payables', 'ذمم دائنة', 'liability'),
      col('capital', 'رأس المال', 'capital'),
      col('revenue', '+الإيرادات', 'revenue'),
      col('expense', '−المصروفات', 'expense'),
      col('drawings', '−مسحوبات شخصية', 'drawings'),
    ],
    rows: [
      { id: '0', labelAr: 'الاستثمار', textAr: 'استثمر حسام ومحمد 15000 دينار نقداً.', changes: { cash: 15000, capital: 15000 }, explainAr: 'الصندوق يزيد ورأس المال يزيد.' },
      { id: '1', labelAr: '1', textAr: 'اشترت الشركة أجهزة كمبيوتر بمبلغ 7000 دينار نقداً.', changes: { computers: 7000, cash: -7000 }, explainAr: 'أصل مقابل أصل.' },
      { id: '2', labelAr: '2', textAr: 'اشترت الشركة قرطاسية بمبلغ 1600 دينار من محلات النعمان على الحساب.', changes: { stationery: 1600, payables: 1600 }, explainAr: 'شراء على الحساب = ذمم دائنة.' },
      { id: '3', labelAr: '3', textAr: 'استلمت الشركة مبلغ 1200 دينار نقداً مقابل تقديم خدمات برمجية.', changes: { cash: 1200, revenue: 1200 }, explainAr: 'تقديم خدمات = إيرادات.' },
      { id: '4', labelAr: '4', textAr: 'استلمت الشركة فاتورة بمبلغ 250 دينار بدل إعلانات في صحيفة الرأي لم تسدد بعد.', changes: { payables: 250, expense: -250 }, explainAr: 'حصلنا على خدمة إعلان على الحساب: مصروف بزيد والتزام بزيد، والصندوق ما تحرك.' },
      { id: '5', labelAr: '5', textAr: 'قدمت الشركة خدمات برمجية للعميل هشام بقيمة 3500 دينار، حصلت 1500 نقداً والباقي على الحساب.', changes: { cash: 1500, receivables: 2000, revenue: 3500 }, explainAr: 'الإيراد كامل 3500، منه 1500 صندوق و2000 ذمم مدينة.' },
      { id: '6', labelAr: '6', textAr: 'دفعت الشركة 600 دينار مصروف إيجار و900 مصروف رواتب و200 مياه وكهرباء، جميعها سُددت نقداً.', changes: { cash: -1700, expense: -1700 }, explainAr: 'بالجدول 1700، وبقائمة الدخل بتتفصّل.' },
      { id: '7', labelAr: '7', textAr: 'سددت الشركة مبلغ 250 دينار إلى صحيفة الرأي نقداً.', changes: { cash: -250, payables: -250 }, explainAr: 'سداد التزام: الذمم الدائنة بتنقص، وما في مصروف جديد.' },
      { id: '8', labelAr: '8', textAr: 'حصلت الشركة مبلغ 600 دينار من العميل هشام نقداً.', changes: { cash: 600, receivables: -600 }, explainAr: 'تحصيل من عميل مش إيراد جديد: أصل مقابل أصل.' },
      { id: '9', labelAr: '9', textAr: 'سحب حسام مبلغ 1300 دينار نقداً لاستخدامه الشخصي.', changes: { cash: -1300, drawings: -1300 }, explainAr: 'استخدام شخصي = مسحوبات.' },
    ],
    statements: [
      {
        id: 'is',
        titleAr: 'قائمة الدخل عن الفترة المنتهية في 31/1/2022',
        fields: [
          { id: 'rev', labelAr: 'إيراد الخدمات', expected: 4700, whyAr: '1200 + 3500.' },
          { id: 'adv', labelAr: 'م. إعلانات', expected: 250, indent: 1, whyAr: 'المصاريف بتتفصّل، ومصروف الإعلان انسجل لما استلمنا الفاتورة.' },
          { id: 'rent', labelAr: 'م. إيجار', expected: 600, indent: 1 },
          { id: 'sal', labelAr: 'م. رواتب', expected: 900, indent: 1 },
          { id: 'util', labelAr: 'م. مياه وكهرباء', expected: 200, indent: 1 },
          { id: 'texp', labelAr: 'مجموع المصاريف', expected: 1950, total: true },
          { id: 'ni', labelAr: 'صافي الدخل', expected: 2750, total: true },
        ],
      },
      {
        id: 'eq',
        titleAr: 'قائمة التغير في حقوق الملكية',
        fields: [
          { id: 'cap0', labelAr: 'رأس المال في بداية المدة', expected: 15000 },
          { id: 'ni', labelAr: '+ صافي الدخل', expected: 2750 },
          { id: 'drw', labelAr: '− المسحوبات الشخصية', expected: 1300 },
          { id: 'cap1', labelAr: 'رأس المال في نهاية المدة', expected: 16450, total: true },
        ],
      },
      {
        id: 'sfp',
        titleAr: 'قائمة المركز المالي كما هي في 31/1/2022',
        fields: [
          { id: 'cash', labelAr: 'نقدية في الصندوق', expected: 8050 },
          { id: 'ar', labelAr: 'ذمم مدينة', expected: 1400, whyAr: '2000 − 600 اللي حصّلناها من هشام.' },
          { id: 'stat', labelAr: 'قرطاسية', expected: 1600 },
          { id: 'comp', labelAr: 'أجهزة حاسوب', expected: 7000 },
          { id: 'ta', labelAr: 'إجمالي الأصول', expected: 18050, total: true },
          { id: 'ap', labelAr: 'ذمم دائنة', expected: 1600, whyAr: '1600 + 250 − 250.' },
          { id: 'cap', labelAr: 'رأس المال', expected: 16450 },
          { id: 'tle', labelAr: 'إجمالي الالتزامات وحقوق الملكية', expected: 18050, total: true },
        ],
      },
    ],
  },
  {
    id: 'handasia',
    titleAr: 'شركة الاستشارات الهندسية والمعمارية',
    subtitleAr: 'أحمد · 6 عمليات · كانون الثاني 2022',
    introAr:
      'استثمر أحمد مبلغ 8000 دينار لافتتاح شركته الخاصة بالاستشارات الهندسية والمعمارية، بأن أودع 2000 دينار في خزينة المشروع والباقي في البنك. والعمليات التالية تمت خلال الشهر الأول لعام 2022.',
    columns: [
      col('cash', 'النقدية في الصندوق', 'asset'),
      col('bank', 'نقدية في البنك', 'asset'),
      col('furniture', 'أثاث', 'asset'),
      col('equipment', 'أجهزة ومعدات', 'asset'),
      col('receivables', 'ذمم مدينة', 'asset'),
      col('payables', 'ذمم دائنة', 'liability'),
      col('capital', 'رأس المال', 'capital'),
      col('revenue', '+الإيراد', 'revenue'),
      col('expense', '−المصروف', 'expense'),
      col('drawings', '−المسحوبات الشخصية', 'drawings'),
    ],
    rows: [
      { id: '0', labelAr: 'الاستثمار', textAr: 'أودع أحمد 2000 دينار في خزينة المشروع و6000 في البنك.', changes: { cash: 2000, bank: 6000, capital: 8000 }, explainAr: 'خزينة المشروع = الصندوق، والباقي بالبنك. رأس المال 8000.' },
      { id: '1', labelAr: '1', textAr: 'اشترت الشركة أثاثاً بقيمة 500 دينار بشيك على البنك.', changes: { furniture: 500, bank: -500 }, explainAr: 'بشيك = البنك.' },
      { id: '2', labelAr: '2', textAr: 'اشترت الشركة أجهزة ومعدات متقدمة بمبلغ 2500 دينار بشيك على البنك.', changes: { equipment: 2500, bank: -2500 }, explainAr: 'بشيك = البنك.' },
      { id: '3', labelAr: '3', textAr: 'قدمت الشركة خدمات للعميل موسى بقيمة 3000 دينار وحصلت منه شيكاً بالمبلغ.', changes: { bank: 3000, revenue: 3000 }, explainAr: 'الشيك بنودعه بالبنك، والخدمة إيراد.' },
      { id: '4', labelAr: '4', textAr: 'دفعت الشركة مصاريف إيجار 200 دينار ومصاريف كهرباء 100 دينار، جميعها نقداً.', changes: { cash: -300, expense: -300 }, explainAr: 'نقداً = الصندوق، والمصاريف بتتفصّل بقائمة الدخل.' },
      { id: '5', labelAr: '5', textAr: 'قدمت الشركة خدمة للعميل زيد بقيمة 1000 دينار لم تقبض بعد.', changes: { receivables: 1000, revenue: 1000 }, explainAr: 'لم تقبض = ذمم مدينة.' },
      { id: '6', labelAr: '6', textAr: 'اشترت الشركة أجهزة ومعدات بقيمة 600 دينار من محلات سندس على الحساب.', changes: { equipment: 600, payables: 600 }, explainAr: 'على الحساب = ذمم دائنة.' },
    ],
    statements: [
      {
        id: 'is',
        titleAr: 'قائمة الدخل عن الفترة المنتهية في 31/1/2022',
        fields: [
          { id: 'rev', labelAr: 'إيراد الخدمات', expected: 4000, whyAr: '3000 من موسى + 1000 من زيد.' },
          { id: 'rent', labelAr: 'م. إيجار', expected: 200, indent: 1 },
          { id: 'elec', labelAr: 'م. كهرباء', expected: 100, indent: 1 },
          { id: 'texp', labelAr: 'مجموع المصاريف', expected: 300, total: true },
          { id: 'ni', labelAr: 'صافي الدخل', expected: 3700, total: true },
        ],
      },
      {
        id: 'eq',
        titleAr: 'قائمة التغير في حقوق الملكية',
        fields: [
          { id: 'cap0', labelAr: 'رأس المال في بداية المدة', expected: 8000 },
          { id: 'ni', labelAr: '+ صافي الدخل', expected: 3700 },
          { id: 'drw', labelAr: '− المسحوبات الشخصية', expected: 0, whyAr: 'ما في مسحوبات بهالسؤال: اكتب 0 أو اتركها فاضية.' },
          { id: 'cap1', labelAr: 'رأس المال في نهاية المدة', expected: 11700, total: true },
        ],
      },
      {
        id: 'sfp',
        titleAr: 'قائمة المركز المالي كما هي في 31/1/2022',
        fields: [
          { id: 'cash', labelAr: 'نقدية في الصندوق', expected: 1700 },
          { id: 'bank', labelAr: 'نقدية في البنك', expected: 6000 },
          { id: 'ar', labelAr: 'ذمم مدينة', expected: 1000, whyAr: 'خدمة زيد اللي لسا ما انقبضت.' },
          { id: 'furn', labelAr: 'أثاث', expected: 500 },
          { id: 'eqp', labelAr: 'أجهزة ومعدات', expected: 3100, whyAr: '2500 + 600.' },
          { id: 'ta', labelAr: 'إجمالي الأصول', expected: 12300, total: true },
          { id: 'ap', labelAr: 'ذمم دائنة', expected: 600 },
          { id: 'cap', labelAr: 'رأس المال', expected: 11700 },
          { id: 'tle', labelAr: 'إجمالي الالتزامات وحقوق الملكية', expected: 12300, total: true },
        ],
      },
    ],
    notesAr: [
      'تصحيح من الحل: قائمة المركز المالي بملف الأمثلة كاتبة «قرطاسية 1600» بالغلط (منقولة من السؤال الثاني). الصح «ذمم مدينة 1000»، والمجموع 12300 ما بتغير.',
    ],
  },
];

// ============================================================ stage 3

export interface AnalysisRow {
  id: string;
  date: string;
  textAr: string;
  /** null = not a financial transaction (no entry) */
  sides: AnalysisSide[] | null;
}

export const UFUQ = {
  titleAr: 'منشأة الأفق للخدمات المحاسبية',
  introAr:
    'في 1/1/2026 قام أحمد بتأسيس منشأة الأفق للخدمات المحاسبية، وخلال شهر كانون الثاني 2026 قامت المنشأة بالعمليات المالية التالية.',
  analysis: [
    { id: '1', date: '1/1', textAr: 'استثمر صاحب المنشأة مبلغ 30,000 دينار نقداً كرأس مال للمنشأة.', sides: [{ accountId: 'cash', change: 'inc', side: 'debit' }, { accountId: 'capital', change: 'inc', side: 'credit' }] },
    { id: '2', date: '1/3', textAr: 'اشترت المنشأة أثاثاً للمكتب بقيمة 6,000 دينار نقداً.', sides: [{ accountId: 'furniture', change: 'inc', side: 'debit' }, { accountId: 'cash', change: 'dec', side: 'credit' }] },
    { id: '3', date: '1/5', textAr: 'اشترت المنشأة أجهزة حاسوب بقيمة 4,000 دينار على الحساب.', sides: [{ accountId: 'computers', change: 'inc', side: 'debit' }, { accountId: 'payables', change: 'inc', side: 'credit' }] },
    { id: '4', date: '1/7', textAr: 'اشترت المنشأة قرطاسية ولوازم مكتبية بقيمة 1,500 دينار نقداً.', sides: [{ accountId: 'stationery', change: 'inc', side: 'debit' }, { accountId: 'cash', change: 'dec', side: 'credit' }] },
    { id: '5', date: '1/10', textAr: 'قدمت المنشأة خدمات محاسبية وحصلت مقابلها 5,000 دينار نقداً.', sides: [{ accountId: 'cash', change: 'inc', side: 'debit' }, { accountId: 'service_revenue', change: 'inc', side: 'credit' }] },
    { id: '6', date: '1/15', textAr: 'قدمت المنشأة خدمات محاسبية بقيمة 3,000 دينار على الحساب.', sides: [{ accountId: 'receivables', change: 'inc', side: 'debit' }, { accountId: 'service_revenue', change: 'inc', side: 'credit' }] },
    { id: '7', date: '1/18', textAr: 'دفعت المنشأة إيجار المكتب بمبلغ 1,200 دينار نقداً.', sides: [{ accountId: 'rent_expense', change: 'inc', side: 'debit' }, { accountId: 'cash', change: 'dec', side: 'credit' }] },
    { id: '8', date: '1/22', textAr: 'دفعت المنشأة رواتب الموظفين بمبلغ 1,800 دينار نقداً.', sides: [{ accountId: 'salaries_expense', change: 'inc', side: 'debit' }, { accountId: 'cash', change: 'dec', side: 'credit' }] },
    { id: '9', date: '1/25', textAr: 'حصلت المنشأة 2,000 دينار نقداً من أحد العملاء مقابل جزء من المبالغ المستحقة عليه.', sides: [{ accountId: 'cash', change: 'inc', side: 'debit' }, { accountId: 'receivables', change: 'dec', side: 'credit' }] },
    { id: '10', date: '1/28', textAr: 'وقّعت المنشأة عقداً لتقديم خدمات محاسبية خلال الشهر القادم بقيمة 7,000 دينار، ولم تقدم الخدمة أو تستلم أي مبلغ حتى تاريخ العقد.', sides: null },
  ] as AnalysisRow[],
  journal: [
    { id: '1', date: '1/1', textAr: 'استثمر صاحب المنشأة 30,000 دينار نقداً كرأس مال.', lines: [D('cash', 30000), C('capital', 30000)], explainAr: 'النقدية أصل زاد → مدين. رأس المال حقوق ملكية زادت → دائن.' },
    { id: '2', date: '1/3', textAr: 'شراء أثاث للمكتب بـ 6,000 دينار نقداً.', lines: [D('furniture', 6000), C('cash', 6000)], explainAr: 'الأثاث أصل زاد → مدين. النقدية أصل نقص → دائن.' },
    { id: '3', date: '1/5', textAr: 'شراء أجهزة حاسوب بـ 4,000 دينار على الحساب.', lines: [D('computers', 4000), C('payables', 4000)], explainAr: 'على الحساب = ذمم دائنة، التزام زاد → دائن.' },
    { id: '4', date: '1/7', textAr: 'شراء قرطاسية ولوازم مكتبية بـ 1,500 دينار نقداً.', lines: [D('stationery', 1500), C('cash', 1500)], explainAr: 'القرطاسية أصل لأنها لسا ما استُهلكت.' },
    { id: '5', date: '1/10', textAr: 'تقديم خدمات محاسبية وتحصيل 5,000 دينار نقداً.', lines: [D('cash', 5000), C('service_revenue', 5000)], explainAr: 'إيراد الخدمات طبيعته دائنة ويزيد بالدائن.' },
    { id: '6', date: '1/15', textAr: 'تقديم خدمات محاسبية بـ 3,000 دينار على الحساب.', lines: [D('receivables', 3000), C('service_revenue', 3000)], explainAr: 'الإيراد تحقق لأن الخدمة قُدّمت، والمبلغ صار على العميل = ذمم مدينة.' },
    { id: '7', date: '1/18', textAr: 'دفع إيجار المكتب 1,200 دينار نقداً.', lines: [D('rent_expense', 1200), C('cash', 1200)], explainAr: 'المصروفات طبيعتها مدينة وتزيد بالمدين.' },
    { id: '8', date: '1/22', textAr: 'دفع رواتب الموظفين 1,800 دينار نقداً.', lines: [D('salaries_expense', 1800), C('cash', 1800)], explainAr: 'مصروف الرواتب زاد → مدين.' },
    { id: '9', date: '1/25', textAr: 'تحصيل 2,000 دينار نقداً من أحد العملاء.', lines: [D('cash', 2000), C('receivables', 2000)], explainAr: 'تحصيل ذمة مش إيراد جديد: الذمم المدينة بتنقص → دائن.' },
  ] as JournalTask[],
  /** order of the instructor's trial balance */
  tbOrder: ['cash', 'receivables', 'furniture', 'computers', 'stationery', 'rent_expense', 'salaries_expense', 'capital', 'payables', 'service_revenue'],
  incomeStatement: [
    { id: 'rev', labelAr: 'إيراد الخدمات', expected: 8000, whyAr: '5,000 نقداً + 3,000 على الحساب. العقد رقم 10 مش إيراد.' },
    { id: 'rent', labelAr: 'مصروف الإيجار', expected: 1200, indent: 1 },
    { id: 'sal', labelAr: 'مصروف الرواتب', expected: 1800, indent: 1 },
    { id: 'texp', labelAr: 'مجموع المصروفات', expected: 3000, total: true },
    { id: 'ni', labelAr: 'صافي الدخل', expected: 5000, total: true },
  ] as Field[],
  equityStatement: [
    { id: 'cap0', labelAr: 'رأس المال في بداية الفترة', expected: 30000 },
    { id: 'ni', labelAr: 'إضافة: صافي الدخل', expected: 5000 },
    { id: 'drw', labelAr: '(−) المسحوبات', expected: 0, whyAr: 'ما في مسحوبات: اكتب 0 أو اتركها فاضية.' },
    { id: 'cap1', labelAr: 'رأس المال في نهاية الفترة', expected: 35000, total: true },
  ] as Field[],
  positionStatement: [
    { id: 'cash', labelAr: 'النقدية', expected: 26500, indent: 1 },
    { id: 'ar', labelAr: 'الذمم المدينة', expected: 1000, indent: 1 },
    { id: 'stat', labelAr: 'القرطاسية', expected: 1500, indent: 1 },
    { id: 'tca', labelAr: 'مجموع الأصول المتداولة', expected: 29000, total: true, whyAr: '26,500 + 1,000 + 1,500 = 29,000.' },
    { id: 'furn', labelAr: 'الأثاث', expected: 6000, indent: 1 },
    { id: 'comp', labelAr: 'أجهزة الحاسوب', expected: 4000, indent: 1 },
    { id: 'tnca', labelAr: 'مجموع الأصول غير المتداولة', expected: 10000, total: true },
    { id: 'ta', labelAr: 'مجموع الأصول', expected: 39000, total: true },
    { id: 'ap', labelAr: 'الذمم الدائنة', expected: 4000, indent: 1 },
    { id: 'tl', labelAr: 'مجموع الالتزامات', expected: 4000, total: true },
    { id: 'cap', labelAr: 'رأس المال نهاية الفترة', expected: 35000, indent: 1, whyAr: 'من قائمة التغيرات في حقوق الملكية.' },
    { id: 'te', labelAr: 'مجموع حقوق الملكية', expected: 35000, total: true },
    { id: 'tle', labelAr: 'مجموع الالتزامات وحقوق الملكية', expected: 39000, total: true },
  ] as Field[],
  notesAr: [
    'تصحيح من الحل: ملف الحل كاتب «مجموع الأصول المتداولة 27,500»، والصح 29,000 (26,500 + 1,000 + 1,500). مجموع الأصول 39,000 صحيح.',
  ],
};

// ============================================================ stage 4

export interface CompoundExercise {
  id: string;
  titleAr: string;
  introAr: string;
  tasks: JournalTask[];
  /** accounts to post and balance as T-accounts, in the doctor's order */
  ledgerAccounts: string[];
  /** trial balance by balances (null = not asked in this exercise) */
  tbOrder: string[] | null;
  notesAr?: string[];
}

export const COMPOUND: CompoundExercise[] = [
  {
    id: 'ch3-ex2',
    titleAr: 'التمرين الثاني',
    introAr: 'سجّل قيود اليومية خلال شهر كانون الثاني، بعدين رحّل حساب الصندوق ورصّده.',
    tasks: [
      { id: '1', date: '1/1', textAr: 'استثمر المالك 50,000 دينار نقداً في المنشأة.', lines: [D('cash', 50000), C('capital', 50000)], explainAr: 'من ح/ الصندوق إلى ح/ رأس المال.' },
      { id: '2', date: '1/5', textAr: 'شراء قرطاسية بمبلغ 450 دينار نقداً.', lines: [D('stationery', 450), C('cash', 450)], explainAr: 'من ح/ القرطاسية إلى ح/ الصندوق.' },
      { id: '3', date: '1/12', textAr: 'شراء سيارة للمنشأة بمبلغ 9,300 دينار: دفعت 6,500 نقداً والباقي على الحساب.', lines: [D('vehicles', 9300), C('cash', 6500), C('payables', 2800)], explainAr: 'قيد مركب «إلى مذكورين»: طرف مدين واحد (السيارة 9,300) وطرفين دائنين (الصندوق 6,500 والذمم الدائنة 2,800).' },
      { id: '4', date: '1/17', textAr: 'تقديم خدمات وقبض 2,800 دينار نقداً.', lines: [D('cash', 2800), C('service_revenue', 2800)], explainAr: 'من ح/ الصندوق إلى ح/ الإيرادات.' },
      { id: '5', date: '1/28', textAr: 'دفع إيجار 200 دينار ورواتب 430 دينار نقداً.', lines: [D('rent_expense', 200), D('salaries_expense', 430), C('cash', 630)], explainAr: 'قيد مركب «من مذكورين»: طرفين مدينين (الإيجار 200 والرواتب 430) مقابل الصندوق 630.' },
      { id: '6', date: '1/29', textAr: 'سحب المالك 1,350 دينار نقداً لاستخدامه الشخصي.', lines: [D('drawings', 1350), C('cash', 1350)], explainAr: 'من ح/ المسحوبات الشخصية إلى ح/ الصندوق.' },
    ],
    ledgerAccounts: ['cash'],
    tbOrder: null,
    notesAr: [
      'نص العمليات مكتوب من حل الدكتور. حدث 1/2 بالحل «لا يوجد عملية مالية» فما إله قيد.',
    ],
  },
  {
    id: 'ch3-ex3',
    titleAr: 'التمرين الثالث',
    introAr: 'سجّل القيود، رحّلها لحسابات الأستاذ على شكل حرف T ورصّدها، بعدين حضّر ميزان المراجعة بالأرصدة.',
    tasks: [
      { id: '1', date: '1/2', textAr: 'استثمر المالك 20,000 دينار نقداً في المنشأة.', lines: [D('cash', 20000), C('capital', 20000)], explainAr: 'من ح/ الصندوق إلى ح/ رأس المال.' },
      { id: '2', date: '1/5', textAr: 'شراء معدات بمبلغ 3,000 دينار: دفعت 2,000 نقداً والباقي على حساب شركة المعدات الأردنية.', lines: [D('equipment', 3000), C('cash', 2000), C('payables', 1000)], explainAr: 'من ح/ معدات إلى مذكورين: ح/ الصندوق 2,000 وح/ الذمم الدائنة (شركة المعدات الأردنية) 1,000.' },
      { id: '3', date: '1/8', textAr: 'دفع مصروف دعاية وإعلان 400 دينار نقداً.', lines: [D('advertising_expense', 400), C('cash', 400)], explainAr: 'من ح/ مصروف دعاية وإعلان إلى ح/ الصندوق.' },
      { id: '4', date: '1/12', textAr: 'تقديم خدمات للعميل سمير بقيمة 3,500 دينار: قبضت 2,500 نقداً والباقي على الحساب.', lines: [D('cash', 2500), D('receivables', 1000), C('service_revenue', 3500)], explainAr: 'من مذكورين: ح/ الصندوق 2,500 وح/ الذمم المدينة (سمير) 1,000، إلى ح/ إيراد خدمات 3,500.' },
      { id: '5', date: '1/15', textAr: 'شراء سيارة بمبلغ 8,000 دينار من معرض الأردن: دفعت 6,000 نقداً والباقي على الحساب.', lines: [D('vehicles', 8000), C('cash', 6000), C('payables', 2000)], explainAr: 'من ح/ سيارة إلى مذكورين: ح/ الصندوق 6,000 وح/ الذمم الدائنة (معرض الأردن) 2,000.' },
      { id: '6', date: '1/31', textAr: 'دفع رواتب 500 دينار نقداً.', lines: [D('salaries_expense', 500), C('cash', 500)], explainAr: 'من ح/ مصروف رواتب إلى ح/ الصندوق.' },
    ],
    ledgerAccounts: ['cash', 'capital', 'equipment', 'payables', 'advertising_expense', 'receivables', 'service_revenue', 'vehicles', 'salaries_expense'],
    tbOrder: ['cash', 'equipment', 'receivables', 'advertising_expense', 'vehicles', 'salaries_expense', 'capital', 'payables', 'service_revenue'],
    notesAr: ['نص العمليات مكتوب من حل الدكتور (القيود والترحيل وميزان المراجعة).'],
  },
];
