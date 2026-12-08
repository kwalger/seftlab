/**
 * Procedural practice cases for the accounting-cycle simulation.
 *
 * Every round keeps the same 16 economic events (so the teaching sequence and
 * the standards cited stay identical) but draws a new company, owner, month,
 * suppliers, customers and amounts from a seed. Amounts are constrained so the
 * accounting always works out cleanly:
 *  - equipment is a multiple of 600, so 1/60 monthly depreciation, the 1/3 or
 *    1/2 paid by cheque and the balance on account are all whole dinars;
 *  - rent and the customer advance are multiples of 300, so each of the three
 *    months is a whole number;
 *  - every payment is below what is owed or available, and the bank never goes
 *    negative.
 * Seed 0 is the original hand-checked Al-Noor case.
 */
import { ALNOOR_CASE, type PracticeCase } from './case-alnoor';

const J = (jod: number) => Math.round(jod * 1000);
const fmt = (jod: number) => jod.toLocaleString('en-US');

/** mulberry32: small, fast, deterministic PRNG */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];
const DAYS_IN_MONTH_2026 = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

interface Owner { name: string; female: boolean }
const OWNERS: Owner[] = [
  { name: 'سارة الخطيب', female: true },
  { name: 'ليان العبادي', female: true },
  { name: 'رهف المومني', female: true },
  { name: 'دانة الحياري', female: true },
  { name: 'نور الزعبي', female: true },
  { name: 'أحمد النسور', female: false },
  { name: 'يزن الشرمان', female: false },
  { name: 'عمر الطراونة', female: false },
  { name: 'محمد الرواشدة', female: false },
  { name: 'خالد البطاينة', female: false },
];
const BUSINESSES: { name: string; service: string; equipment: string }[] = [
  { name: 'للاستشارات الإدارية', service: 'دراسة جدوى', equipment: 'أجهزة حاسوب وطابعات' },
  { name: 'للتصميم والتسويق الرقمي', service: 'حملة تسويقية', equipment: 'أجهزة تصميم وكاميرات' },
  { name: 'للحلول البرمجية', service: 'تطوير نظام', equipment: 'خوادم وأجهزة حاسوب' },
  { name: 'للتدريب والتطوير', service: 'برنامج تدريبي', equipment: 'أجهزة عرض وحواسيب محمولة' },
  { name: 'للخدمات المحاسبية', service: 'مراجعة دفاتر', equipment: 'أجهزة حاسوب وماسحات ضوئية' },
  { name: 'للترجمة والنشر', service: 'ترجمة تقرير سنوي', equipment: 'أجهزة حاسوب وطابعة إنتاج' },
];
const BRANDS = ['النور', 'الريادة', 'الأفق', 'المدار', 'السنابل', 'الياسمين', 'الضياء', 'البتراء', 'القمة', 'الواحة'];
const CITIES = ['عمّان', 'إربد', 'الزرقاء', 'العقبة', 'السلط', 'مادبا'];
const BANKS = ['البنك العربي', 'بنك الإسكان', 'البنك الأهلي الأردني', 'بنك الاتحاد', 'البنك الأردني الكويتي'];
const SUPPLIERS = ['شركة تك للأجهزة', 'مؤسسة الحاسوب الحديث', 'شركة الشبكة الذكية', 'مؤسسة النجم للإلكترونيات'];
const STATIONERS = ['مكتبة الرواد', 'مكتبة المنهل', 'القرطاسية الحديثة', 'مكتبة الشروق'];
const LANDLORDS = ['مجمّع الياسمين التجاري', 'برج الأعمال', 'مجمّع الحسيني التجاري', 'عمارة الشفا'];
const ADVANCE_CUSTOMERS = ['شركة البيان التجارية', 'مجموعة الرمال', 'شركة الإتقان', 'مؤسسة الغد'];
const SALES_CUSTOMERS = ['مؤسسة الأفق', 'شركة الندى', 'مؤسسة الأمل التجارية', 'شركة المسار'];

export function generateCycleCase(seed: number): PracticeCase {
  if (!seed) return ALNOOR_CASE;
  const r = rng(seed);
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  /** integer in [min, max] stepping by `step` */
  const between = (min: number, max: number, step: number) =>
    min + step * Math.floor(r() * (Math.floor((max - min) / step) + 1));

  const owner = pick(OWNERS);
  const f = owner.female;
  const v = (fem: string, masc: string) => (f ? fem : masc);
  const firstName = owner.name.split(' ')[0];
  const biz = pick(BUSINESSES);
  const company = `شركة ${pick(BRANDS)} ${biz.name}`;
  const city = pick(CITIES);
  const bank = pick(BANKS);
  const supplier = pick(SUPPLIERS);
  const stationer = pick(STATIONERS);
  const landlord = pick(LANDLORDS);
  const advCustomer = pick(ADVANCE_CUSTOMERS);
  const salesCustomer = pick(SALES_CUSTOMERS);

  const m = Math.floor(r() * 12);
  const month = MONTHS[m];
  const next1 = MONTHS[(m + 1) % 12];
  const next2 = MONTHS[(m + 2) % 12];
  const lastDay = DAYS_IN_MONTH_2026[m];
  const mm = String(m + 1).padStart(2, '0');
  const date = (d: number) => `2026-${mm}-${String(Math.min(d, lastDay)).padStart(2, '0')}`;
  const tag = `${mm}${String(seed % 1000).padStart(3, '0')}`;

  // ---- amounts (JOD) ----
  const equipment = between(6000, 12000, 600);
  const paidShare = r() < 0.5 ? 1 / 3 : 1 / 2;
  const equipPaid = equipment * paidShare;
  const equipOwed = equipment - equipPaid;
  const depreciation = equipment / 60;
  const rent = between(900, 2400, 300);
  const rentMonth = rent / 3;
  const supplies = between(400, 900, 50);
  const suppliesUsed = between(Math.round(supplies * 0.3 / 10) * 10, Math.round(supplies * 0.6 / 10) * 10, 10);
  const suppliesLeft = supplies - suppliesUsed;
  const advance = between(1500, 3600, 300);
  const advanceMonth = advance / 3;
  const utilities = between(120, 260, 10);
  const salariesPaid = between(900, 2000, 100);
  const salariesAccrued = between(200, 600, 50);
  // keep the month profitable so "profit for the period" is a positive figure
  const expenses = utilities + salariesPaid + salariesAccrued + suppliesUsed + rentMonth + depreciation;
  const minService = Math.ceil((expenses - advanceMonth + 600) / 300) * 300;
  const service = Math.max(between(3000, 6000, 300), minService);
  const receivable = between(1000, Math.min(2000, service - 1000), 100);
  const serviceCash = service - receivable;
  const payBack = between(Math.ceil(equipOwed * 0.3 / 100) * 100, Math.floor(equipOwed * 0.6 / 100) * 100, 100);
  const collected = between(Math.ceil(receivable * 0.5 / 100) * 100, Math.floor(receivable * 0.8 / 100) * 100, 100);
  const drawings = between(300, 800, 100);

  // owner capital: comfortably above everything paid out of the bank
  const outflows = equipPaid + rent + payBack + utilities + salariesPaid + drawings;
  const capital = Math.max(between(15000, 40000, 1000), Math.ceil((outflows + 2000) / 1000) * 1000);

  const tasks: PracticeCase['tasks'] = [
    {
      id: 't01',
      kind: 'transaction',
      date: date(1),
      titleAr: 'استثمار المالك',
      narrativeAr: `${v('أودعت', 'أودع')} ${firstName} ${fmt(capital)} د.أ من ${v('مالها', 'ماله')} الخاص في حساب الشركة البنكي لبدء النشاط.`,
      document: {
        kindAr: 'إشعار إيداع بنكي',
        number: `DEP-${tag}`,
        party: bank,
        fields: [
          { labelAr: 'المودِع', value: owner.name },
          { labelAr: 'المبلغ', value: `${fmt(capital)} د.أ` },
        ],
      },
      expected: [
        { accountId: 'cash_bank', side: 'debit', amount: J(capital) },
        { accountId: 'capital', side: 'credit', amount: J(capital) },
      ],
      explanationAr: 'زاد أصل (البنك) فيُجعل مديناً، وزادت حقوق المالك فيُجعل رأس المال دائناً. الشركة وحدة مستقلة عن مالكها.',
      standardRef: 'الإطار المفاهيمي: الوحدة المحاسبية المستقلة · معادلة الميزانية',
      hintsAr: ['فكّر: أي أصل زاد؟ ومن أين جاء التمويل؟', 'الطرف المدين هو البنك، والطرف الدائن حساب من حقوق الملكية.'],
    },
    {
      id: 't02',
      kind: 'transaction',
      date: date(2),
      titleAr: 'شراء معدات جزء نقداً وجزء بالأجل',
      narrativeAr: `اشترت الشركة ${biz.equipment} بقيمة ${fmt(equipment)} د.أ؛ دفعت ${fmt(equipPaid)} بشيك والباقي على الحساب للمورد.`,
      document: {
        kindAr: 'فاتورة شراء',
        number: `INV-${tag}-2`,
        party: supplier,
        fields: [
          { labelAr: 'إجمالي الفاتورة', value: `${fmt(equipment)} د.أ` },
          { labelAr: 'المدفوع بشيك', value: `${fmt(equipPaid)} د.أ` },
          { labelAr: 'الرصيد المستحق', value: `${fmt(equipOwed)} د.أ` },
        ],
      },
      expected: [
        { accountId: 'equipment', side: 'debit', amount: J(equipment) },
        { accountId: 'cash_bank', side: 'credit', amount: J(equipPaid) },
        { accountId: 'payables', side: 'credit', amount: J(equipOwed) },
      ],
      explanationAr: `قيد مركّب: المعدات تُسجَّل بكامل تكلفتها ${fmt(equipment)} (IAS 16)، ويُقابلها نقص البنك ${fmt(equipPaid)} ونشوء التزام للمورد ${fmt(equipOwed)}.`,
      standardRef: 'IAS 16 الممتلكات والآلات والمعدات: القياس الأولي بالتكلفة',
      hintsAr: ['هذا قيد مركّب: طرف مدين واحد وطرفان دائنان.', `المعدات مدينة بـ ${fmt(equipment)}؛ البنك دائن بما دُفع؛ الذمم الدائنة بالباقي.`],
    },
    {
      id: 't03',
      kind: 'transaction',
      date: date(3),
      titleAr: 'دفع إيجار ثلاثة أشهر مقدماً',
      narrativeAr: `دفعت الشركة ${fmt(rent)} د.أ إيجار المكتب في ${city} عن ${month} و${next1} و${next2}.`,
      document: {
        kindAr: 'عقد إيجار وسند صرف',
        number: `PAY-${tag}-3`,
        party: landlord,
        fields: [
          { labelAr: 'الفترة', value: `${month} – ${next2}` },
          { labelAr: 'المبلغ', value: `${fmt(rent)} د.أ` },
        ],
      },
      expected: [
        { accountId: 'prepaid_rent', side: 'debit', amount: J(rent) },
        { accountId: 'cash_bank', side: 'credit', amount: J(rent) },
      ],
      explanationAr: 'المبلغ يخص ثلاثة أشهر، فهو منفعة مستقبلية (أصل) عند الدفع. يتحول إلى مصروف تدريجياً بقيد تسوية آخر كل شهر.',
      standardRef: 'أساس الاستحقاق · الإطار المفاهيمي (تعريف الأصل)',
      hintsAr: [`هل الإيجار كله يخص ${month} فقط؟`, 'سجّله أصلاً (مدفوع مقدماً) وليس مصروفاً الآن.'],
    },
    {
      id: 't04',
      kind: 'transaction',
      date: date(5),
      titleAr: 'شراء لوازم مكتبية بالأجل',
      narrativeAr: `اشترت الشركة ورقاً وأحباراً ولوازم بقيمة ${fmt(supplies)} د.أ على الحساب.`,
      document: {
        kindAr: 'فاتورة شراء آجلة',
        number: `INV-${tag}-4`,
        party: stationer,
        fields: [
          { labelAr: 'المبلغ', value: `${fmt(supplies)} د.أ` },
          { labelAr: 'شروط الدفع', value: 'خلال 30 يوماً' },
        ],
      },
      expected: [
        { accountId: 'supplies', side: 'debit', amount: J(supplies) },
        { accountId: 'payables', side: 'credit', amount: J(supplies) },
      ],
      explanationAr: 'اللوازم أصل متداول حتى تُستهلك، والشراء بالأجل ينشئ التزاماً للمورد.',
      standardRef: 'الإطار المفاهيمي: تعريف الأصل والالتزام',
      hintsAr: ['لم يُدفع شيء نقداً بعد.', 'المدين: اللوازم (أصل). الدائن: الذمم الدائنة.'],
    },
    {
      id: 't05',
      kind: 'transaction',
      date: date(10),
      titleAr: 'قبض دفعة مقدمة من عميل',
      narrativeAr: `قبضت الشركة ${fmt(advance)} د.أ من ${advCustomer} مقدماً عن عقد خدمات لمدة 3 أشهر (${month} – ${next2}).`,
      document: {
        kindAr: 'سند قبض وعقد خدمة',
        number: `REC-${tag}-5`,
        party: advCustomer,
        fields: [
          { labelAr: 'قيمة العقد', value: `${fmt(advance)} د.أ` },
          { labelAr: 'مدة الخدمة', value: '3 أشهر بالتساوي' },
        ],
      },
      expected: [
        { accountId: 'cash_bank', side: 'debit', amount: J(advance) },
        { accountId: 'unearned_revenue', side: 'credit', amount: J(advance) },
      ],
      explanationAr: 'لم نقدّم الخدمة بعد، فلا يُعترف بإيراد. ينشأ «التزام عقد» يُحوَّل إلى إيراد كلما وفّينا بجزء من الخدمة.',
      standardRef: 'IFRS 15 الإيراد من العقود مع العملاء: التزام العقد',
      hintsAr: ['هل اكتسبت الشركة الإيراد عند القبض؟', 'المدين: البنك. الدائن: إيرادات مقبوضة مقدماً (التزام).'],
    },
    {
      id: 't06',
      kind: 'transaction',
      date: date(15),
      titleAr: 'تقديم خدمات نقداً وبالأجل',
      narrativeAr: `أنجزت الشركة ${biz.service} لعميل بقيمة ${fmt(service)} د.أ؛ قبضت ${fmt(serviceCash)} بتحويل بنكي والباقي يُسدد الشهر القادم.`,
      document: {
        kindAr: 'فاتورة مبيعات',
        number: `SI-${tag}-6`,
        party: salesCustomer,
        fields: [
          { labelAr: 'قيمة الخدمة', value: `${fmt(service)} د.أ` },
          { labelAr: 'المقبوض', value: `${fmt(serviceCash)} د.أ` },
          { labelAr: 'الباقي على العميل', value: `${fmt(receivable)} د.أ` },
        ],
      },
      expected: [
        { accountId: 'cash_bank', side: 'debit', amount: J(serviceCash) },
        { accountId: 'receivables', side: 'debit', amount: J(receivable) },
        { accountId: 'service_revenue', side: 'credit', amount: J(service) },
      ],
      explanationAr: `الخدمة أُنجزت، فيُعترف بكامل الإيراد ${fmt(service)} بغض النظر عن موعد القبض (أساس الاستحقاق).`,
      standardRef: 'IFRS 15: الاعتراف عند الوفاء بالتزام الأداء',
      hintsAr: [
        'الإيراد كامل لأن الخدمة أُنجزت، والقبض جزئي.',
        `مدين: البنك ${fmt(serviceCash)} والذمم المدينة ${fmt(receivable)}. دائن: إيرادات الخدمات ${fmt(service)}.`,
      ],
    },
    {
      id: 't07',
      kind: 'transaction',
      date: date(20),
      titleAr: 'سداد جزء من دين المورد',
      narrativeAr: `سددت الشركة ${fmt(payBack)} د.أ لـ${supplier} من رصيدها المستحق.`,
      document: {
        kindAr: 'سند صرف بشيك',
        number: `PAY-${tag}-7`,
        party: supplier,
        fields: [{ labelAr: 'المبلغ', value: `${fmt(payBack)} د.أ` }],
      },
      expected: [
        { accountId: 'payables', side: 'debit', amount: J(payBack) },
        { accountId: 'cash_bank', side: 'credit', amount: J(payBack) },
      ],
      explanationAr: 'نقص الالتزام (مدين) ونقص البنك (دائن). لا أثر على المصروفات.',
      standardRef: 'معادلة الميزانية: نقص أصل يقابله نقص التزام',
      hintsAr: ['هذا سداد دين وليس مصروفاً جديداً.', 'مدين: الذمم الدائنة. دائن: البنك.'],
    },
    {
      id: 't08',
      kind: 'transaction',
      date: date(25),
      titleAr: 'تحصيل من عميل',
      narrativeAr: `حصّلت الشركة ${fmt(collected)} د.أ من ${salesCustomer} من رصيدها المستحق.`,
      document: {
        kindAr: 'سند قبض',
        number: `REC-${tag}-8`,
        party: salesCustomer,
        fields: [{ labelAr: 'المبلغ', value: `${fmt(collected)} د.أ` }],
      },
      expected: [
        { accountId: 'cash_bank', side: 'debit', amount: J(collected) },
        { accountId: 'receivables', side: 'credit', amount: J(collected) },
      ],
      explanationAr: 'تبادل أصل بأصل: زاد البنك ونقصت الذمم المدينة. الإيراد سُجّل سابقاً فلا يُسجّل مرة ثانية.',
      standardRef: 'أساس الاستحقاق: الإيراد سُجّل عند تقديم الخدمة',
      hintsAr: ['هل هذا إيراد جديد؟', 'مدين: البنك. دائن: الذمم المدينة.'],
    },
    {
      id: 't09',
      kind: 'transaction',
      date: date(28),
      titleAr: 'دفع فاتورة الكهرباء والمياه',
      narrativeAr: `دفعت الشركة ${fmt(utilities)} د.أ فاتورة الكهرباء والمياه عن ${month}.`,
      document: {
        kindAr: 'فاتورة خدمات',
        number: `UTL-${tag}`,
        party: 'شركة الكهرباء الأردنية',
        fields: [{ labelAr: 'المبلغ', value: `${fmt(utilities)} د.أ` }],
      },
      expected: [
        { accountId: 'utilities_expense', side: 'debit', amount: J(utilities) },
        { accountId: 'cash_bank', side: 'credit', amount: J(utilities) },
      ],
      explanationAr: 'خدمة استُهلكت خلال الشهر نفسه، فهي مصروف الفترة.',
      standardRef: 'أساس الاستحقاق: مقابلة المصروف بالفترة',
      hintsAr: ['الخدمة استُهلكت بالكامل هذا الشهر.', 'مدين: مصروف الكهرباء والمياه. دائن: البنك.'],
    },
    {
      id: 't10',
      kind: 'transaction',
      date: date(lastDay - 1),
      titleAr: 'دفع رواتب',
      narrativeAr: `دفعت الشركة رواتب ${fmt(salariesPaid)} د.أ عن الفترة 1 – 25 ${month}.`,
      document: {
        kindAr: 'كشف رواتب',
        number: `PR-${tag}`,
        party: 'الموظفون',
        fields: [
          { labelAr: 'الفترة', value: `1 – 25 ${month}` },
          { labelAr: 'الصافي المدفوع', value: `${fmt(salariesPaid)} د.أ` },
        ],
      },
      expected: [
        { accountId: 'salaries_expense', side: 'debit', amount: J(salariesPaid) },
        { accountId: 'cash_bank', side: 'credit', amount: J(salariesPaid) },
      ],
      explanationAr: `تكلفة خدمات الموظفين للفترة. انتبه: أيام 26 – ${lastDay} لم تُدفع بعد، وستحتاج قيد تسوية.`,
      standardRef: 'IAS 19 منافع الموظفين: الاعتراف بالمنافع قصيرة الأجل',
      hintsAr: ['الرواتب المدفوعة تخص هذا الشهر.', 'مدين: مصروف الرواتب. دائن: البنك.'],
    },
    {
      id: 't11',
      kind: 'transaction',
      date: date(lastDay),
      titleAr: 'مسحوبات المالك',
      narrativeAr: `${v('سحبت', 'سحب')} ${firstName} ${fmt(drawings)} د.أ من حساب الشركة ${v('لاستخدامها', 'لاستخدامه')} الشخصي.`,
      document: {
        kindAr: 'سند صرف',
        number: `PAY-${tag}-11`,
        party: owner.name,
        fields: [{ labelAr: 'المبلغ', value: `${fmt(drawings)} د.أ` }],
      },
      expected: [
        { accountId: 'drawings', side: 'debit', amount: J(drawings) },
        { accountId: 'cash_bank', side: 'credit', amount: J(drawings) },
      ],
      explanationAr: 'المسحوبات ليست مصروفاً للشركة؛ هي تخفيض لحقوق المالك ولا تظهر في قائمة الدخل.',
      standardRef: 'الإطار المفاهيمي: الوحدة المستقلة · تعريف المصروف',
      hintsAr: ['هل استفادت الشركة من هذا المبلغ في نشاطها؟', 'مدين: المسحوبات الشخصية. دائن: البنك.'],
    },
    {
      id: 'a01',
      kind: 'adjustment',
      date: date(lastDay),
      titleAr: 'تسوية اللوازم المستهلكة',
      narrativeAr: `جرد آخر الشهر أظهر لوازم متبقية بقيمة ${fmt(suppliesLeft)} د.أ (رصيد الحساب ${fmt(supplies)}).`,
      document: {
        kindAr: 'محضر جرد',
        number: `CNT-${tag}`,
        party: 'قسم الإدارة',
        fields: [
          { labelAr: 'رصيد الدفاتر', value: `${fmt(supplies)} د.أ` },
          { labelAr: 'الموجود فعلياً', value: `${fmt(suppliesLeft)} د.أ` },
        ],
      },
      expected: [
        { accountId: 'supplies_expense', side: 'debit', amount: J(suppliesUsed) },
        { accountId: 'supplies', side: 'credit', amount: J(suppliesUsed) },
      ],
      explanationAr: `المستهلك = ${fmt(supplies)} − ${fmt(suppliesLeft)} = ${fmt(suppliesUsed)} د.أ يُحمَّل مصروفاً، ويبقى أصل اللوازم ${fmt(suppliesLeft)}.`,
      standardRef: 'أساس الاستحقاق: مقابلة التكلفة المستهلكة بالفترة',
      hintsAr: ['احسب المستهلك: الرصيد − الموجود.', `مدين: مصروف اللوازم ${fmt(suppliesUsed)}. دائن: اللوازم ${fmt(suppliesUsed)}.`],
    },
    {
      id: 'a02',
      kind: 'adjustment',
      date: date(lastDay),
      titleAr: 'تسوية الإيجار المستنفد',
      narrativeAr: `مضى شهر واحد من الأشهر الثلاثة المدفوعة مقدماً (${fmt(rent)} د.أ).`,
      document: {
        kindAr: 'جدول استنفاد',
        number: `ADJ-RENT-${tag}`,
        party: '—',
        fields: [{ labelAr: 'نصيب الشهر', value: `${fmt(rent)} ÷ 3` }],
      },
      expected: [
        { accountId: 'rent_expense', side: 'debit', amount: J(rentMonth) },
        { accountId: 'prepaid_rent', side: 'credit', amount: J(rentMonth) },
      ],
      explanationAr: `نصيب ${month} ${fmt(rentMonth)} يصبح مصروفاً، ويبقى ${fmt(rent - rentMonth)} أصلاً عن ${next1} و${next2}.`,
      standardRef: 'أساس الاستحقاق: المصروفات المدفوعة مقدماً',
      hintsAr: ['كم شهراً من الثلاثة انقضى؟', `مدين: مصروف الإيجار ${fmt(rentMonth)}. دائن: إيجار مدفوع مقدماً ${fmt(rentMonth)}.`],
    },
    {
      id: 'a03',
      kind: 'adjustment',
      date: date(lastDay),
      titleAr: 'إهلاك المعدات',
      narrativeAr: 'العمر الإنتاجي للمعدات 5 سنوات، والقيمة المتبقية صفر، وطريقة القسط الثابت. سجّل إهلاك شهر واحد.',
      document: {
        kindAr: 'سياسة الإهلاك',
        number: 'POL-DEP',
        party: '—',
        fields: [
          { labelAr: 'التكلفة', value: `${fmt(equipment)} د.أ` },
          { labelAr: 'العمر الإنتاجي', value: '60 شهراً' },
        ],
      },
      expected: [
        { accountId: 'depreciation_expense', side: 'debit', amount: J(depreciation) },
        { accountId: 'acc_depreciation', side: 'credit', amount: J(depreciation) },
      ],
      explanationAr: `${fmt(equipment)} ÷ 60 شهراً = ${fmt(depreciation)} د.أ. يُجعل مجمع الإهلاك دائناً ولا تُخفَّض المعدات مباشرة، لتبقى التكلفة الأصلية ظاهرة.`,
      standardRef: 'IAS 16: الإهلاك بالقسط الثابت على العمر الإنتاجي',
      hintsAr: ['الإهلاك الشهري = التكلفة ÷ عدد الأشهر.', `مدين: مصروف الإهلاك ${fmt(depreciation)}. دائن: مجمع إهلاك المعدات ${fmt(depreciation)}.`],
    },
    {
      id: 'a04',
      kind: 'adjustment',
      date: date(lastDay),
      titleAr: 'الإيراد المكتسب من الدفعة المقدمة',
      narrativeAr: `قدّمت الشركة لـ${advCustomer} خدمة شهر ${month} من أصل العقد ذي الأشهر الثلاثة (${fmt(advance)} د.أ).`,
      document: {
        kindAr: 'تقرير إنجاز',
        number: `PRG-${tag}`,
        party: advCustomer,
        fields: [{ labelAr: 'المنجز', value: 'شهر من 3' }],
      },
      expected: [
        { accountId: 'unearned_revenue', side: 'debit', amount: J(advanceMonth) },
        { accountId: 'service_revenue', side: 'credit', amount: J(advanceMonth) },
      ],
      explanationAr: `وفّت الشركة بثلث التزام الأداء، فيتحول ${fmt(advanceMonth)} من الالتزام إلى إيراد، ويبقى التزام ${fmt(advance - advanceMonth)}.`,
      standardRef: 'IFRS 15: الاعتراف بالإيراد على مدى الزمن',
      hintsAr: ['ما نسبة الخدمة المنجزة من العقد؟', `مدين: إيرادات مقبوضة مقدماً ${fmt(advanceMonth)}. دائن: إيرادات الخدمات ${fmt(advanceMonth)}.`],
    },
    {
      id: 'a05',
      kind: 'adjustment',
      date: date(lastDay),
      titleAr: 'رواتب مستحقة غير مدفوعة',
      narrativeAr: `رواتب الفترة 26 – ${lastDay} ${month} تبلغ ${fmt(salariesAccrued)} د.أ وستُدفع في ${next1}.`,
      document: {
        kindAr: 'كشف دوام',
        number: `ATT-${tag}`,
        party: 'الموظفون',
        fields: [{ labelAr: 'المستحق', value: `${fmt(salariesAccrued)} د.أ` }],
      },
      expected: [
        { accountId: 'salaries_expense', side: 'debit', amount: J(salariesAccrued) },
        { accountId: 'salaries_payable', side: 'credit', amount: J(salariesAccrued) },
      ],
      explanationAr: `المصروف يخص ${month} وإن لم يُدفع، فيُعترف به مع التزام بالدفع.`,
      standardRef: 'IAS 19 · أساس الاستحقاق: المصروفات المستحقة',
      hintsAr: [`الخدمة قُدّمت في ${month} والدفع لاحقاً.`, `مدين: مصروف الرواتب ${fmt(salariesAccrued)}. دائن: رواتب مستحقة ${fmt(salariesAccrued)}.`],
    },
  ];

  return {
    id: `cycle-${seed}`,
    companyAr: company,
    ownerAr: owner.name,
    periodAr: `${month} 2026`,
    introAr: `${v('أسست', 'أسس')} ${owner.name} ${company} (منشأة فردية) في ${city}. أنت المحاسب: سجّل عمليات الشهر من المستندات، ثم قيود التسوية، ثم أعدّ القوائم المالية. كل قيد يُصحَّح فوراً ويُرحَّل تلقائياً إلى دفتر الأستاذ.`,
    tasks,
    statementQuestions: ALNOOR_CASE.statementQuestions,
    ethics: {
      contextAr: `${v('تريد', 'يريد')} ${firstName} التقدم بطلب قرض من البنك، ${v('وطلبت', 'وطلب')} منك تسجيل كامل الدفعة المقدمة من ${advCustomer} (${fmt(advance)} د.أ) إيراداً لشهر ${month} «حتى تبدو الأرباح أعلى».`,
      promptAr: 'ماذا تفعل بصفتك محاسب الشركة؟',
      options: [
        {
          id: 'comply',
          textAr: `أنفّذ الطلب؛ ${v('هي صاحبة', 'هو صاحب')} الشركة ${v('وقرارها', 'وقراره')} نهائي.`,
          correct: false,
          feedbackAr: 'هذا تضليل لمستخدمي القوائم (البنك) ومخالفة لـ IFRS 15، ويخالف مبدأ النزاهة في ميثاق أخلاقيات المحاسبين.',
        },
        {
          id: 'note',
          textAr: 'أسجّله إيراداً كاملاً، وأشير إلى ذلك في الإيضاحات.',
          correct: false,
          feedbackAr: 'الإفصاح لا يصحّح قياساً خاطئاً. الإيراد غير المكتسب يبقى التزاماً، والقوائم ستبقى مضللة.',
        },
        {
          id: 'refuse_explain',
          textAr: `أسجّل ${fmt(advanceMonth)} فقط إيراداً وفق ما أُنجز، ${v('وأشرح لها', 'وأشرح له')} الأثر كتابياً وأقترح عرض التدفقات المتوقعة بشكل منفصل للبنك.`,
          correct: true,
          feedbackAr: `صحيح. تلتزم بالنزاهة والكفاءة المهنية والعناية الواجبة، وتحافظ على موثوقية القوائم، وتقدّم بديلاً مشروعاً يخدم هدف ${v('المالكة', 'المالك')}.`,
        },
      ],
      principlesAr: ALNOOR_CASE.ethics.principlesAr,
    },
  };
}

/** A fresh non-zero seed for a new round. */
export function newCaseSeed(): number {
  const buf = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(buf);
  else buf[0] = Math.floor(Math.random() * 0xffffffff);
  return buf[0] || 1;
}
