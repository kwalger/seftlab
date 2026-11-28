export interface PublicImpactMetrics {
  sourceStatus: 'live' | 'fallback';
  stageLabel: string;
  snapshotIso: string;
  registeredUsersCount: number | null;
  activeUsersCount: number | null;
  labSubmissionsCount: number | null;
  builtInLabsCount: number;
  publishedPracticalAssignmentsCount: number;
  accountingCurriculumModulesCount: number;
  studentCostLabel: string;
}

export const DEFAULT_PUBLIC_IMPACT_METRICS: PublicImpactMetrics = {
  sourceStatus: 'fallback',
  stageLabel: 'مرحلة التشغيل الأولي',
  snapshotIso: '',
  registeredUsersCount: null,
  activeUsersCount: null,
  labSubmissionsCount: null,
  builtInLabsCount: 4,
  publishedPracticalAssignmentsCount: 2,
  accountingCurriculumModulesCount: 16,
  studentCostLabel: '0 د.أ (مبادرة مجانية بالكامل)',
};

export interface CommunityImpactPillar {
  id: string;
  badge: string;
  title: string;
  description: string;
  highlight: string;
}

export const COMMUNITY_IMPACT_PILLARS: CommunityImpactPillar[] = [
  {
    id: 'pre-grad-empowerment',
    badge: 'التمكين قبل سوق العمل',
    title: 'سد فجوة التطبيق العملي لطلبة الجامعات والخريجين',
    description:
      'تحوّل المبادرة الدراسة النظرية في المحاسبة والتسويق والإدارة والبرمجة ببايثون إلى مشاريع عملية ومهام تطبيقية موثقة ترفع جاهزية الطالب والخريج قبل التخرج.',
    highlight: 'أثر تعليمي مجتمعي يعالج ضعف الخبرة العملية لدى الخريجين.',
  },
  {
    id: 'free-inclusivity',
    badge: 'تكافؤ الفرص 100%',
    title: 'إتاحة مجانية للجميع دون رسوم تدريبية أو عوائق تقنية',
    description:
      'تُقدَّم كافة المختبرات والتصحيح الآلي وبروفايل المخرجات العملية مجاناً بالكامل، مع واجهة سريعة تعمل من الهاتف والكمبيوتر وحفظ تلقائي محلي عبر IndexedDB وLocalStorage.',
    highlight: 'تكافؤ الفرص للطلبة في مختلف الجامعات والمحافظات دون كلفة.',
  },
  {
    id: 'civic-and-voluntary-transfer',
    badge: 'أثر مجتمعي وتطوعي',
    title: 'توظيف المهارات في خدمة المبادرات والعمل التطوعي',
    description:
      'تمتد الفائدة التطبيقية من تأهيل الخريج للوظيفة إلى تمكين الشباب والجمعيات من إدارة ميزانيات المبادرات وحملات التوعية وتنظيم الفعاليات وتحليل بيانات المستفيدين.',
    highlight: 'مبادرة تطوعية فردية ذات نفع عام ومخرجات قابلة للقياس.',
  },
];

export interface PortfolioOutputItem {
  id: 'accounting' | 'python' | 'management' | 'marketing';
  labTitle: string;
  labHref: string;
  outputTitle: string;
  outputDetails: string;
  evidenceExample: string;
}

export const PORTFOLIO_OUTPUT_SHOWCASE: PortfolioOutputItem[] = [
  {
    id: 'accounting',
    labTitle: 'مختبر المحاسبة المالية',
    labHref: '/labs/accounting',
    outputTitle: 'عمليات مالية وقيود وقوائم ختامية موثقة',
    outputDetails:
      'يطبّق الطالب تحليل العمليات وإثبات القيود اليومية البسيطة والمركبة والترحيل إلى حسابات الأستاذ وميزان المراجعة وإعداد القوائم المالية (IAS 1 / IFRS 18).',
    evidenceExample: 'المخرج في البروفايل: ملفات PDF وXLSX ودرجة التوازن الآلي في القيود.',
  },
  {
    id: 'python',
    labTitle: 'مختبر البرمجة ببايثون وتطبيقات الأعمال',
    labHref: '/labs/python',
    outputTitle: 'مشاريع عملية وأكواد مُختبَرة آلياً',
    outputDetails:
      'يكتب المتدرب دوال وأكواد Python حقيقية داخل المتصفح لحل تحديات أتمتة الحسابات وتحليل البيانات وبناء حلول برمجية ونماذج تطبيقية قابلة للمراجعة.',
    evidenceExample: 'المخرج في البروفايل: أكواد منفّذة واجتياز اختبارات البرمجة والتطبيقات.',
  },
  {
    id: 'management',
    labTitle: 'مختبر إدارة الأعمال والاستراتيجية',
    labHref: '/labs/management',
    outputTitle: 'تحليلات نقطة التعادل ومصفوفات SWOT والقرارات',
    outputDetails:
      'يحلّل الطالب هيكل التكاليف ونقطة التعادل بيانياً، ويبني مصفوفة SWOT، ويتخذ قرارات تشغيلية مدروسة لحل أزمات واقعية في المبادرات والمنشآت.',
    evidenceExample: 'المخرج في البروفايل: تقارير التحليل الاستراتيجي وسجل القرارات المبررة.',
  },
  {
    id: 'marketing',
    labTitle: 'مختبر التسويق الرقمي والنمو',
    labHref: '/labs/marketing',
    outputTitle: 'خطط حملات وتحليلات تكلفة الاستحواذ والعائد',
    outputDetails:
      'يصمّم المتدرب توزيع الميزانيات والقنوات الرقمية، ويقيس تكلفة الاستحواذ والوصول CAC والعائد ROI%، سواء لحملات التوعية المجتمعية أو المشاريع الناشئة.',
    evidenceExample: 'المخرج في البروفايل: لوحة مؤشرات الحملة ونتائج الكفاءة الرقمية.',
  },
];

export interface AwardImpactPillar {
  code: string;
  criterionLabel: string;
  title: string;
  description: string;
  measurableEvidence: string;
}

export const AWARD_IMPACT_FRAMEWORK: AwardImpactPillar[] = [
  {
    code: '01',
    criterionLabel: 'المشكلة المجتمعية والحاجة الفعلية',
    title: 'فجوة التطبيق العملي وارتفاع كلفة التدريب المدفوع',
    description:
      'يعاني كثير من طلبة الجامعات والخريجين من التركيز على التلقين النظري مع غياب مختبرات عملية مجانية توثّق مهارتهم، بينما تفرض الدورات العملية والبرمجيات المتخصصة رسوماً تُضعف تكافؤ الفرص.',
    measurableEvidence: 'معالجة مباشرة للفجوة عبر إتاحة 4 مختبرات ومشاريع عملية دون أي مقابل مالي.',
  },
  {
    code: '02',
    criterionLabel: 'الفئة المستهدفة والأثر القابل للقياس',
    title: 'طلبة الجامعات والخريجون والمبادرات الشبابية',
    description:
      'تخدم المبادرة الطلبة على مقاعد الدراسة والخريجين الجدد ومنسقي المبادرات التطوعية، وتقيس الأثر بأرقام حقيقية تشمل المستخدمين النشطين، الواجبات العملية المنشورة والمنجزة، ومعدلات الإتقان المصحّحة آلياً.',
    measurableEvidence: 'توثيق حي للأعداد الفعلية دون تقديرات مصطنعة أو خلط مع أمثلة العرض.',
  },
  {
    code: '03',
    criterionLabel: 'عنصر الابتكار التطوعي',
    title: 'مختبرات تفاعلية + تصحيح آلي + بروفايل مخرجات على الهاتف والكمبيوتر',
    description:
      'بدلاً من الدروس المسجلة فقط، تبتكر المبادرة بيئة تنفيذ كاملة داخل المتصفح (جداول محاسبة، محرر بايثون، محاكي قرارات وحملات) مع تصحيح آلي فوري وحفظ محلي يعمل على الهواتف الاقتصادية وبروفايل أعمال يوثّق المخرجات.',
    measurableEvidence: 'معمارية Zero Server Load تجعل التجربة خفيفة وسريعة ومستقلة في المتصفح.',
  },
  {
    code: '04',
    criterionLabel: 'الاستدامة، النطاق الجغرافي، والتمويل الذاتي التطوعي',
    title: 'مبادرة فردية ذاتية التمويل غير ربحية قابلة للتوسع',
    description:
      'يقوم المؤسس بتمويل وتطوير المبادرة ذاتياً بشكل تطوعي بالكامل دون رسوم على الطلبة أو إعلانات، مع انطلاقة من الأردن تغطي كافة المحافظات إلكترونياً وإتاحة مفتوحة للطلبة العرب بالاعتماد على معمارية سحابية منخفضة الكلفة.',
    measurableEvidence: 'استمرار الإتاحة المجانية (0 د.أ) مع قابلية خدمة آلاف الطلبة بالكلفة التشغيلية الأدنى.',
  },
];

export interface SustainabilityStage {
  phase: string;
  timeframe: string;
  title: string;
  details: string;
}

export const SUSTAINABILITY_ROADMAP: SustainabilityStage[] = [
  {
    phase: 'المرحلة 01 · التشغيل الأولي الحالي',
    timeframe: 'الوضع القائم الموثق',
    title: 'تشغيل المختبرات الأربعة والتصحيح الآلي وبروفايل المخرجات',
    details:
      'إتاحة المختبرات الأربعة والواجبات العملية المنشورة مجاناً، وتوثيق الحسابات النشطة والتسليمات الفعلية في السجلات المباشرة دون تضخيم.',
  },
  {
    phase: 'المرحلة 02 · التوسع الأكاديمي التطوعي',
    timeframe: 'التوسع في الجامعات الأردنية',
    title: 'تعميم نظام الشعب والواجبات العملية على المساقات الجامعية',
    details:
      'تمكين أعضاء هيئة التدريس من إنشاء شعب مجانية بكود انضمام فوري وإسناد مشاريع المحاسبة والإدارة والتسويق وبايثون عبر مختلف المحافظات.',
  },
  {
    phase: 'المرحلة 03 · الأثر الوطني والمجتمعي الأوسع',
    timeframe: 'التكامل مع المبادرات وسوق العمل',
    title: 'اعتماد بروفايل المخرجات العملية وخدمة الجمعيات الشبابية',
    details:
      'بناء شراكات تطوعية مع الجمعيات ومراكز الشباب وأصحاب العمل لاعتماد سجل المخرجات العملية للطلبة في فرص التدريب والتوظيف.',
  },
];

export interface VoluntaryLabScenario {
  id: 'accounting' | 'marketing' | 'management' | 'python';
  labTitle: string;
  labHref: string;
  directInteractiveHref?: string;
  voluntaryTitle: string;
  voluntaryDesc: string;
  commercialCounterpart: string;
  deliverable: string;
}

export const VOLUNTARY_LAB_SCENARIOS: VoluntaryLabScenario[] = [
  {
    id: 'accounting',
    labTitle: 'مختبر المحاسبة المالية',
    labHref: '/labs/accounting',
    directInteractiveHref: '/lab/accounting',
    voluntaryTitle: 'إدارة ميزانية مبادرة شبابية أو جمعية خيرية',
    voluntaryDesc:
      'تطبيق عملي لتسجيل المنح والتبرعات والمصروفات اللوجستية للمبادرات بقيد مزدوج متوازن، وترحيلها إلى الأستاذ العام وميزان المراجعة مع إصدار تقرير مالي شفاف قابل للمراجعة.',
    commercialCounterpart:
      'حالات المنشآت الخدمية، تكوين رأس المال، وإعداد القوائم المالية وفق IAS 1 وIFRS 18.',
    deliverable: 'دفتر يومية متوازن + تقارير PDF وXLSX موثقة',
  },
  {
    id: 'marketing',
    labTitle: 'مختبر التسويق الرقمي',
    labHref: '/labs/marketing',
    voluntaryTitle: 'تخطيط حملة توعية مجتمعية بميزانية محدودة',
    voluntaryDesc:
      'محاكاة توزيع ميزانية النشر الرقمي لحملة تطوعية أو توعوية على القنوات الأنسب، وحساب تكلفة الوصول وتفاعل المستفيدين لتعظيم الأثر المجتمعي بأقل كلفة ممكنة.',
    commercialCounterpart:
      'حملات النمو، تسعير المنتجات، وحساب تكلفة الاستحواذ CAC ومؤشر الكفاءة ROI%.',
    deliverable: 'خطة توزيع قنوات + مؤشرات كفاءة الوصول والأثر',
  },
  {
    id: 'management',
    labTitle: 'مختبر إدارة الأعمال',
    labHref: '/labs/management',
    voluntaryTitle: 'تخطيط فعالية تطوعية وتوزيع الموارد ونقطة التغطية',
    voluntaryDesc:
      'بناء مصفوفة SWOT لمبادرة مجتمعية، حساب نقطة تغطية التكاليف والموارد البشرية والمالية للفعالية، واتخاذ قرارات تنفيذية تضمن استمرارية النشاط التطوعي دون عجز.',
    commercialCounterpart:
      'تحليل نقطة التعادل التشغيلية، إدارة الأزمات، وقرارات تنظيم العمل والموارد.',
    deliverable: 'مصفوفة SWOT متكاملة + نموذج نقطة التغطية',
  },
  {
    id: 'python',
    labTitle: 'مختبر البرمجة ببايثون',
    labHref: '/labs/python',
    voluntaryTitle: 'تحليل بيانات خدمة مجتمعية وتوزيع المستفيدين',
    voluntaryDesc:
      'تشغيل دوال وأكواد Python داخل المتصفح لفرز قوائم المستفيدين والمناطق الأكثر احتياجاً، واحتساب نسب التغطية والأولوية بدقة تساعد الفرق التطوعية على توجيه الدعم بعدالة.',
    commercialCounterpart:
      'أتمتة المعادلات المحاسبية، تحليل بيانات الأعمال، وبناء سكربتات وتطبيقات عملية.',
    deliverable: 'مشاريع وأكواد Python مختبرة + مخرجات رقمية دقيقة',
  },
];

export interface TechnicalSustainabilityPillar {
  code: string;
  title: string;
  description: string;
  benefitForImpact: string;
}

export const TECHNICAL_SUSTAINABILITY_PILLARS: TechnicalSustainabilityPillar[] = [
  {
    code: '01',
    title: 'إدارة الشعب والواجبات العملية',
    description:
      'نظام متكامل لإنشاء الشعب بكود انضمام فوري وإسناد الواجبات والمشاريع التطبيقية متعددة المراحل للطلبة بمرونة كاملة ودون أعباء ورقية.',
    benefitForImpact: 'يمكّن الأساتذة ومنسقي المبادرات من متابعة الدفعات مجاناً ومركزياً.',
  },
  {
    code: '02',
    title: 'المختبرات التفاعلية الأربعة بمعمارية خفيفة (Zero Server Load)',
    description:
      'تنفيذ العمليات المحاسبية والتسويقية والإدارية وأكواد بايثون داخل متصفح المستخدم مع حفظ تلقائي محلي، مما يسمح بالتوسع المجاني بتمويل ذاتي محدود الكلفة.',
    benefitForImpact: 'يضمن استدامة المبادرة مجاناً لآلاف الطلبة في مختلف المحافظات.',
  },
  {
    code: '03',
    title: 'نظام التصحيح الآلي الفوري والتغذية الراجعة',
    description:
      'تحقق تلقائي فوري من توازن القيود، صحة التصنيفات، معادلات التسويق ونقطة التعادل، ومخرجات Python مع بيان موضع الخطأ وشرحه لحظياً.',
    benefitForImpact: 'يرفع جودة التعلم الذاتي ويخفف عبء التصحيح اليدوي المتكرر عن المشرفين.',
  },
  {
    code: '04',
    title: 'بروفايل المخرجات والتقارير الرسمية (PDF / XLSX)',
    description:
      'تحويل مخرجات الطالب في المختبرات إلى بروفايل أعمال عملي (أكواد ومشاريع وعمليات وقوائم مالية وتحليلات) وتقارير قابلة للتحقق أمام الجامعات وأصحاب العمل.',
    benefitForImpact: 'يمنح الطالب دليلاً عملياً ملموساً بدلاً من الاكتفاء بالسيرة الذاتية النظرية.',
  },
];

export interface TransparencyDistinctionRow {
  category: 'real' | 'illustrative';
  badge: string;
  item: string;
  nature: string;
  scope: string;
}

export const TRANSPARENCY_DISTINCTIONS: TransparencyDistinctionRow[] = [
  {
    category: 'real',
    badge: 'بيانات حقيقية موثقة',
    item: 'إجمالي المستخدمين النشطين والحسابات المسجّلة فعلياً',
    nature: 'إحصاء عددي مباشر متطابق مع سجلات لوحة الإدارة وقاعدة بيانات Firestore في مرحلة التشغيل الأولي.',
    scope: 'يمثل الحسابات الفعلية دون إضافة أرقام تقديرية أو ملفات عرض افتراضية.',
  },
  {
    category: 'real',
    badge: 'بيانات حقيقية موثقة',
    item: 'الواجبات العملية المنشورة حالياً والتسليمات الفعلية',
    nature: 'إحصاء مباشر للواجبات التطبيقية المنشورة في النظام والتسليمات المسجّلة في Firestore.',
    scope: 'يعكس حجم المحتوى التطبيقي الفعلي المتاح للطلبة للتقييم المكتبي والميداني.',
  },
  {
    category: 'real',
    badge: 'جاهزية مبنية ومحققة',
    item: 'المختبرات التفاعلية (4) والوحدات التطبيقية (16 وحدة) والتصحيح الآلي',
    nature: 'بنية تقنية مكتملة التشغيل وممولة ذاتياً بالكامل ومتاحة مجاناً (0 د.أ) على الهاتف والكمبيوتر.',
    scope: 'موثقة على النطاق الرسمي للمبادرة وقابلة للفحص الميداني المباشر.',
  },
  {
    category: 'illustrative',
    badge: 'نماذج محاكاة توضيحية — ليست بيانات تشغيلية أو مستفيدين فعليين',
    item: 'قائمة المتصدرين النموذجية (/leaderboard) وبروفايلات العرض التوضيحية',
    nature: 'أمثلة محاكاة توضيحية لشرح طريقة عرض المخرجات العملية واحتساب النقاط والأوسمة في بروفايل الأعمال.',
    scope: 'ليست بيانات تشغيلية أو مستفيدين فعليين ولا تُجمع مطلقاً ضمن إحصاءات المبادرة.',
  },
  {
    category: 'illustrative',
    badge: 'نماذج محاكاة توضيحية — ليست بيانات تشغيلية أو مستفيدين فعليين',
    item: 'الشركات النموذجية وعينة المرشحين (/for-companies) والشركة الافتراضية (50,000 د.أ)',
    nature: 'بيانات عرض افتراضية صُممت لبيان كيفية مراجعة أصحاب العمل لمخرجات الطلبة في المختبرات.',
    scope: 'وسم صريح لمنع أي التباس أثناء التقييم المكتبي أو الميداني.',
  },
];

export const COMMUNITY_IMPACT_PILLARS_EN: CommunityImpactPillar[] = [
  {
    id: 'pre-grad-empowerment',
    badge: 'Pre-Graduation Readiness',
    title: 'Bridging the Practical Training Gap for Students & Graduates',
    description:
      'Turns academic theory in accounting, marketing, management, and Python into documented practical deliverables and projects that elevate graduate readiness before entering the job market.',
    highlight: 'Community educational impact tackling limited hands-on experience among graduates.',
  },
  {
    id: 'free-inclusivity',
    badge: '100% Equal Opportunity',
    title: 'Completely Free Access Without Tuition Fees or Technical Barriers',
    description:
      'All labs, auto-grading, and practical output portfolios are 100% free, delivered through a fast mobile-and-desktop interface with automatic local persistence via IndexedDB and LocalStorage.',
    highlight: 'Equal opportunity for students across universities and governorates at zero cost.',
  },
  {
    id: 'civic-and-voluntary-transfer',
    badge: 'Voluntary & Civic Impact',
    title: 'Applying Skills to Serve Youth Initiatives & Community Work',
    description:
      'Practical skills extend beyond employability—empowering youth teams and charities to manage initiative budgets, awareness campaigns, event planning, and beneficiary data analysis.',
    highlight: 'Individual voluntary initiative creating measurable public and civic value.',
  },
];

export const PORTFOLIO_OUTPUT_SHOWCASE_EN: PortfolioOutputItem[] = [
  {
    id: 'accounting',
    labTitle: 'Financial Accounting Lab',
    labHref: '/labs/accounting',
    outputTitle: 'Documented Transactions, Journals & Financial Statements',
    outputDetails:
      'Students analyze transactions, record simple and compound journal entries, post to T-Accounts and Trial Balance, and generate IAS 1 / IFRS 18 statements.',
    evidenceExample: 'Portfolio output: PDF & XLSX exports plus automated trial balance accuracy score.',
  },
  {
    id: 'python',
    labTitle: 'Python & Business Applications Lab',
    labHref: '/labs/python',
    outputTitle: 'Working Projects & Auto-Tested Code',
    outputDetails:
      'Learners write real Python functions inside the browser to automate calculations, analyze datasets, and build reviewable technical solutions.',
    evidenceExample: 'Portfolio output: executed scripts and passed automated coding test suites.',
  },
  {
    id: 'management',
    labTitle: 'Business Management & Strategy Lab',
    labHref: '/labs/management',
    outputTitle: 'Break-Even Analyses, SWOT Matrices & Executive Decisions',
    outputDetails:
      'Students analyze cost structures and break-even charts, construct SWOT matrices, and make justified operational decisions for real scenarios.',
    evidenceExample: 'Portfolio output: strategic analysis reports and justified decision logs.',
  },
  {
    id: 'marketing',
    labTitle: 'Digital Marketing & Growth Lab',
    labHref: '/labs/marketing',
    outputTitle: 'Campaign Plans, CAC & ROI% Analytics',
    outputDetails:
      'Learners allocate channel budgets, measure Customer Acquisition Cost (CAC) and ROI% for both community awareness drives and emerging ventures.',
    evidenceExample: 'Portfolio output: campaign KPI dashboard and digital efficiency results.',
  },
];

export const AWARD_IMPACT_FRAMEWORK_EN: AwardImpactPillar[] = [
  {
    code: '01',
    criterionLabel: 'Community Challenge & Actual Need',
    title: 'The Practical Training Gap & High Cost of Paid Bootcamps',
    description:
      'Many university students and fresh graduates face theory-heavy curricula without free practical labs to verify their skills, while specialized courses charge fees that limit equal opportunity.',
    measurableEvidence: 'Direct response via 4 interactive labs and hands-on projects at zero financial cost.',
  },
  {
    code: '02',
    criterionLabel: 'Target Audience & Measurable Impact',
    title: 'University Students, Graduates & Youth Initiatives',
    description:
      'Serves current undergraduates, fresh graduates, and voluntary initiative coordinators—tracking impact with transparent live records of active accounts, published tasks, and auto-graded submissions.',
    measurableEvidence: 'Live reporting of actual platform counts separated strictly from demo samples.',
  },
  {
    code: '03',
    criterionLabel: 'Voluntary Innovation Factor',
    title: 'Interactive Labs + Auto-Grading + Mobile-Ready Output Portfolio',
    description:
      'Instead of passive recorded videos, the initiative delivers full in-browser execution (accounting workbook, Python runner, strategy & marketing simulators) with instant feedback and local mobile saving.',
    measurableEvidence: 'Zero Server Load architecture keeping the experience fast and resilient in-browser.',
  },
  {
    code: '04',
    criterionLabel: 'Sustainability, Reach & Self-Funded Volunteering',
    title: 'Non-Profit, Self-Funded & Scalable Individual Initiative',
    description:
      'Founded, developed, and self-funded voluntarily with zero student fees or ads—launching from Jordan across all governorates digitally while welcoming students across the Arab world.',
    measurableEvidence: 'Continuous 0 JOD student access capable of serving thousands at minimal overhead.',
  },
];

export const SUSTAINABILITY_ROADMAP_EN: SustainabilityStage[] = [
  {
    phase: 'Phase 01 · Initial Operation',
    timeframe: 'Current Verified Baseline',
    title: 'Operating the 4 Interactive Labs, Auto-Grading & Portfolio Builder',
    details:
      'Providing all 4 interactive labs and published practical assignments free of charge while logging active accounts and submissions transparently.',
  },
  {
    phase: 'Phase 02 · Voluntary Academic Expansion',
    timeframe: 'Scaling Across Universities',
    title: 'Adopting Course Sections & Practical Assignments in University Courses',
    details:
      'Empowering faculty members to open free cohorts with instant join codes and assign practical accounting, management, marketing, and Python deliverables.',
  },
  {
    phase: 'Phase 03 · National & Civic Impact',
    timeframe: 'NGOs & Employer Adoption',
    title: 'Recognizing Practical Portfolios Across NGOs & Employers',
    details:
      'Building voluntary partnerships with charities, youth centers, and employers to recognize verified practical portfolios in internships and hiring.',
  },
];

export const VOLUNTARY_LAB_SCENARIOS_EN: VoluntaryLabScenario[] = [
  {
    id: 'accounting',
    labTitle: 'Financial Accounting Lab',
    labHref: '/labs/accounting',
    directInteractiveHref: '/lab/accounting',
    voluntaryTitle: 'Managing a Youth Initiative or Charity Budget',
    voluntaryDesc:
      'Hands-on double-entry bookkeeping for grants, donations, and logistics expenses—posting to the general ledger and trial balance with transparent auditable reports.',
    commercialCounterpart:
      'Service firm cases, capital formation, and financial statements under IAS 1 & IFRS 18.',
    deliverable: 'Balanced general journal + verified PDF & XLSX reports',
  },
  {
    id: 'marketing',
    labTitle: 'Digital Marketing Lab',
    labHref: '/labs/marketing',
    voluntaryTitle: 'Planning a Low-Budget Community Awareness Campaign',
    voluntaryDesc:
      'Simulating digital channel allocation for a civic or awareness campaign, measuring cost per reach and engagement to maximize social impact at minimal cost.',
    commercialCounterpart:
      'Growth campaigns, pricing strategy, Customer Acquisition Cost (CAC), and ROI%.',
    deliverable: 'Channel allocation plan + reach & impact efficiency metrics',
  },
  {
    id: 'management',
    labTitle: 'Business Management Lab',
    labHref: '/labs/management',
    voluntaryTitle: 'Voluntary Event Planning, Resources & Cost Coverage',
    voluntaryDesc:
      'Building a SWOT matrix for a civic initiative, computing cost-coverage thresholds and staffing allocation, and making decisions that keep community events sustainable.',
    commercialCounterpart:
      'Operational break-even analysis, crisis management, and organizational resource planning.',
    deliverable: 'Complete SWOT matrix + cost-coverage model',
  },
  {
    id: 'python',
    labTitle: 'Python Programming Lab',
    labHref: '/labs/python',
    voluntaryTitle: 'Community Service Data & Beneficiary Allocation Analysis',
    voluntaryDesc:
      'Running Python scripts directly in-browser to sort beneficiary lists and high-need regions, computing coverage ratios to help volunteer teams distribute aid fairly.',
    commercialCounterpart:
      'Automating accounting formulas, business data analysis, and practical scripts.',
    deliverable: 'Auto-tested Python scripts + accurate digital outputs',
  },
];

export const TECHNICAL_SUSTAINABILITY_PILLARS_EN: TechnicalSustainabilityPillar[] = [
  {
    code: '01',
    title: 'Sections & Practical Assignment Management',
    description:
      'Complete system for creating course sections with instant join codes and assigning multi-step practical projects without paperwork.',
    benefitForImpact: 'Enables instructors and initiative coordinators to track cohorts centrally at no cost.',
  },
  {
    code: '02',
    title: '4 Interactive In-Browser Labs (Zero Server Load)',
    description:
      'Executes accounting workbooks, marketing/management models, and Python scripts client-side with local persistence—keeping voluntary hosting costs minimal.',
    benefitForImpact: 'Guarantees sustainable free access for thousands of students nationwide.',
  },
  {
    code: '03',
    title: 'Instant Auto-Grading & Actionable Feedback',
    description:
      'Real-time verification of debit/credit balance, account classification, CAC/ROI/break-even formulas, and Python outputs with clear explanations.',
    benefitForImpact: 'Accelerates self-learning and reduces repetitive manual grading workload.',
  },
  {
    code: '04',
    title: 'Practical Portfolio & Official Exports (PDF / XLSX)',
    description:
      'Transforms student lab work into a verifiable practical portfolio (code, entries, statements, and analyses) ready for universities and employers.',
    benefitForImpact: 'Gives graduates tangible proof of work beyond a theoretical CV.',
  },
];

export const TRANSPARENCY_DISTINCTIONS_EN: TransparencyDistinctionRow[] = [
  {
    category: 'real',
    badge: 'Verified Real Data',
    item: 'Total Active Users & Actually Registered Accounts',
    nature: 'Direct live counts matching the Admin Console and Firestore records during initial operation.',
    scope: 'Represents real accounts only without inflated estimates or demo records.',
  },
  {
    category: 'real',
    badge: 'Verified Real Data',
    item: 'Currently Published Practical Assignments & Real Submissions',
    nature: 'Live count of practical tasks published in the platform and actual student submissions stored in Firestore.',
    scope: 'Reflects actual available hands-on content for objective evaluation.',
  },
  {
    category: 'real',
    badge: 'Built & Operational Infrastructure',
    item: '4 Interactive Labs, 16 Practical Modules & Auto-Grading',
    nature: 'Fully operational, self-funded technical infrastructure accessible for 0 JOD on mobile and desktop.',
    scope: 'Published on the official domain and ready for direct live verification.',
  },
  {
    category: 'illustrative',
    badge: 'Illustrative Simulation Models — Not Live Operational Beneficiary Data',
    item: 'Illustrative Leaderboard (/leaderboard) & Sample Showcase Profiles',
    nature: 'Sample simulation profiles designed to demonstrate how outputs, points, and badges appear in portfolios.',
    scope: 'Excluded completely from real user and impact statistics.',
  },
  {
    category: 'illustrative',
    badge: 'Illustrative Simulation Models — Not Live Operational Beneficiary Data',
    item: 'Sample Companies (/for-companies) & Virtual Sandbox Firm (50,000 JOD)',
    nature: 'Illustrative data showing how employers inspect student deliverables inside the labs.',
    scope: 'Explicitly labeled to prevent any ambiguity during impact reviews.',
  },
];

export function localizePublicMetrics(
  metrics: PublicImpactMetrics,
  locale: 'ar' | 'en'
): PublicImpactMetrics {
  if (locale === 'ar') return metrics;
  return {
    ...metrics,
    stageLabel:
      metrics.stageLabel === 'مرحلة التشغيل الأولي'
        ? 'Initial Operation Stage'
        : metrics.stageLabel,
    studentCostLabel:
      metrics.studentCostLabel.includes('0')
        ? '0 JOD (100% Free Voluntary Initiative)'
        : metrics.studentCostLabel,
  };
}

export function getLocalizedImpactData(locale: 'ar' | 'en') {
  if (locale === 'en') {
    return {
      communityImpactPillars: COMMUNITY_IMPACT_PILLARS_EN,
      portfolioOutputShowcase: PORTFOLIO_OUTPUT_SHOWCASE_EN,
      awardImpactFramework: AWARD_IMPACT_FRAMEWORK_EN,
      sustainabilityRoadmap: SUSTAINABILITY_ROADMAP_EN,
      voluntaryLabScenarios: VOLUNTARY_LAB_SCENARIOS_EN,
      technicalSustainabilityPillars: TECHNICAL_SUSTAINABILITY_PILLARS_EN,
      transparencyDistinctions: TRANSPARENCY_DISTINCTIONS_EN,
    };
  }
  return {
    communityImpactPillars: COMMUNITY_IMPACT_PILLARS,
    portfolioOutputShowcase: PORTFOLIO_OUTPUT_SHOWCASE,
    awardImpactFramework: AWARD_IMPACT_FRAMEWORK,
    sustainabilityRoadmap: SUSTAINABILITY_ROADMAP,
    voluntaryLabScenarios: VOLUNTARY_LAB_SCENARIOS,
    technicalSustainabilityPillars: TECHNICAL_SUSTAINABILITY_PILLARS,
    transparencyDistinctions: TRANSPARENCY_DISTINCTIONS,
  };
}
