/**
 * Practice set: "Al-Noor Consulting" — one full month (January 2026)
 * of a service business, from owner investment to financial statements.
 *
 * Every expected entry is balanced and cites the standard that drives it.
 * Correct closing figures (verified by hand and by the engine):
 *   Revenue 5,300 · Expenses 2,680 · Profit 2,620
 *   Total assets 28,720 · Liabilities 6,600 · Closing capital 22,120
 */

export interface ExpectedLine {
  accountId: string;
  side: 'debit' | 'credit';
  amount: number; // fils
}

export interface SourceDocument {
  kindAr: string; // e.g. "فاتورة شراء", "إشعار إيداع"
  number: string;
  party: string;
  fields: { labelAr: string; value: string }[];
}

export interface EntryTask {
  id: string;
  kind: 'transaction' | 'adjustment';
  date: string; // ISO
  titleAr: string;
  narrativeAr: string;
  document: SourceDocument;
  expected: ExpectedLine[];
  /** Short reason shown after the entry is accepted. */
  explanationAr: string;
  standardRef: string;
  /** Progressive hints: generic first, then specific. */
  hintsAr: [string, string];
}

export interface StatementQuestion {
  id: 'profit' | 'total_assets' | 'total_liabilities' | 'closing_capital';
  labelAr: string;
  helpAr: string;
}

export interface EthicsOption {
  id: string;
  textAr: string;
  correct: boolean;
  feedbackAr: string;
}

export interface EthicsDilemma {
  promptAr: string;
  contextAr: string;
  options: EthicsOption[];
  principlesAr: string[];
}

export interface PracticeCase {
  id: string;
  companyAr: string;
  ownerAr: string;
  periodAr: string;
  introAr: string;
  tasks: EntryTask[];
  statementQuestions: StatementQuestion[];
  ethics: EthicsDilemma;
}

const J = (jod: number) => Math.round(jod * 1000);

export const ALNOOR_CASE: PracticeCase = {
  id: 'alnoor-consulting-2026-01',
  companyAr: 'شركة النور للاستشارات',
  ownerAr: 'سارة الخطيب',
  periodAr: 'كانون الثاني 2026',
  introAr:
    'أسست سارة الخطيب شركة النور للاستشارات (منشأة فردية) في عمّان. أنت المحاسب: سجّل عمليات الشهر من المستندات، ثم قيود التسوية، ثم أعدّ القوائم المالية. كل قيد يُصحَّح فوراً ويُرحَّل تلقائياً إلى دفتر الأستاذ.',
  tasks: [
    {
      id: 't01',
      kind: 'transaction',
      date: '2026-01-01',
      titleAr: 'استثمار المالك',
      narrativeAr: 'أودعت سارة 20,000 د.أ من مالها الخاص في حساب الشركة البنكي لبدء النشاط.',
      document: {
        kindAr: 'إشعار إيداع بنكي',
        number: 'DEP-0001',
        party: 'البنك العربي',
        fields: [
          { labelAr: 'المودِع', value: 'سارة الخطيب' },
          { labelAr: 'المبلغ', value: '20,000 د.أ' },
        ],
      },
      expected: [
        { accountId: 'cash_bank', side: 'debit', amount: J(20000) },
        { accountId: 'capital', side: 'credit', amount: J(20000) },
      ],
      explanationAr:
        'زاد أصل (البنك) فيُجعل مديناً، وزادت حقوق المالك فيُجعل رأس المال دائناً. الشركة وحدة مستقلة عن مالكها.',
      standardRef: 'الإطار المفاهيمي: الوحدة المحاسبية المستقلة · معادلة الميزانية',
      hintsAr: [
        'فكّر: أي أصل زاد؟ ومن أين جاء التمويل؟',
        'الطرف المدين هو البنك، والطرف الدائن حساب من حقوق الملكية.',
      ],
    },
    {
      id: 't02',
      kind: 'transaction',
      date: '2026-01-02',
      titleAr: 'شراء معدات جزء نقداً وجزء بالأجل',
      narrativeAr: 'اشترت الشركة أجهزة حاسوب وطابعات بقيمة 9,000 د.أ؛ دفعت 3,000 بشيك والباقي على الحساب للمورد.',
      document: {
        kindAr: 'فاتورة شراء',
        number: 'INV-TEC-118',
        party: 'شركة تك للأجهزة',
        fields: [
          { labelAr: 'إجمالي الفاتورة', value: '9,000 د.أ' },
          { labelAr: 'المدفوع بشيك', value: '3,000 د.أ' },
          { labelAr: 'الرصيد المستحق', value: '6,000 د.أ' },
        ],
      },
      expected: [
        { accountId: 'equipment', side: 'debit', amount: J(9000) },
        { accountId: 'cash_bank', side: 'credit', amount: J(3000) },
        { accountId: 'payables', side: 'credit', amount: J(6000) },
      ],
      explanationAr:
        'قيد مركّب: المعدات تُسجَّل بكامل تكلفتها 9,000 (IAS 16)، ويُقابلها نقص البنك 3,000 ونشوء التزام للمورد 6,000.',
      standardRef: 'IAS 16 الممتلكات والآلات والمعدات: القياس الأولي بالتكلفة',
      hintsAr: [
        'هذا قيد مركّب: طرف مدين واحد وطرفان دائنان.',
        'المعدات مدينة بـ 9,000؛ البنك دائن بما دُفع؛ الذمم الدائنة بالباقي.',
      ],
    },
    {
      id: 't03',
      kind: 'transaction',
      date: '2026-01-03',
      titleAr: 'دفع إيجار ثلاثة أشهر مقدماً',
      narrativeAr: 'دفعت الشركة 1,500 د.أ إيجار المكتب عن كانون الثاني وشباط وآذار.',
      document: {
        kindAr: 'عقد إيجار وسند صرف',
        number: 'PAY-0003',
        party: 'مجمّع الياسمين التجاري',
        fields: [
          { labelAr: 'الفترة', value: '1/1 – 31/3/2026' },
          { labelAr: 'المبلغ', value: '1,500 د.أ' },
        ],
      },
      expected: [
        { accountId: 'prepaid_rent', side: 'debit', amount: J(1500) },
        { accountId: 'cash_bank', side: 'credit', amount: J(1500) },
      ],
      explanationAr:
        'المبلغ يخص ثلاثة أشهر، فهو منفعة مستقبلية (أصل) عند الدفع. يتحول إلى مصروف تدريجياً بقيد تسوية آخر كل شهر.',
      standardRef: 'أساس الاستحقاق · الإطار المفاهيمي (تعريف الأصل)',
      hintsAr: [
        'هل الإيجار كله يخص كانون الثاني فقط؟',
        'سجّله أصلاً (مدفوع مقدماً) وليس مصروفاً الآن.',
      ],
    },
    {
      id: 't04',
      kind: 'transaction',
      date: '2026-01-05',
      titleAr: 'شراء لوازم مكتبية بالأجل',
      narrativeAr: 'اشترت الشركة ورقاً وأحباراً ولوازم بقيمة 600 د.أ على الحساب.',
      document: {
        kindAr: 'فاتورة شراء آجلة',
        number: 'INV-OFF-552',
        party: 'مكتبة الرواد',
        fields: [
          { labelAr: 'المبلغ', value: '600 د.أ' },
          { labelAr: 'شروط الدفع', value: 'خلال 30 يوماً' },
        ],
      },
      expected: [
        { accountId: 'supplies', side: 'debit', amount: J(600) },
        { accountId: 'payables', side: 'credit', amount: J(600) },
      ],
      explanationAr: 'اللوازم أصل متداول حتى تُستهلك، والشراء بالأجل ينشئ التزاماً للمورد.',
      standardRef: 'الإطار المفاهيمي: تعريف الأصل والالتزام',
      hintsAr: [
        'لم يُدفع شيء نقداً بعد.',
        'المدين: اللوازم (أصل). الدائن: الذمم الدائنة.',
      ],
    },
    {
      id: 't05',
      kind: 'transaction',
      date: '2026-01-10',
      titleAr: 'قبض دفعة مقدمة من عميل',
      narrativeAr: 'قبضت الشركة 2,400 د.أ من شركة البيان مقدماً عن عقد استشارات لمدة 3 أشهر (كانون الثاني – آذار).',
      document: {
        kindAr: 'سند قبض وعقد خدمة',
        number: 'REC-0005',
        party: 'شركة البيان التجارية',
        fields: [
          { labelAr: 'قيمة العقد', value: '2,400 د.أ' },
          { labelAr: 'مدة الخدمة', value: '3 أشهر بالتساوي' },
        ],
      },
      expected: [
        { accountId: 'cash_bank', side: 'debit', amount: J(2400) },
        { accountId: 'unearned_revenue', side: 'credit', amount: J(2400) },
      ],
      explanationAr:
        'لم نقدّم الخدمة بعد، فلا يُعترف بإيراد. ينشأ «التزام عقد» يُحوَّل إلى إيراد كلما وفّينا بجزء من الخدمة.',
      standardRef: 'IFRS 15 الإيراد من العقود مع العملاء: التزام العقد',
      hintsAr: [
        'هل اكتسبت الشركة الإيراد عند القبض؟',
        'المدين: البنك. الدائن: إيرادات مقبوضة مقدماً (التزام).',
      ],
    },
    {
      id: 't06',
      kind: 'transaction',
      date: '2026-01-15',
      titleAr: 'تقديم خدمات نقداً وبالأجل',
      narrativeAr: 'أنجزت الشركة دراسة جدوى لعميل بقيمة 4,500 د.أ؛ قبضت 3,000 بتحويل بنكي والباقي يُسدد الشهر القادم.',
      document: {
        kindAr: 'فاتورة مبيعات',
        number: 'SI-2026-001',
        party: 'مؤسسة الأفق',
        fields: [
          { labelAr: 'قيمة الخدمة', value: '4,500 د.أ' },
          { labelAr: 'المقبوض', value: '3,000 د.أ' },
          { labelAr: 'الباقي على العميل', value: '1,500 د.أ' },
        ],
      },
      expected: [
        { accountId: 'cash_bank', side: 'debit', amount: J(3000) },
        { accountId: 'receivables', side: 'debit', amount: J(1500) },
        { accountId: 'service_revenue', side: 'credit', amount: J(4500) },
      ],
      explanationAr:
        'الخدمة أُنجزت، فيُعترف بكامل الإيراد 4,500 بغض النظر عن موعد القبض (أساس الاستحقاق).',
      standardRef: 'IFRS 15: الاعتراف عند الوفاء بالتزام الأداء',
      hintsAr: [
        'الإيراد كامل لأن الخدمة أُنجزت، والقبض جزئي.',
        'مدين: البنك 3,000 والذمم المدينة 1,500. دائن: إيرادات الخدمات 4,500.',
      ],
    },
    {
      id: 't07',
      kind: 'transaction',
      date: '2026-01-20',
      titleAr: 'سداد جزء من دين المورد',
      narrativeAr: 'سددت الشركة 2,000 د.أ لشركة تك للأجهزة من رصيدها المستحق.',
      document: {
        kindAr: 'سند صرف بشيك',
        number: 'PAY-0007',
        party: 'شركة تك للأجهزة',
        fields: [{ labelAr: 'المبلغ', value: '2,000 د.أ' }],
      },
      expected: [
        { accountId: 'payables', side: 'debit', amount: J(2000) },
        { accountId: 'cash_bank', side: 'credit', amount: J(2000) },
      ],
      explanationAr: 'نقص الالتزام (مدين) ونقص البنك (دائن). لا أثر على المصروفات.',
      standardRef: 'معادلة الميزانية: نقص أصل يقابله نقص التزام',
      hintsAr: ['هذا سداد دين وليس مصروفاً جديداً.', 'مدين: الذمم الدائنة. دائن: البنك.'],
    },
    {
      id: 't08',
      kind: 'transaction',
      date: '2026-01-25',
      titleAr: 'تحصيل من عميل',
      narrativeAr: 'حصّلت الشركة 1,000 د.أ من مؤسسة الأفق من رصيدها المستحق.',
      document: {
        kindAr: 'سند قبض',
        number: 'REC-0008',
        party: 'مؤسسة الأفق',
        fields: [{ labelAr: 'المبلغ', value: '1,000 د.أ' }],
      },
      expected: [
        { accountId: 'cash_bank', side: 'debit', amount: J(1000) },
        { accountId: 'receivables', side: 'credit', amount: J(1000) },
      ],
      explanationAr: 'تبادل أصل بأصل: زاد البنك ونقصت الذمم المدينة. الإيراد سُجّل سابقاً فلا يُسجّل مرة ثانية.',
      standardRef: 'أساس الاستحقاق: الإيراد سُجّل عند تقديم الخدمة',
      hintsAr: ['هل هذا إيراد جديد؟', 'مدين: البنك. دائن: الذمم المدينة.'],
    },
    {
      id: 't09',
      kind: 'transaction',
      date: '2026-01-28',
      titleAr: 'دفع فاتورة الكهرباء والمياه',
      narrativeAr: 'دفعت الشركة 180 د.أ فاتورة الكهرباء والمياه عن كانون الثاني.',
      document: {
        kindAr: 'فاتورة خدمات',
        number: 'UTL-01-2026',
        party: 'شركة الكهرباء الأردنية',
        fields: [{ labelAr: 'المبلغ', value: '180 د.أ' }],
      },
      expected: [
        { accountId: 'utilities_expense', side: 'debit', amount: J(180) },
        { accountId: 'cash_bank', side: 'credit', amount: J(180) },
      ],
      explanationAr: 'خدمة استُهلكت خلال الشهر نفسه، فهي مصروف الفترة.',
      standardRef: 'أساس الاستحقاق: مقابلة المصروف بالفترة',
      hintsAr: ['الخدمة استُهلكت بالكامل هذا الشهر.', 'مدين: مصروف الكهرباء والمياه. دائن: البنك.'],
    },
    {
      id: 't10',
      kind: 'transaction',
      date: '2026-01-30',
      titleAr: 'دفع رواتب',
      narrativeAr: 'دفعت الشركة رواتب 1,200 د.أ عن الفترة 1 – 25 كانون الثاني.',
      document: {
        kindAr: 'كشف رواتب',
        number: 'PR-2026-01',
        party: 'الموظفون',
        fields: [
          { labelAr: 'الفترة', value: '1 – 25 كانون الثاني' },
          { labelAr: 'الصافي المدفوع', value: '1,200 د.أ' },
        ],
      },
      expected: [
        { accountId: 'salaries_expense', side: 'debit', amount: J(1200) },
        { accountId: 'cash_bank', side: 'credit', amount: J(1200) },
      ],
      explanationAr: 'تكلفة خدمات الموظفين للفترة. انتبه: أيام 26 – 31 لم تُدفع بعد، وستحتاج قيد تسوية.',
      standardRef: 'IAS 19 منافع الموظفين: الاعتراف بالمنافع قصيرة الأجل',
      hintsAr: ['الرواتب المدفوعة تخص هذا الشهر.', 'مدين: مصروف الرواتب. دائن: البنك.'],
    },
    {
      id: 't11',
      kind: 'transaction',
      date: '2026-01-31',
      titleAr: 'مسحوبات المالك',
      narrativeAr: 'سحبت سارة 500 د.أ من حساب الشركة لاستخدامها الشخصي.',
      document: {
        kindAr: 'سند صرف',
        number: 'PAY-0011',
        party: 'سارة الخطيب',
        fields: [{ labelAr: 'المبلغ', value: '500 د.أ' }],
      },
      expected: [
        { accountId: 'drawings', side: 'debit', amount: J(500) },
        { accountId: 'cash_bank', side: 'credit', amount: J(500) },
      ],
      explanationAr: 'المسحوبات ليست مصروفاً للشركة؛ هي تخفيض لحقوق المالك ولا تظهر في قائمة الدخل.',
      standardRef: 'الإطار المفاهيمي: الوحدة المستقلة · تعريف المصروف',
      hintsAr: ['هل استفادت الشركة من هذا المبلغ في نشاطها؟', 'مدين: المسحوبات الشخصية. دائن: البنك.'],
    },

    // ---------------- Adjusting entries (31 Jan) ----------------
    {
      id: 'a01',
      kind: 'adjustment',
      date: '2026-01-31',
      titleAr: 'تسوية اللوازم المستهلكة',
      narrativeAr: 'جرد آخر الشهر أظهر لوازم متبقية بقيمة 350 د.أ (رصيد الحساب 600).',
      document: {
        kindAr: 'محضر جرد',
        number: 'CNT-01',
        party: 'قسم الإدارة',
        fields: [
          { labelAr: 'رصيد الدفاتر', value: '600 د.أ' },
          { labelAr: 'الموجود فعلياً', value: '350 د.أ' },
        ],
      },
      expected: [
        { accountId: 'supplies_expense', side: 'debit', amount: J(250) },
        { accountId: 'supplies', side: 'credit', amount: J(250) },
      ],
      explanationAr: 'المستهلك = 600 − 350 = 250 د.أ يُحمَّل مصروفاً، ويبقى أصل اللوازم 350.',
      standardRef: 'أساس الاستحقاق: مقابلة التكلفة المستهلكة بالفترة',
      hintsAr: ['احسب المستهلك: الرصيد − الموجود.', 'مدين: مصروف اللوازم 250. دائن: اللوازم 250.'],
    },
    {
      id: 'a02',
      kind: 'adjustment',
      date: '2026-01-31',
      titleAr: 'تسوية الإيجار المستنفد',
      narrativeAr: 'مضى شهر واحد من الأشهر الثلاثة المدفوعة مقدماً (1,500 د.أ).',
      document: {
        kindAr: 'جدول استنفاد',
        number: 'ADJ-RENT',
        party: '—',
        fields: [{ labelAr: 'نصيب الشهر', value: '1,500 ÷ 3' }],
      },
      expected: [
        { accountId: 'rent_expense', side: 'debit', amount: J(500) },
        { accountId: 'prepaid_rent', side: 'credit', amount: J(500) },
      ],
      explanationAr: 'نصيب كانون الثاني 500 يصبح مصروفاً، ويبقى 1,000 أصلاً عن شباط وآذار.',
      standardRef: 'أساس الاستحقاق: المصروفات المدفوعة مقدماً',
      hintsAr: ['كم شهراً من الثلاثة انقضى؟', 'مدين: مصروف الإيجار 500. دائن: إيجار مدفوع مقدماً 500.'],
    },
    {
      id: 'a03',
      kind: 'adjustment',
      date: '2026-01-31',
      titleAr: 'إهلاك المعدات',
      narrativeAr: 'العمر الإنتاجي للمعدات 5 سنوات، والقيمة المتبقية صفر، وطريقة القسط الثابت. سجّل إهلاك شهر واحد.',
      document: {
        kindAr: 'سياسة الإهلاك',
        number: 'POL-DEP',
        party: '—',
        fields: [
          { labelAr: 'التكلفة', value: '9,000 د.أ' },
          { labelAr: 'العمر الإنتاجي', value: '60 شهراً' },
        ],
      },
      expected: [
        { accountId: 'depreciation_expense', side: 'debit', amount: J(150) },
        { accountId: 'acc_depreciation', side: 'credit', amount: J(150) },
      ],
      explanationAr: '9,000 ÷ 60 شهراً = 150 د.أ. يُجعل مجمع الإهلاك دائناً ولا تُخفَّض المعدات مباشرة، لتبقى التكلفة الأصلية ظاهرة.',
      standardRef: 'IAS 16: الإهلاك بالقسط الثابت على العمر الإنتاجي',
      hintsAr: ['الإهلاك الشهري = التكلفة ÷ عدد الأشهر.', 'مدين: مصروف الإهلاك 150. دائن: مجمع إهلاك المعدات 150.'],
    },
    {
      id: 'a04',
      kind: 'adjustment',
      date: '2026-01-31',
      titleAr: 'الإيراد المكتسب من الدفعة المقدمة',
      narrativeAr: 'قدّمت الشركة لشركة البيان خدمة شهر كانون الثاني من أصل العقد ذي الأشهر الثلاثة (2,400 د.أ).',
      document: {
        kindAr: 'تقرير إنجاز',
        number: 'PRG-01',
        party: 'شركة البيان التجارية',
        fields: [{ labelAr: 'المنجز', value: 'شهر من 3' }],
      },
      expected: [
        { accountId: 'unearned_revenue', side: 'debit', amount: J(800) },
        { accountId: 'service_revenue', side: 'credit', amount: J(800) },
      ],
      explanationAr: 'وفّت الشركة بثلث التزام الأداء، فيتحول 800 من الالتزام إلى إيراد، ويبقى التزام 1,600.',
      standardRef: 'IFRS 15: الاعتراف بالإيراد على مدى الزمن',
      hintsAr: ['ما نسبة الخدمة المنجزة من العقد؟', 'مدين: إيرادات مقبوضة مقدماً 800. دائن: إيرادات الخدمات 800.'],
    },
    {
      id: 'a05',
      kind: 'adjustment',
      date: '2026-01-31',
      titleAr: 'رواتب مستحقة غير مدفوعة',
      narrativeAr: 'رواتب الفترة 26 – 31 كانون الثاني تبلغ 400 د.أ وستُدفع في شباط.',
      document: {
        kindAr: 'كشف دوام',
        number: 'ATT-01',
        party: 'الموظفون',
        fields: [{ labelAr: 'المستحق', value: '400 د.أ' }],
      },
      expected: [
        { accountId: 'salaries_expense', side: 'debit', amount: J(400) },
        { accountId: 'salaries_payable', side: 'credit', amount: J(400) },
      ],
      explanationAr: 'المصروف يخص كانون الثاني وإن لم يُدفع، فيُعترف به مع التزام بالدفع.',
      standardRef: 'IAS 19 · أساس الاستحقاق: المصروفات المستحقة',
      hintsAr: ['الخدمة قُدّمت في كانون الثاني والدفع لاحقاً.', 'مدين: مصروف الرواتب 400. دائن: رواتب مستحقة 400.'],
    },
  ],
  statementQuestions: [
    { id: 'profit', labelAr: 'ربح الفترة (قائمة الدخل)', helpAr: 'إجمالي الإيرادات − إجمالي المصروفات.' },
    { id: 'total_liabilities', labelAr: 'إجمالي الالتزامات', helpAr: 'المتداولة + غير المتداولة.' },
    { id: 'closing_capital', labelAr: 'رأس المال في نهاية الفترة', helpAr: 'رأس المال الأول + الربح − المسحوبات.' },
    { id: 'total_assets', labelAr: 'إجمالي الأصول (قائمة المركز المالي)', helpAr: 'يجب أن يساوي الالتزامات + حقوق الملكية.' },
  ],
  ethics: {
    contextAr:
      'تريد سارة التقدم بطلب قرض من البنك، وطلبت منك تسجيل كامل الدفعة المقدمة من شركة البيان (2,400 د.أ) إيراداً لشهر كانون الثاني «حتى تبدو الأرباح أعلى».',
    promptAr: 'ماذا تفعل بصفتك محاسب الشركة؟',
    options: [
      {
        id: 'comply',
        textAr: 'أنفّذ الطلب؛ هي صاحبة الشركة وقرارها نهائي.',
        correct: false,
        feedbackAr:
          'هذا تضليل لمستخدمي القوائم (البنك) ومخالفة لـ IFRS 15، ويخالف مبدأ النزاهة في ميثاق أخلاقيات المحاسبين.',
      },
      {
        id: 'note',
        textAr: 'أسجّله إيراداً كاملاً، وأشير إلى ذلك في الإيضاحات.',
        correct: false,
        feedbackAr:
          'الإفصاح لا يصحّح قياساً خاطئاً. الإيراد غير المكتسب يبقى التزاماً، والقوائم ستبقى مضللة.',
      },
      {
        id: 'refuse_explain',
        textAr: 'أسجّل 800 فقط إيراداً وفق ما أُنجز، وأشرح لها الأثر كتابياً وأقترح عرض التدفقات المتوقعة بشكل منفصل للبنك.',
        correct: true,
        feedbackAr:
          'صحيح. تلتزم بالنزاهة والكفاءة المهنية والعناية الواجبة، وتحافظ على موثوقية القوائم، وتقدّم بديلاً مشروعاً يخدم هدف المالكة.',
      },
    ],
    principlesAr: ['النزاهة', 'الموضوعية', 'الكفاءة المهنية والعناية الواجبة', 'السلوك المهني'],
  },
};
