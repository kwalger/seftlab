export interface BiText {
  ar: string;
  en: string;
}

export interface KidStoryStep {
  icon: string;
  heading: BiText;
  text: BiText;
}

export interface AcademicPoint {
  badge?: BiText;
  heading: BiText;
  details: BiText;
  subPoints?: BiText[];
}

export interface BucketOption {
  id: string;
  label: BiText;
  hint: BiText;
}

export interface BucketItem {
  id: string;
  prompt: BiText;
  correctBucketId: string;
  whyRight: BiText;
}

export interface BucketLabConfig {
  kind: 'buckets';
  missionTitle: BiText;
  missionInstruction: BiText;
  buckets: BucketOption[];
  items: BucketItem[];
}

export interface TwoStepUsersLabConfig {
  kind: 'two-step-users';
  missionTitle: BiText;
  missionInstruction: BiText;
  usersToClassify: {
    id: string;
    label: BiText;
    correctGroup: 'internal' | 'external';
    whyRight: BiText;
  }[];
  inquiries: {
    id: string;
    question: BiText;
    correctUserId: string;
    options: { id: string; label: BiText }[];
    whyRight: BiText;
  }[];
}

export interface TimelineLabConfig {
  kind: 'timeline';
  missionTitle: BiText;
  missionInstruction: BiText;
  eras: {
    id: string;
    eraTitle: BiText;
    achievementHint: BiText;
    correctOrder: number; // 1..5
    whyOrder: BiText;
  }[];
  checks: {
    id: string;
    prompt: BiText;
    options: { id: string; label: BiText }[];
    correctOptionId: string;
    whyRight: BiText;
  }[];
}

export interface EquationScaleLabConfig {
  kind: 'equation-scale';
  missionTitle: BiText;
  missionInstruction: BiText;
  transactions: {
    id: string;
    stepLabel: BiText;
    story: BiText;
    hint: BiText;
    expectedAssets: number;
    expectedLiabilities: number;
    expectedEquity: number;
    whyBalanced: BiText;
  }[];
  solveChallenge: {
    prompt: BiText;
    givenAssets: number;
    givenLiabilities: number;
    expectedEquity: number;
    explanation: BiText;
  };
}

export interface CaseAuditLabConfig {
  kind: 'case-audit';
  missionTitle: BiText;
  missionInstruction: BiText;
  cases: {
    id: string;
    scenario: BiText;
    question: BiText;
    options: { id: string; label: BiText }[];
    correctOptionId: string;
    whyRight: BiText;
  }[];
}

export interface NumericTask {
  id: string;
  badge: BiText;
  scenario: BiText;
  inputLabel: BiText;
  unitLabel: BiText;
  expectedValue: number;
  hint: BiText;
  whyRight: BiText;
}

export interface DecisionTask {
  id: string;
  badge: BiText;
  scenario: BiText;
  options: { id: string; label: BiText }[];
  correctOptionId: string;
  whyRight: BiText;
}

export interface NumericAndCasesLabConfig {
  kind: 'numeric-and-cases';
  missionTitle: BiText;
  missionInstruction: BiText;
  numericTasks: NumericTask[];
  decisionTasks: DecisionTask[];
}

export interface CoaDocsLabConfig {
  kind: 'coa-docs';
  missionTitle: BiText;
  missionInstruction: BiText;
  docItems: {
    id: string;
    label: BiText;
    correctCategory: 'internal-doc' | 'external-doc' | 'mandatory-book' | 'auxiliary-book';
    whyRight: BiText;
  }[];
  coaRows: {
    id: string;
    accountName: BiText;
    exampleHint: BiText;
    expectedGroup: '1' | '2' | '3' | '4' | '5';
    expectedNormalBalance: 'debit' | 'credit';
    whyRight: BiText;
  }[];
}

export type GuidedLabConfig =
  | BucketLabConfig
  | TwoStepUsersLabConfig
  | TimelineLabConfig
  | EquationScaleLabConfig
  | CaseAuditLabConfig
  | NumericAndCasesLabConfig
  | CoaDocsLabConfig;

export interface GuidedUnit1Module {
  id: number;
  emoji: string;
  durationMinutes: number;
  xpReward: number;
  shortTitle: BiText;
  title: BiText;
  subtitle: BiText;
  kidStoryTitle: BiText;
  kidStorySteps: KidStoryStep[];
  goldenRule: BiText;
  academicPoints: AcademicPoint[];
  lab: GuidedLabConfig;
}

export const UNIT1_GUIDED_MODULES: GuidedUnit1Module[] = [
  // ===========================================================================
  // LESSON 1: Concept & Evolution of Accounting Definitions
  // ===========================================================================
  {
    id: 1,
    emoji: '🧃',
    durationMinutes: 6,
    xpReward: 50,
    shortTitle: { ar: '1. مفهوم المحاسبة وتطورها', en: '1. Accounting Concept & Definitions' },
    title: {
      ar: 'مفهوم المحاسبة وتطور تعريفاتها',
      en: 'Concept of Accounting & Evolution of Definitions',
    },
    subtitle: {
      ar: 'من العلم والفن إلى نظام المعلومات والمسؤولية الاجتماعية',
      en: 'From Science and Art to Information System & Social Responsibility',
    },
    kidStoryTitle: {
      ar: 'تخيّل أنك فتحت دكان عصير صغيراً في الحي! 🍋',
      en: 'Imagine You Opened a Little Lemonade Stand! 🍋',
    },
    kidStorySteps: [
      {
        icon: '📏',
        heading: { ar: 'المحاسبة كـ «علم» = قواعد اللعبة الثابتة', en: 'As a Science = Clear Rules' },
        text: {
          ar: 'قبل أن تبيع أول كوب، تحتاج لقواعد لا يختلف عليها اثنان: كيف نعدّ النقود، وكيف نحسب ثمن الليمون والسكر.',
          en: 'Before selling your first cup, you need consistent principles: how to count cash and track ingredients fairly.',
        },
      },
      {
        icon: '🎨',
        heading: { ar: 'المحاسبة كـ «فن» = مهارتك في ترتيب الدفتر', en: 'As an Art = Recording Skill' },
        text: {
          ar: 'عام 1941 قال الخبراء (AICPA) إن ترتيب كل قرش دخل أو خرج في صفحات أنيقة وتلخيصها وشرح معناها هو «فن ومهارة» بيدك.',
          en: 'In 1941, AICPA defined accounting as the art of recording, classifying, summarizing money events, and interpreting results.',
        },
      },
      {
        icon: '💻',
        heading: { ar: '«نظام للمعلومات» = جهاز يخبرك بالربح لاتخاذ القرار', en: 'As an Information System = Smart Decision Tool' },
        text: {
          ar: 'اليوم ندمج الفواتير داخل نظام مرتب يخبرنا في النهاية: هل ربحنا؟ وما وضع دكاننا؟ هل نفتح فرعاً ثانياً أم نوفر؟',
          en: 'Today it acts as an organized system converting transactions into profit and financial position reports to guide decisions.',
        },
      },
      {
        icon: '🌱',
        heading: { ar: '«المسؤولية الاجتماعية» = لا ننسى مجتمعنا والبيئة', en: 'Social Responsibility = Caring for Society' },
        text: {
          ar: 'إذا ساعد دكانك الأيتام أو قلّل البلاستيك ليحمي البيئة، فالمحاسبة الحديثة تقيس هذا الأثر الجميل أيضاً!',
          en: 'Modern accounting even measures how your venture protects the environment and improves community welfare.',
        },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: المحاسبة بدأت بعلم وفن لترتيب الأرقام، وتطورت لتصبح «نظام معلومات» يخدم قراراتنا وأثرنا في المجتمع.',
      en: 'Golden Rule: Accounting blends scientific rules and recording skill into an information system serving both decisions and society.',
    },
    academicPoints: [
      {
        badge: { ar: 'الاتجاه 1', en: 'View 1' },
        heading: { ar: 'المحاسبة كـ «علم»', en: 'Accounting as a Science' },
        details: {
          ar: 'يرى أصحاب هذا الاتجاه أن المحاسبة علم يقوم على مبادئ وأسس علمية وفلسفة نظرية ومنهج بحث علمي يحدد القواعد التي يجب اتباعها لتسجيل العمليات الاقتصادية وإظهار أثرها.',
          en: 'Views accounting as a discipline grounded in scientific principles, theoretical philosophy, and research methods governing how economic events are recorded.',
        },
      },
      {
        badge: { ar: 'AICPA 1941م', en: 'AICPA 1941' },
        heading: { ar: 'المحاسبة كـ «فن»', en: 'Accounting as an Art' },
        details: {
          ar: 'يُعرّفها المعهد الأمريكي للمحاسبين القانونيين (AICPA عام 1941م) بأنها: «فن تسجيل وتبويب وتلخيص العمليات والأحداث ذات الطابع المالي وتفسير النتائج الناتجة عنها».',
          en: 'Defined by AICPA (1941) as the art of recording, classifying, summarizing financial transactions and events, and interpreting the results.',
        },
      },
      {
        badge: { ar: 'الاتجاه 3', en: 'View 3' },
        heading: { ar: 'المحاسبة كـ «علم وفن معاً»', en: 'Both a Science & an Art' },
        details: {
          ar: 'تجمع بين الأسس العلمية والقواعد النظرية من جهة، والمهارة التطبيقية والتنفيذية في مسك الدفاتر واستخراج النتائج من جهة أخرى.',
          en: 'Combines scientific foundations and rules on one hand with hands-on bookkeeping and reporting craft on the other.',
        },
      },
      {
        badge: { ar: 'التعريف الحديث', en: 'Modern View' },
        heading: { ar: 'المحاسبة كـ «نظام للمعلومات»', en: 'Accounting as an Information System' },
        details: {
          ar: 'يتكون من مجموعة من المفاهيم والفروض والمبادئ والسياسات المحاسبية التي تُستخدم في تحليل، تسجيل، تبويب، وتلخيص العمليات المالية بهدف قياس نتائج أعمال المشروع (من ربح أو خسارة) خلال فترة زمنية، وبيان مركزه المالي، وتوصيل هذه المعلومات لمستخدمي القوائم لمساعدتهم في اتخاذ القرارات الاقتصادية.',
          en: 'A framework of concepts, assumptions, principles, and conventions used to analyze, record, classify, and summarize transactions to measure profit/loss and financial position and deliver decision-useful information.',
        },
      },
      {
        badge: { ar: 'الامتداد الحديث', en: 'Social Extension' },
        heading: { ar: 'محاسبة المسؤولية الاجتماعية', en: 'Social Responsibility Accounting' },
        details: {
          ar: 'امتداد حديث للمحاسبة لقياس الأداء الاجتماعي والمساهمة في تطوير المجتمع وتوجيه سلوك قطاعات الاقتصاد القومي وتحقيق الرفاهية.',
          en: 'A modern extension measuring social performance, community contributions, national economic alignment, and public welfare.',
        },
      },
    ],
    lab: {
      kind: 'buckets',
      missionTitle: {
        ar: 'مختبر التصنيف: أي تعريف يناسب كل موقف؟',
        en: 'Classification Lab: Which Accounting View Matches Each Case?',
      },
      missionInstruction: {
        ar: 'اقرأ كل موقف واقعي، ثم اختر التعريف المحاسبي الأدق له من الأزرار تحت كل بطاقة.',
        en: 'Read each real-life situation and tap the exact accounting definition it illustrates.',
      },
      buckets: [
        {
          id: 'science',
          label: { ar: 'كـ «علم»', en: 'As Science' },
          hint: { ar: 'مبادئ وفلسفة نظرية ومنهج بحث', en: 'Theoretical rules & research' },
        },
        {
          id: 'art',
          label: { ar: 'كـ «فن» (AICPA 1941)', en: 'As Art (1941)' },
          hint: { ar: 'تسجيل وتبويب وتلخيص وتفسير النتائج', en: 'Recording, summarizing & interpreting' },
        },
        {
          id: 'both',
          label: { ar: 'علم وفن معاً', en: 'Science & Art' },
          hint: { ar: 'قواعد نظرية + مهارة مسك الدفاتر', en: 'Theory + hands-on execution' },
        },
        {
          id: 'system',
          label: { ar: 'نظام معلومات (حديث)', en: 'Info System' },
          hint: { ar: 'قياس الربح والمركز وتوصيله للقرارات', en: 'Measures results & informs decisions' },
        },
        {
          id: 'social',
          label: { ar: 'مسؤولية اجتماعية', en: 'Social Resp.' },
          hint: { ar: 'الأثر المجتمعي والبيئي والرفاهية', en: 'Community & welfare impact' },
        },
      ],
      items: [
        {
          id: 'def-1',
          prompt: {
            ar: 'وضع باحثون معادلة ونظرية علمية تشرح كيف يؤثر كل مصروف على ثروة الشركة وفق منهج بحث.',
            en: 'Researchers establish a theoretical framework explaining how every expense impacts equity.',
          },
          correctBucketId: 'science',
          whyRight: {
            ar: 'لأنه يركّز على الأسس العلمية والفلسفة النظرية ومنهج البحث العلمي.',
            en: 'Because it focuses on theoretical principles, scientific method, and underlying rules.',
          },
        },
        {
          id: 'def-2',
          prompt: {
            ar: 'تطبيق تعريف عام 1941م (AICPA): قيام المحاسب بمهارة بتسجيل فواتير اليوم، تبويبها، تلخيصها، وتفسير نتائجها.',
            en: 'Applying the 1941 AICPA formula: skillfully recording invoices, classifying, summarizing, and interpreting results.',
          },
          correctBucketId: 'art',
          whyRight: {
            ar: 'هذا هو نص تعريف المعهد الأمريكي للمحاسبين القانونيين (AICPA عام 1941م) للمحاسبة كـ «فن».',
            en: 'This matches the exact 1941 AICPA wording defining accounting as an art.',
          },
        },
        {
          id: 'def-3',
          prompt: {
            ar: 'جمعت المحاسبة سلمى بين فهم القوانين المحاسبية النظرية وبين براعتها التنفيذية في تنظيم الدفاتر واستخراج الجداول.',
            en: 'Salma combines deep theoretical knowledge with practical bookkeeping craft in extracting ledgers.',
          },
          correctBucketId: 'both',
          whyRight: {
            ar: 'الجمع بين الأسس النظرية والمهارة التطبيقية في مسك الدفاتر يعكس المحاسبة كـ «علم وفن معاً».',
            en: 'Combining rules (science) with practical bookkeeping mastery (art).',
          },
        },
        {
          id: 'def-4',
          prompt: {
            ar: 'استخدمت الشركة برنامجاً يتبّع الفروض والمبادئ لإنتاج قوائم تقيس الربح والمركز المالي ليقرر البنك منحها قرضاً.',
            en: 'A company converts assumptions and recorded data into profit and position statements so a bank can decide on a loan.',
          },
          correctBucketId: 'system',
          whyRight: {
            ar: 'المعالجة وفق المفاهيم والمبادئ لقياس الربح والمركز المالي وتوصيل المعلومات لمتخذي القرارات هو التعريف الحديث «نظام معلومات».',
            en: 'Processing data via standards to measure profit/position and communicate to decision-makers defines an Information System.',
          },
        },
        {
          id: 'def-5',
          prompt: {
            ar: 'أعدّ المصنع تقريراً يقيس تكلفة فلاتر تنقية الهواء وحملات توظيف الشباب ودورها في رفاهية المجتمع.',
            en: 'A factory measures spending on clean-air filters and community training programs to report public welfare impact.',
          },
          correctBucketId: 'social',
          whyRight: {
            ar: 'قياس الأداء الاجتماعي ومساهمة المشروع في تطوير المجتمع والرفاهية هو جوهر «محاسبة المسؤولية الاجتماعية».',
            en: 'Measuring social impact, community development, and public welfare defines Social Responsibility Accounting.',
          },
        },
      ],
    },
  },

  // ===========================================================================
  // LESSON 2: Objectives & The Four Financial Statements
  // ===========================================================================
  {
    id: 2,
    emoji: '📸',
    durationMinutes: 6,
    xpReward: 50,
    shortTitle: { ar: '2. أهداف المحاسبة والقوائم الأربع', en: '2. Objectives & 4 Statements' },
    title: {
      ar: 'أهداف المحاسبة المالية ومخرجاتها (القوائم المالية الأربع)',
      en: 'Financial Accounting Objectives & the 4 Financial Statements',
    },
    subtitle: {
      ar: 'كيف تحصل على 4 صور واضحة لصحة أي مشروع؟',
      en: 'How the 4 Financial Statements Give a Complete Health Check',
    },
    kidStoryTitle: {
      ar: 'ألبوم صور المشروع: 4 تقارير تحكي كل شيء! 📷',
      en: 'Your Business Photo Album: 4 Smart Reports! 📷',
    },
    kidStorySteps: [
      {
        icon: '💰',
        heading: { ar: '1. قائمة الدخل = هل فزنا أم خسرنا في المباراة؟', en: '1. Income Statement = Scoreboard' },
        text: {
          ar: 'نضع كل ما بعناه من عصير، ونطرح ثمن الليمون والأكواب خلال الشهر. الباقي هو «الربح أو الخسارة»!',
          en: 'Lists revenue earned minus costs spent over a period to show Profit or Loss.',
        },
      },
      {
        icon: '🪴',
        heading: { ar: '2. التغير في حقوق الملكية = كيف كبر نصيب المالك؟', en: '2. Changes in Equity = Owner Slice Growth' },
        text: {
          ar: 'تخبر المالك: كم كان مالك في البداية؟ وكم زاد بالربح أو الاستثمار؟ وكم نقص لو أخذت مصروفاً شخصياً؟',
          en: 'Tracks how the owner’s stake grew with profit or extra capital and shrank with withdrawals.',
        },
      },
      {
        icon: '⚖️',
        heading: { ar: '3. المركز المالي (الميزانية) = صورة فوتوغرافية لليوم', en: '3. Balance Sheet = Today Snapshot' },
        text: {
          ar: 'توقف الزمن في لحظة واحدة لتسأل: ماذا نملك (أصول)؟ وكم علينا للناس (التزامات)؟ وما صافي حقنا؟',
          en: 'Freezes time at a single date to show what we Own (Assets) and Owe (Liabilities).',
        },
      },
      {
        icon: '🚰',
        heading: { ar: '4. التدفقات النقدية = أين ذهب الكاش فعلاً؟', en: '4. Cash Flows = Cash In & Out' },
        text: {
          ar: 'أحياناً نبيع بالدين ولا يوجد كاش في الصندوق! هذه القائمة تراقب «الكاش الحقيقي» الداخل والخارج لتوفير السيولة.',
          en: 'Follows real cash entering and leaving so we never run dry on liquidity.',
        },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: الهدف الأساسي إعداد التقارير لمتخذي القرار، ومخرجاتها 4 قوائم متكاملة (الدخل، حقوق الملكية، المركز المالي، والتدفقات النقدية).',
      en: 'Golden Rule: Accounting’s core objective is decision-making via 4 statements: Income, Equity Changes, Financial Position, and Cash Flows.',
    },
    academicPoints: [
      {
        badge: { ar: 'الهدف الأساسي', en: 'Core Goal' },
        heading: { ar: 'خدمة متخذي القرارات', en: 'Serving Decision-Makers' },
        details: {
          ar: 'الهدف الأساسي للمحاسبة المالية هو إعداد التقارير المالية لخدمة متخذي القرارات وتزويدهم بالمعلومات الملائمة والموثوقة.',
          en: 'The primary objective is preparing financial reports to supply decision-makers with reliable information.',
        },
      },
      {
        badge: { ar: 'قائمة 1', en: 'Statement 1' },
        heading: { ar: 'قائمة الدخل', en: 'Income Statement' },
        details: {
          ar: 'قياس نتائج أعمال المشروع من ربح أو خسارة خلال فترة زمنية معينة (بمقابلة الإيرادات بالمصروفات).',
          en: 'Measures business results (profit or loss) during a specific period of time.',
        },
      },
      {
        badge: { ar: 'قائمة 2', en: 'Statement 2' },
        heading: { ar: 'قائمة التغير في حقوق الملكية', en: 'Statement of Changes in Equity' },
        details: {
          ar: 'بيان ما طرأ على حقوق أصحاب المشروع من تغيرات خلال الفترة (مثل الاستثمارات الإضافية، صافي الربح، والمسحوبات).',
          en: 'Shows all changes in owners’ equity over the reporting period.',
        },
      },
      {
        badge: { ar: 'قائمة 3', en: 'Statement 3' },
        heading: { ar: 'قائمة المركز المالي (الميزانية)', en: 'Statement of Financial Position (Balance Sheet)' },
        details: {
          ar: 'تصوير الوضع المالي وقياس الموجودات (الأصول) والالتزامات وحقوق الملكية في لحظة زمنية معينة.',
          en: 'Captures financial position by measuring Assets and Liabilities at a specific point in time.',
        },
      },
      {
        badge: { ar: 'قائمة 4', en: 'Statement 4' },
        heading: { ar: 'قائمة التدفقات النقدية', en: 'Statement of Cash Flows' },
        details: {
          ar: 'قياس موقف السيولة وتدفق النقد الداخل والخارج خلال الفترة الزمنية.',
          en: 'Measures liquidity position by tracking cash inflows and outflows during the period.',
        },
      },
    ],
    lab: {
      kind: 'buckets',
      missionTitle: {
        ar: 'مختبر التوجيه: أي قائمة مالية تجيب عن السؤال؟',
        en: 'Routing Lab: Which Financial Statement Answers Each Question?',
      },
      missionInstruction: {
        ar: 'أمامك 6 تساؤلات من مديرين ومستثمرين. وجّه كل سؤال إلى القائمة المالية الصحيحة.',
        en: 'Match each executive or investor question to the right financial statement.',
      },
      buckets: [
        {
          id: 'income',
          label: { ar: 'قائمة الدخل', en: 'Income Statement' },
          hint: { ar: 'ربح أو خسارة خلال فترة', en: 'Profit / Loss over time' },
        },
        {
          id: 'equity',
          label: { ar: 'التغير في حقوق الملكية', en: 'Changes in Equity' },
          hint: { ar: 'نمو وتغيرات حق المالكين', en: 'Changes in owner share' },
        },
        {
          id: 'balance',
          label: { ar: 'المركز المالي (الميزانية)', en: 'Balance Sheet' },
          hint: { ar: 'أصول والتزامات بلحظة زمنية', en: 'Assets & Liabilities snapshot' },
        },
        {
          id: 'cash',
          label: { ar: 'التدفقات النقدية', en: 'Cash Flows' },
          hint: { ar: 'السيولة والكاش الداخل والخارج', en: 'Liquidity & real cash' },
        },
      ],
      items: [
        {
          id: 'fs-1',
          prompt: {
            ar: '«هل حققنا أرباحاً أم تكبدنا خسائر خلال الربع الأخير من العام؟»',
            en: '"Did we generate a profit or suffer a loss over the last quarter?"',
          },
          correctBucketId: 'income',
          whyRight: {
            ar: 'قائمة الدخل هي المسؤولة عن قياس نتائج الأعمال (الربح أو الخسارة) خلال فترة زمنية.',
            en: 'The Income Statement measures profit or loss over a time period.',
          },
        },
        {
          id: 'fs-2',
          prompt: {
            ar: '«كم قيمة الأراضي والمعدات التي نملكها اليوم بتاريخ 31/12 مقارنة بالديون التي علينا للبنك؟»',
            en: '"What are our total assets today vs. bank liabilities as of Dec 31?"',
          },
          correctBucketId: 'balance',
          whyRight: {
            ar: 'قائمة المركز المالي (الميزانية) تصوّر الموجودات والالتزامات في لحظة زمنية معينة.',
            en: 'The Balance Sheet reports Assets and Liabilities at a single point in time.',
          },
        },
        {
          id: 'fs-3',
          prompt: {
            ar: '«رغم أن لدينا أرباحاً دفترية، كم دخلنا من الكاش الفعلي وهل تكفينا السيولة لدفع الرواتب؟»',
            en: '"Even with accounting profit, how much real cash entered and is liquidity enough for payroll?"',
          },
          correctBucketId: 'cash',
          whyRight: {
            ar: 'قائمة التدفقات النقدية تقيس موقف السيولة وتدفق النقد الداخل والخارج خلال الفترة.',
            en: 'Cash Flows measure liquidity and actual cash inflows/outflows.',
          },
        },
        {
          id: 'fs-4',
          prompt: {
            ar: '«كيف ارتفع نصيب ملاك المشروع من 50,000 د.أ في بداية السنة إلى 62,000 د.أ في نهايتها؟»',
            en: '"Why did owners’ equity grow from 50,000 JOD at start of year to 62,000 JOD at year-end?"',
          },
          correctBucketId: 'equity',
          whyRight: {
            ar: 'قائمة التغير في حقوق الملكية تبيّن التغيرات التي طرأت على حقوق أصحاب المشروع خلال الفترة.',
            en: 'Changes in Equity explain how the owners’ stake changed during the period.',
          },
        },
        {
          id: 'fs-5',
          prompt: {
            ar: '«ما إجمالي الإيرادات والمصروفات التشغيلية لعام 2026 بالكامل؟»',
            en: '"What were total revenues and operating expenses for the full year 2026?"',
          },
          correctBucketId: 'income',
          whyRight: {
            ar: 'الإيرادات والمصروفات تُعرض في قائمة الدخل لاستخراج نتيجة النشاط.',
            en: 'Revenues and expenses live inside the Income Statement.',
          },
        },
        {
          id: 'fs-6',
          prompt: {
            ar: '«ما مقدار النقد المدفوع لشراء آلة جديدة والنقد المقبوض من القرض هذا الشهر؟»',
            en: '"How much cash was paid for a new machine and received from a loan this month?"',
          },
          correctBucketId: 'cash',
          whyRight: {
            ar: 'حركة الكاش الداخل والخارج (تشغيلي، استثماري، تمويلي) تظهر في قائمة التدفقات النقدية.',
            en: 'Cash receipts and disbursements are measured in the Statement of Cash Flows.',
          },
        },
      ],
    },
  },

  // ===========================================================================
  // LESSON 3: Users of Accounting Information (Internal vs External)
  // ===========================================================================
  {
    id: 3,
    emoji: '👥',
    durationMinutes: 7,
    xpReward: 60,
    shortTitle: { ar: '3. مستخدمو المعلومات المحاسبية', en: '3. Users of Accounting Info' },
    title: {
      ar: 'مستخدمو المعلومات المحاسبية (الداخليون والخارجيون)',
      en: 'Users of Accounting Information (Internal & External)',
    },
    subtitle: {
      ar: 'من يقرأ أرقام المشروع؟ ولماذا يحتاجها كل طرف؟',
      en: 'Who Reads Financial Reports and What Each Stakeholder Needs',
    },
    kidStoryTitle: {
      ar: 'أهل البيت والضيوف: من يقرأ دفتر علامات المشروع؟ 🏠',
      en: 'Family Inside vs. Guests Outside: Who Checks the Report Card? 🏠',
    },
    kidStorySteps: [
      {
        icon: '🔑',
        heading: { ar: 'أهل البيت (المستخدمون الداخليون) = 3 أطراف', en: 'Inside the House (Internal Users) = 3' },
        text: {
          ar: 'يعيشون داخل الشركة كل يوم: (1) الملاك ليتأكدوا أن استثمارهم ناجح، (2) الإدارة لتخطط وتراقب، (3) الموظفون ليطمئنوا على رواتبهم ومكافآتهم.',
          en: 'Work inside the enterprise: Owners, Management (planning & control), and Employees (job security & bonuses).',
        },
      },
      {
        icon: '🌐',
        heading: { ar: 'الضيوف من الخارج (المستخدمون الخارجيون) = 6 أطراف', en: 'Outside Stakeholders (External Users) = 6' },
        text: {
          ar: 'يراقبون القوائم المنشورة من الخارج ليقرروا: المستثمرون لشراء الأسهم، البنوك (الدائنون) للتأكد من سداد القرض، والمحللون الماليون لإعطاء النصيحة.',
          en: 'External decision-makers: Potential Investors, Creditors/Lenders, Financial Analysts, Labor Unions, Tax Authorities, and Customers.',
        },
      },
      {
        icon: '🏛️',
        heading: { ar: 'الضرائب، النقابات، والعملاء', en: 'Government, Unions & Customers' },
        text: {
          ar: 'دائرة الضريبة تحسب الضريبة بدقة، والنقابات تحمي حقوق العمال، والعملاء يتأكدون أن الشركة مستمرة ولن تختفي بعد ضمان المنتج!',
          en: 'Tax authorities compute fair taxes, unions guard worker pay, and customers verify long-term product continuity.',
        },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: المستخدمون نوعان — داخليون (ملاك، إدارة، موظفون) وخارجيون (مستثمرون، دائنون، محللون، نقابات، حكومة/ضريبة، عملاء).',
      en: 'Golden Rule: Accounting serves 3 internal groups (owners, management, staff) and 6 external groups (investors, creditors, analysts, unions, tax authorities, customers).',
    },
    academicPoints: [
      {
        badge: { ar: 'داخليون (3)', en: 'Internal (3)' },
        heading: { ar: 'المستخدمون الداخليون للمعلومات', en: 'Internal Users' },
        details: {
          ar: 'أطراف داخل الهيكل التنظيمي يستخدمون التقارير اليومية والدورية لاتخاذ قرارات تشغيلية ومراقبة الاستثمار:',
          en: 'Parties inside the organization using financial information for daily management, control, and employment security:',
        },
        subPoints: [
          {
            ar: 'ملاك المشروع: لمعرفة نتائج استثماراتهم ومدى كفاءة الإدارة وقدرة المشروع على الاستمرار.',
            en: 'Owners: assess investment returns, management efficiency, and continuity.',
          },
          {
            ar: 'إدارة المشروع: لتخطيط العمليات، والرقابة، وضمان تحقيق الأهداف.',
            en: 'Management: plan operations, enforce controls, and reach targets.',
          },
          {
            ar: 'الموظفون والعاملون: للاطمئنان على استقرار وظائفهم ومتابعة استحقاقاتهم ومكافآتهم.',
            en: 'Employees: evaluate job stability, entitlements, and bonuses.',
          },
        ],
      },
      {
        badge: { ar: 'خارجيون (6)', en: 'External (6)' },
        heading: { ar: 'المستخدمون الخارجيون للمعلومات', en: 'External Users' },
        details: {
          ar: 'أطراف خارج المنشأة يعتمدون على القوائم المالية المنشورة لتقييم تعاملاتهم الاقتصادية والقانونية:',
          en: 'Outside parties relying on published financial statements to guide lending, investment, regulatory, and purchasing decisions:',
        },
        subPoints: [
          {
            ar: 'المستثمرون المحتملون: لتوجيه استثماراتهم في شراء الأسهم.',
            en: 'Potential Investors: decide whether to invest or buy shares.',
          },
          {
            ar: 'الدائنون والمقرضون: للتأكد من قدرة المنشأة على توليد السيولة لسداد الالتزامات والفوائد في مواعيدها.',
            en: 'Creditors & Lenders: check liquidity to repay loans and interest on time.',
          },
          {
            ar: 'المحللون الماليون: لتقديم المشورة للمستثمرين حول تداول الأسهم والسندات.',
            en: 'Financial Analysts: advise investors on trading stocks and bonds.',
          },
          {
            ar: 'اتحادات ونقابات العمال: لمتابعة التزام المنشأة بحقوق العمال وسداد أجورهم.',
            en: 'Labor Unions: monitor compliance with worker rights and wage payments.',
          },
          {
            ar: 'الجهات الحكومية (مثل دائرة ضريبة الدخل): لتحديد الأرباح بدقة واحتساب الضرائب المستحقة.',
            en: 'Government Agencies (e.g. Tax Dept): verify profits accurately to assess due taxes.',
          },
          {
            ar: 'العملاء: للتأكد من قدرة المنشأة على الاستمرار في توفير المنتجات بالأسواق.',
            en: 'Customers: verify long-term product continuity and warranty reliability.',
          },
        ],
      },
    ],
    lab: {
      kind: 'two-step-users',
      missionTitle: {
        ar: 'مختبر أصحاب المصلحة (مرحلتان): داخلي أم خارجي؟ وما حاجته؟',
        en: 'Stakeholder Lab (2 Steps): Internal vs. External & Specific Needs',
      },
      missionInstruction: {
        ar: 'في المرحلة الأولى صنّف الأطراف التسعة إلى (داخلي / خارجي)، ثم في المرحلة الثانية طابق 4 طلبات حقيقية مع الطرف الصحيح.',
        en: 'Step 1: Classify all 9 stakeholder groups. Step 2: Match 4 real workplace inquiries to the exact user.',
      },
      usersToClassify: [
        {
          id: 'owners',
          label: { ar: 'ملاك المشروع', en: 'Project Owners' },
          correctGroup: 'internal',
          whyRight: { ar: 'ملاك المشروع داخل المنشأة يتابعون نتائج استثماراتهم وكفاءة الإدارة.', en: 'Owners are internal stakeholders evaluating returns & management.' },
        },
        {
          id: 'management',
          label: { ar: 'إدارة المشروع', en: 'Management' },
          correctGroup: 'internal',
          whyRight: { ar: 'الإدارة تستخدم التقارير داخلياً للتخطيط والرقابة وتحقيق الأهداف.', en: 'Management works internally on planning and control.' },
        },
        {
          id: 'employees',
          label: { ar: 'الموظفون والعاملون', en: 'Employees & Staff' },
          correctGroup: 'internal',
          whyRight: { ar: 'العاملون داخل المنشأة يطمئنون على استقرار وظائفهم ومكافآتهم.', en: 'Employees belong to internal users tracking stability & rewards.' },
        },
        {
          id: 'investors',
          label: { ar: 'المستثمرون المحتملون', en: 'Potential Investors' },
          correctGroup: 'external',
          whyRight: { ar: 'من الخارج يقيّمون الجدوى قبل شراء الأسهم.', en: 'Outside parties evaluating share purchases.' },
        },
        {
          id: 'creditors',
          label: { ar: 'الدائنون والمقرضون (البنوك)', en: 'Creditors & Lenders' },
          correctGroup: 'external',
          whyRight: { ar: 'أطراف خارجية تتحقق من قدرة المنشأة على سداد الالتزامات والفوائد.', en: 'External lenders checking cash liquidity to repay debt.' },
        },
        {
          id: 'analysts',
          label: { ar: 'المحللون الماليون', en: 'Financial Analysts' },
          correctGroup: 'external',
          whyRight: { ar: 'خبراء خارجيون يقدمون المشورة للمستثمرين حول الأسهم والسندات.', en: 'External experts advising investors on securities.' },
        },
        {
          id: 'unions',
          label: { ar: 'اتحادات ونقابات العمال', en: 'Labor Unions' },
          correctGroup: 'external',
          whyRight: { ar: 'جهات خارجية تراقب التزام المنشأة بسداد الأجور وحقوق العمال.', en: 'External unions monitoring wage and labor compliance.' },
        },
        {
          id: 'tax',
          label: { ar: 'الجهات الحكومية (ضريبة الدخل)', en: 'Tax & Gov Authorities' },
          correctGroup: 'external',
          whyRight: { ar: 'جهات رقابية خارجية تحدد الأرباح وتحتسب الضرائب المستحقة.', en: 'External regulatory bodies calculating tax liability.' },
        },
        {
          id: 'customers',
          label: { ar: 'العملاء', en: 'Customers' },
          correctGroup: 'external',
          whyRight: { ar: 'أطراف خارجية تطمئن إلى استمرار المنشأة في توفير المنتجات.', en: 'External buyers checking business continuity.' },
        },
      ],
      inquiries: [
        {
          id: 'inq-1',
          question: {
            ar: 'طلب من طرف يسأل: «هل تستطيع هذه الشركة توليد سيولة نقدية كافية لسداد أقساط القرض وفوائده في موعدها؟»',
            en: '"Can this firm generate enough liquidity to repay loan principal and interest on time?"',
          },
          correctUserId: 'creditors',
          options: [
            { id: 'creditors', label: { ar: 'الدائنون والمقرضون', en: 'Creditors & Lenders' } },
            { id: 'customers', label: { ar: 'العملاء', en: 'Customers' } },
            { id: 'tax', label: { ar: 'دائرة ضريبة الدخل', en: 'Tax Department' } },
          ],
          whyRight: {
            ar: 'الدائنون والمقرضون يركّزون على قدرة المنشأة على توليد السيولة لسداد الالتزامات والفوائد في مواعيدها.',
            en: 'Creditors focus specifically on debt & interest repayment liquidity.',
          },
        },
        {
          id: 'inq-2',
          question: {
            ar: 'خطاب رسمي يطلب القوائم لتحديد الأرباح بدقة واحتساب الضرائب المستحقة قانوناً:',
            en: '"We need verified profit figures to accurately compute taxes due by law."',
          },
          correctUserId: 'tax',
          options: [
            { id: 'analysts', label: { ar: 'المحللون الماليون', en: 'Financial Analysts' } },
            { id: 'tax', label: { ar: 'الجهات الحكومية (ضريبة الدخل)', en: 'Gov Agencies (Income Tax)' } },
            { id: 'employees', label: { ar: 'الموظفون', en: 'Employees' } },
          ],
          whyRight: {
            ar: 'الجهات الحكومية مثل دائرة ضريبة الدخل تفحص الأرباح لاحتساب الضرائب المستحقة.',
            en: 'Tax departments audit profit figures to levy statutory taxes.',
          },
        },
        {
          id: 'inq-3',
          question: {
            ar: 'فريق يبحث في الاستقرار الوظيفي وصرف الاستحقاقات والمكافآت السنوية:',
            en: '"We want assurance over job stability and annual bonus payouts."',
          },
          correctUserId: 'employees',
          options: [
            { id: 'employees', label: { ar: 'الموظفون والعاملون', en: 'Employees & Staff' } },
            { id: 'investors', label: { ar: 'المستثمرون المحتملون', en: 'Potential Investors' } },
            { id: 'customers', label: { ar: 'العملاء', en: 'Customers' } },
          ],
          whyRight: {
            ar: 'الموظفون والعاملون (داخليون) يتابعون استقرار وظائفهم ومكافآتهم، أما النقابات فهي جهة خارجية تراقب الحقوق.',
            en: 'Internal employees track job stability and bonuses directly.',
          },
        },
        {
          id: 'inq-4',
          question: {
            ar: 'خبير يدرس البيانات ليقدّم المشورة للناس حول شراء أو بيع الأسهم والسندات:',
            en: '"Evaluating company data to advise clients on buying or selling stocks and bonds."',
          },
          correctUserId: 'analysts',
          options: [
            { id: 'management', label: { ar: 'إدارة المشروع', en: 'Management' } },
            { id: 'analysts', label: { ar: 'المحللون الماليون', en: 'Financial Analysts' } },
            { id: 'unions', label: { ar: 'اتحادات العمال', en: 'Labor Unions' } },
          ],
          whyRight: {
            ar: 'المحللون الماليون يقدمون المشورة للمستثمرين حول تداول الأسهم والسندات.',
            en: 'Financial analysts guide investors on equity and bond trading.',
          },
        },
      ],
    },
  },

  // ===========================================================================
  // LESSON 4: Historical Evolution of Accounting
  // ===========================================================================
  {
    id: 4,
    emoji: '🏺',
    durationMinutes: 7,
    xpReward: 60,
    shortTitle: { ar: '4. التطور التاريخي للمحاسبة', en: '4. History of Accounting' },
    title: {
      ar: 'التطور التاريخي للمحاسبة عبر العصور',
      en: 'Historical Evolution of Accounting Through Ages',
    },
    subtitle: {
      ar: 'من الآشوريين والفراعنة إلى الحضارة الإسلامية ولوكا باسيليو وERP',
      en: 'From Assyrians & Pharaohs to Islamic Finance, Luca Pacioli & Modern ERP',
    },
    kidStoryTitle: {
      ar: 'رحلة عبر آلة الزمن: كيف اخترع البشر دفتر الحسابات؟ ⏳',
      en: 'Time Machine Adventure: How Humanity Built Accounting! ⏳',
    },
    kidStorySteps: [
      {
        icon: '🪨',
        heading: { ar: '1. الآشوريون (3500–4000 ق.م) والفراعنة 🌾', en: '1. Assyrians & Ancient Egypt' },
        text: {
          ar: 'الآشوريون حصروا أملاك الملوك وأجور الجند والماشية، والفراعنة ضبطوا مخازن القمح (صوامع الغلال) على ورق البردي!',
          en: 'Assyrians tracked royal property and cattle wages (3500–4000 BC); Pharaohs recorded grain silos on papyrus.',
        },
      },
      {
        icon: '🕌',
        heading: { ar: '2. الحضارة الإسلامية: الصفر والحول والدواوين ✨', en: '2. Islamic Golden Age Innovations' },
        text: {
          ar: 'استبدل المسلمون الحروف بالأرقام العربية والصفر، وجعلوا «الحول» (سنة الزكاة) أساس السنة المالية، وقسموا المال لعروض وأثمان، وأنشأ عمر بن الخطاب الدواوين!',
          en: 'Introduced Arabic numerals & zero, used Zakat Hawl (1 year) inspiring the accounting period, and organized Omar ibn Al-Khattab’s Diwans.',
        },
      },
      {
        icon: '📖',
        heading: { ar: '3. لوكا باسيليو (1494م) والمدينة والدائن', en: '3. Luca Pacioli (1494) Double-Entry' },
        text: {
          ar: 'نشر الإيطالي لوكا باسيليو كتاب القيد المزدوج عام 1494م معترفاً بفضل الحضارة العربية والإسلامية وتجار البندقية.',
          en: 'Published Double-Entry in 1494 while crediting Arab-Islamic scholars and Venetian merchants.',
        },
      },
      {
        icon: '🤖',
        heading: { ar: '4. المصانع الكبرى وأنظمة ERP اليوم', en: '4. Industrial Age & Modern ERP' },
        text: {
          ar: 'مع المصانع وشركات المساهمة انفصل المالك عن المدير، وتطورت المحاسبة إلى المعايير الدولية والأنظمة المحوسبة وERP.',
          en: 'Corporations separated ownership from management, driving computerized accounting, IFRS standards, and ERP systems.',
        },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: المحاسبة تطورت عبر 5 محطات كبرى: الآشوريون (3500–4000 ق.م) -> الفراعنة -> الحضارة الإسلامية (الصفر والحول والدواوين) -> لوكا باسيليو (1494م) -> الثورة الصناعية وERP.',
      en: 'Golden Rule: Accounting evolved through 5 eras: Assyrians -> Pharaohs -> Islamic Civilization -> Luca Pacioli (1494) -> Industrial & ERP Era.',
    },
    academicPoints: [
      {
        badge: { ar: '3500–4000 ق.م', en: '3500–4000 BC' },
        heading: { ar: 'الحضارات القديمة: الآشوريون والفراعنة', en: 'Ancient Civilizations' },
        details: {
          ar: 'بدأت بوادر المحاسبة لحفظ الممتلكات والمخزون الغذائي:',
          en: 'Early accounting guarded royal assets, army pay, and grain reserves:',
        },
        subPoints: [
          {
            ar: 'الآشوريون (3500–4000 ق.م): حصر ممتلكات الملوك وتسجيل أجور الجند والماشية.',
            en: 'Assyrians (3500–4000 BC): tracked royal possessions, army wages, and livestock.',
          },
          {
            ar: 'الفراعنة (مصر القديمة): ضبط صوامع الغلال وإدارة المخازن واستخدام ورق البردي في التوثيق.',
            en: 'Ancient Egypt: controlled grain silos, inventory, and recorded on papyrus.',
          },
        ],
      },
      {
        badge: { ar: 'إسهام ريادي', en: 'Core Contribution' },
        heading: { ar: 'الحضارة الإسلامية', en: 'Islamic Civilization' },
        details: {
          ar: 'أرست قواعد حسابية وتنظيمية سبقت العصر الحديث بعدة قرون:',
          en: 'Established foundational mathematical and fiscal practices centuries ahead:',
        },
        subPoints: [
          {
            ar: 'استخدام الأرقام العربية والصفر بدلاً من الحروف الأبجدية، مما أحدث ثورة حسابية.',
            en: 'Arabic numerals & zero replaced alphabetic numbers, revolutionizing calculation.',
          },
          {
            ar: 'مفهوم «الحول» في الزكاة (مرور سنة كاملة)، وهو الأساس التاريخي لفرض الفترة المحاسبية.',
            en: 'Zakat "Hawl" (one full lunar year) — the historical root of the Accounting Period assumption.',
          },
          {
            ar: 'تقسيم المال إلى عروض وأثمان، وتقسيم الأصول إلى متداولة وغير متداولة.',
            en: 'Categorized wealth into trade goods and money, separating current vs. non-current assets.',
          },
          {
            ar: 'إنشاء الدواوين المتخصصة في عهد الخليفة عمر بن الخطاب (ديوان الواردات، ديوان الصدقات، ديوان الخراج، ديوان الجند).',
            en: 'Specialized Diwans under Caliph Omar ibn Al-Khattab (Revenues, Alms, Land Tax, Army).',
          },
        ],
      },
      {
        badge: { ar: '1494م', en: '1494 AD' },
        heading: { ar: 'القيد المزدوج — لوكا باسيليو', en: 'Double-Entry — Luca Pacioli' },
        details: {
          ar: 'نشره الإيطالي لوكا باسيليو (Luca Pacioli) عام 1494م، وأقرّ فيه بالاستفادة من الحضارة العربية والإسلامية وتجار البندقية.',
          en: 'Published by Luca Pacioli in 1494 AD, acknowledging his debt to Arab-Islamic civilization and Venetian merchants.',
        },
      },
      {
        badge: { ar: 'القرن 19–21', en: 'Modern Era' },
        heading: { ar: 'الثورة الصناعية والحديثة', en: 'Industrial & Modern Computerized Era' },
        details: {
          ar: 'ظهور شركات الأموال والمساهمة وانفصال الملكية عن الإدارة، وتطور معايير المحاسبة والأنظمة المحوسبة وتخطيط موارد المؤسسات (ERP).',
          en: 'Emergence of corporations and separation of ownership from management, advancing accounting standards and ERP software.',
        },
      },
    ],
    lab: {
      kind: 'timeline',
      missionTitle: {
        ar: 'مختبر خط الزمن: رتّب التاريخ من الأقدم للأحدث',
        en: 'Timeline Lab: Order History Chronologically & Verify Contributions',
      },
      missionInstruction: {
        ar: 'اختر رقم الترتيب (1 للأقدم حتى 5 للأحدث) لكل حقبة، ثم أجب عن سؤالَي الربط التاريخي.',
        en: 'Assign positions 1 (oldest) to 5 (newest) for each era, then answer the two milestone checks.',
      },
      eras: [
        {
          id: 'assyrians',
          eraTitle: { ar: 'الآشوريون (3500–4000 ق.م)', en: 'Assyrians (3500–4000 BC)' },
          achievementHint: { ar: 'حصر ممتلكات الملوك وأجور الجند والماشية', en: 'Royal assets, army wages & livestock' },
          correctOrder: 1,
          whyOrder: { ar: 'أقدم حقبة مذكورة (3500–4000 ق.م).', en: 'Oldest documented era (3500–4000 BC).' },
        },
        {
          id: 'pharaohs',
          eraTitle: { ar: 'الفراعنة (مصر القديمة)', en: 'Pharaohs (Ancient Egypt)' },
          achievementHint: { ar: 'ضبط صوامع الغلال والمخازن على ورق البردي', en: 'Grain silos & papyrus logs' },
          correctOrder: 2,
          whyOrder: { ar: 'بعد الآشوريين في الحضارات القديمة، واستخدموا ورق البردي.', en: 'Ancient Egyptian administration using papyrus records.' },
        },
        {
          id: 'islamic',
          eraTitle: { ar: 'الحضارة الإسلامية', en: 'Islamic Civilization' },
          achievementHint: { ar: 'الصفر والأرقام العربية، الحول، العروض والأثمان، ودواوين عمر بن الخطاب', en: 'Arabic numerals & zero, Hawl, Diwans' },
          correctOrder: 3,
          whyOrder: { ar: 'أسست الصفر والدواوين وفرض الفترة (الحول) قبل أوروبا بقرون.', en: 'Preceded European double-entry publications by centuries.' },
        },
        {
          id: 'pacioli',
          eraTitle: { ar: 'لوكا باسيليو (1494م)', en: 'Luca Pacioli (1494 AD)' },
          achievementHint: { ar: 'نشر القيد المزدوج مع الإقرار بالاستفادة من الحضارة العربية والبندقية', en: 'Published Double-Entry accounting' },
          correctOrder: 4,
          whyOrder: { ar: 'عام 1494م بعد استفادته من الحضارة الإسلامية وتجار البندقية.', en: 'Published in 1494 following Islamic & Venetian contributions.' },
        },
        {
          id: 'industrial',
          eraTitle: { ar: 'الثورة الصناعية والحديثة (ERP)', en: 'Industrial & Modern ERP Era' },
          achievementHint: { ar: 'شركات المساهمة، انفصال الملكية عن الإدارة، المعايير، وأنظمة ERP', en: 'Corporations, IFRS & ERP' },
          correctOrder: 5,
          whyOrder: { ar: 'أحدث مرحلة وصولاً للأنظمة المحوسبة وتخطيط موارد المؤسسات ERP.', en: 'Most recent stage introducing ERP & global standards.' },
        },
      ],
      checks: [
        {
          id: 'hist-c1',
          prompt: {
            ar: 'ما المفهوم الإسلامي الذي يُعد الأساس التاريخي لفرض «الفترة المحاسبية»؟',
            en: 'Which Islamic finance concept serves as the historical foundation for the Accounting Period assumption?',
          },
          options: [
            { id: 'hawl', label: { ar: 'مفهوم «الحول» في الزكاة (مرور سنة كاملة)', en: 'Concept of "Hawl" in Zakat (1 full year)' } },
            { id: 'diwan', label: { ar: 'ديوان الجند فقط', en: 'Army Diwan only' } },
            { id: 'papyrus', label: { ar: 'ورق البردي', en: 'Papyrus scrolls' } },
          ],
          correctOptionId: 'hawl',
          whyRight: {
            ar: 'مرور «الحول» (سنة كاملة) لقياس المال وتقدير الزكاة هو الأساس التاريخي لفرض الفترة المحاسبية الدورية.',
            en: 'Measuring wealth annually every "Hawl" established periodic accounting.',
          },
        },
        {
          id: 'hist-c2',
          prompt: {
            ar: 'ما الدواوين المتخصصة التي أنشئت في عهد الخليفة عمر بن الخطاب رضي الله عنه؟',
            en: 'Which specialized Diwans were established under Caliph Omar ibn Al-Khattab?',
          },
          options: [
            { id: 'four-diwans', label: { ar: 'الواردات، الصدقات، الخراج، والجند', en: 'Revenues, Alms, Land Tax, and Army' } },
            { id: 'stocks-only', label: { ar: 'ديوان الأسهم والسندات والـ ERP', en: 'Stock exchange & ERP Diwan' } },
            { id: 'silos', label: { ar: 'صوامع الغلال فقط', en: 'Grain silos only' } },
          ],
          correctOptionId: 'four-diwans',
          whyRight: {
            ar: 'أُنشئت 4 دواوين متخصصة في عهده: الواردات، الصدقات، الخراج، والجند.',
            en: 'The four specialized Diwans were Revenues, Alms, Land Tax (Kharaj), and Army.',
          },
        },
      ],
    },
  },

  // ===========================================================================
  // LESSON 5: Seven Branches of Accounting
  // ===========================================================================
  {
    id: 5,
    emoji: '🌳',
    durationMinutes: 6,
    xpReward: 55,
    shortTitle: { ar: '5. فروع علم المحاسبة السبعة', en: '5. The 7 Branches of Accounting' },
    title: {
      ar: 'فروع علم المحاسبة السبعة وتخصصاتها',
      en: 'The Seven Branches of Accounting Science',
    },
    subtitle: {
      ar: 'من المحاسبة المالية (الأم) إلى التكاليف والضريبية والتدقيق',
      en: 'From Financial Accounting (Mother Branch) to Cost, Tax & Auditing',
    },
    kidStoryTitle: {
      ar: 'شجرة الأطباء السبعة: لكل مشكلة طبيبها المختص! 🩺',
      en: '7 Specialist Doctors for Every Business Need! 🩺',
    },
    kidStorySteps: [
      {
        icon: '👑',
        heading: { ar: '1. المالية (الأم) + 2. التكاليف + 3. الإدارية', en: 'Financial (Mother), Cost & Managerial' },
        text: {
          ar: '«المالية» هي الأم التي تعد التقارير للخارج. و«التكاليف» ظهرت مع المصانع لتحسب تكلفة صنع كل لعبة وتخفض الهدر. أما «الإدارية» فتساعد المدير في التخطيط والموازنات.',
          en: 'Financial serves outsiders; Cost computes manufacturing unit costs; Managerial builds budgets and internal plans.',
        },
      },
      {
        icon: '🏨',
        heading: { ar: '4. المنشآت المتخصصة + 5. الضريبية + 6. الحكومية', en: 'Specialized, Tax & Governmental' },
        text: {
          ar: 'المستشفيات والبنوك والنفط لها «منشآت متخصصة». والضرائب لها «ضريبية» لحساب الوعاء الضريبي. وأموال الدولة لها «حكومية» تراقب المال العام.',
          en: 'Banks/hospitals/oil use Specialized systems; Tax calculates taxable bases; Government watches public treasury funds.',
        },
      },
      {
        icon: '🔍',
        heading: { ar: '7. التدقيق والمراجعة = الحكم النزيه', en: '7. Auditing = Independent Referee' },
        text: {
          ar: 'بعد أن ننهي كل الحسابات، يأتي «المدقق المستقل» ليفحصها ويقول للناس برأي فني محايد: نعم، هذه القوائم صادقة وعادلة!',
          en: 'An independent auditor reviews statements to issue an impartial opinion on fairness and accuracy.',
        },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: الفروع 7 — المالية (الأم)، التكاليف (ثورة صناعية)، الإدارية، المنشآت المتخصصة، الضريبية، الحكومية، والتدقيق والمراجعة.',
      en: 'Golden Rule: 7 branches — Financial, Cost, Managerial, Specialized Entities, Tax, Governmental, and Auditing.',
    },
    academicPoints: [
      { badge: { ar: '1', en: '1' }, heading: { ar: 'المحاسبة المالية (الأم)', en: 'Financial Accounting (Mother Branch)' }, details: { ar: 'أقدم الفروع، تختص بالتحليل والتسجيل والتبويب وإعداد القوائم الختامية للأطراف الخارجية.', en: 'Oldest branch focusing on transaction recording and final statements for external users.' } },
      { badge: { ar: '2', en: '2' }, heading: { ar: 'محاسبة التكاليف', en: 'Cost Accounting' }, details: { ar: 'ظهرت مع الثورة الصناعية لتحديد تكلفة الإنتاج والرقابة على عناصر التكاليف وتخفيضها.', en: 'Born during the Industrial Revolution to measure, control, and lower production costs.' } },
      { badge: { ar: '3', en: '3' }, heading: { ar: 'المحاسبة الإدارية', en: 'Managerial Accounting' }, details: { ar: 'تخدم الإدارة الداخلية في إعداد الموازنات التقديرية والتخطيط والرقابة.', en: 'Serves internal management via budgets, planning, and operational control.' } },
      { badge: { ar: '4', en: '4' }, heading: { ar: 'محاسبة المنشآت المتخصصة', en: 'Specialized Accounting' }, details: { ar: 'تطبيق النظم لأنشطة معينة (بنوك، تأمين، فنادق، مستشفيات، نفط، منشآت زراعية).', en: 'Tailored systems for banks, insurance, hotels, hospitals, oil, and agriculture.' } },
      { badge: { ar: '5', en: '5' }, heading: { ar: 'المحاسبة الضريبية', en: 'Tax Accounting' }, details: { ar: 'تحديد الوعاء الضريبي وتطبيق القوانين الضريبية.', en: 'Determines taxable income/bases and applies tax laws.' } },
      { badge: { ar: '6', en: '6' }, heading: { ar: 'المحاسبة الحكومية', en: 'Governmental Accounting' }, details: { ar: 'تسجيل عمليات الصرف والتحصيل في وحدات الجهاز الإداري والرقابة على المال العام.', en: 'Records spending and collections in public agencies while safeguarding public funds.' } },
      { badge: { ar: '7', en: '7' }, heading: { ar: 'التدقيق والمراجعة', en: 'Auditing & Assurance' }, details: { ar: 'إبداء رأي فني محايد من مدقق مستقل حول صدق وعدالة القوائم المالية.', en: 'Independent auditor issuing a neutral professional opinion on financial statement fairness.' } },
    ],
    lab: {
      kind: 'buckets',
      missionTitle: {
        ar: 'مختبر العيادات السبع: وجّه كل حالة لفرع المحاسبة المناسب',
        en: 'Branches Lab: Route Each Request to the Right Accounting Branch',
      },
      missionInstruction: {
        ar: 'لديك 7 طلبات حقيقية من مصانع وبنوك ووزارات. اختر الفرع الدقيق لكل طلب.',
        en: 'Assign each of the 7 real-world tasks to its exact branch of accounting.',
      },
      buckets: [
        { id: 'financial', label: { ar: 'المالية (الأم)', en: 'Financial' }, hint: { ar: 'القوائم للأطراف الخارجية', en: 'External statements' } },
        { id: 'cost', label: { ar: 'التكاليف', en: 'Cost' }, hint: { ar: 'تكلفة الإنتاج والرقابة عليها', en: 'Unit production cost' } },
        { id: 'managerial', label: { ar: 'الإدارية', en: 'Managerial' }, hint: { ar: 'موازنات تقديرية وتخطيط داخلي', en: 'Internal budgets' } },
        { id: 'specialized', label: { ar: 'منشآت متخصصة', en: 'Specialized' }, hint: { ar: 'بنوك، فنادق، مستشفيات، نفط، زراعة', en: 'Banks, hospitals, hotels, oil' } },
        { id: 'tax', label: { ar: 'الضريبية', en: 'Tax' }, hint: { ar: 'الوعاء الضريبي والقوانين', en: 'Tax base & compliance' } },
        { id: 'gov', label: { ar: 'الحكومية', en: 'Government' }, hint: { ar: 'الجهاز الإداري والمال العام', en: 'Public agency funds' } },
        { id: 'audit', label: { ar: 'التدقيق والمراجعة', en: 'Auditing' }, hint: { ar: 'رأي فني محايد لمدقق مستقل', en: 'Impartial independent opinion' } },
      ],
      items: [
        {
          id: 'br-1',
          prompt: { ar: 'مصنع أثاث يريد معرفة تكلفة تصنيع الكرسي الواحد بدقة لتخفيض الهدر في الخشب.', en: 'A furniture factory calculates the exact unit cost per chair to reduce wood waste.' },
          correctBucketId: 'cost',
          whyRight: { ar: 'محاسبة التكاليف (التي ظهرت مع الثورة الصناعية) مختصة بتحديد تكلفة الإنتاج والرقابة عليها وتخفيضها.', en: 'Cost accounting determines and controls production unit costs.' },
        },
        {
          id: 'br-2',
          prompt: { ar: 'حجز مستشفى خاص وأحد البنوك التجارية نظاماً محاسبياً يلائم عمليات الغرف الطبية والودائع.', en: 'A hospital and commercial bank adopt systems tailored for patient billing and deposits.' },
          correctBucketId: 'specialized',
          whyRight: { ar: 'البنوك، التأمين، الفنادق، المستشفيات، النفط، والزراعة تدخل ضمن «محاسبة المنشآت المتخصصة».', en: 'Hospitals, banks, hotels, oil, insurance, and farms need Specialized Accounting.' },
        },
        {
          id: 'br-3',
          prompt: { ar: 'تجهيز الميزانية السنوية وقائمة الدخل النهائية لنشرها أمام المساهمين والجمهور.', en: 'Preparing year-end Balance Sheet and Income Statement for external shareholders.' },
          correctBucketId: 'financial',
          whyRight: { ar: 'إعداد القوائم الختامية للأطراف الخارجية هو اختصاص أقدم الفروع «المحاسبة المالية (الأم)».', en: 'Preparing general-purpose statements for external parties belongs to Financial Accounting.' },
        },
        {
          id: 'br-4',
          prompt: { ar: 'إعداد الموازنة التقديرية لمبيعات الربع القادم لمساعدة المدير في التخطيط والرقابة الداخلية.', en: 'Drafting next quarter’s budget estimates to guide managers in planning and control.' },
          correctBucketId: 'managerial',
          whyRight: { ar: 'خدمة الإدارة الداخلية في الموازنات التقديرية والتخطيط والرقابة هي «المحاسبة الإدارية».', en: 'Internal budgeting and planning belong to Managerial Accounting.' },
        },
        {
          id: 'br-5',
          prompt: { ar: 'حساب الوعاء الضريبي الخاضع للضريبة حسب القانون الضريبي الساري.', en: 'Determining the legal taxable base in line with income tax statutes.' },
          correctBucketId: 'tax',
          whyRight: { ar: 'تحديد الوعاء الضريبي وتطبيق القوانين الضريبية من مهام «المحاسبة الضريبية».', en: 'Tax base calculation and statutory rules belong to Tax Accounting.' },
        },
        {
          id: 'br-6',
          prompt: { ar: 'تسجيل الصرف والتحصيل في وزارة الصحة للرقابة على المال العام.', en: 'Recording public treasury disbursements and collections at the Ministry of Health.' },
          correctBucketId: 'gov',
          whyRight: { ar: 'وحدات الجهاز الإداري للدولة والرقابة على المال العام تتبع «المحاسبة الحكومية».', en: 'Public agency funds and public money controls belong to Governmental Accounting.' },
        },
        {
          id: 'br-7',
          prompt: { ar: 'تعيين محاسب قانوني مستقل لفحص الدفاتر وإصدار تقرير برأي فني محايد عن صدق وعدالة القوائم.', en: 'Hiring an independent auditor to inspect ledgers and issue an impartial fairness report.' },
          correctBucketId: 'audit',
          whyRight: { ar: 'إبداء رأي فني محايد من مدقق مستقل حول صدق وعدالة القوائم هو «التدقيق والمراجعة».', en: 'Independent fairness attestation is Auditing & Assurance.' },
        },
      ],
    },
  },

  // ===========================================================================
  // LESSON 6: Relationship with Other Sciences
  // ===========================================================================
  {
    id: 6,
    emoji: '🤝',
    durationMinutes: 5,
    xpReward: 45,
    shortTitle: { ar: '6. علاقة المحاسبة بالعلوم الأخرى', en: '6. Relation to Other Sciences' },
    title: {
      ar: 'علاقة المحاسبة بالعلوم الأخرى',
      en: 'Relationship of Accounting to Allied Sciences',
    },
    subtitle: {
      ar: 'كيف تتكامل المحاسبة مع الإدارة والاقتصاد والقانون والإحصاء؟',
      en: 'How Accounting Works Alongside Management, Economics, Law & Statistics',
    },
    kidStoryTitle: {
      ar: 'أفضل 4 أصدقاء للمحاسبة في ملعب العمل! 🌟',
      en: 'Accounting’s 4 Best Teammates at Work! 🌟',
    },
    kidStorySteps: [
      {
        icon: '🧭',
        heading: { ar: 'الصديق 1: الإدارة = القائد الذي يقرأ خريطة المحاسب', en: 'Management = Captain Using the Map' },
        text: { ar: 'تمد المحاسبة المديرين بتقارير واضحة لتساعدهم في التخطيط والرقابة وتقييم الأداء.', en: 'Provides managers key inputs for planning, control, and evaluation.' },
      },
      {
        icon: '📈',
        heading: { ar: 'الصديق 2: الاقتصاد = دراسة الثروة والعرض والطلب', en: 'Economics = Wealth, Supply & Demand' },
        text: { ar: 'كلاهما يقيس الثروة والموارد، وتستعين محاسبة التكاليف بالاقتصاد في التسعير والعرض والطلب.', en: 'Shares wealth measurement and applies supply, demand, and pricing analysis.' },
      },
      {
        icon: '⚖️',
        heading: { ar: 'الصديق 3: القانون = الدفاتر كشاهد صادق بالمحكمة', en: 'Law = Records as Legal Proof' },
        text: { ar: 'القانون يلزم التاجر بمسك الدفاتر، وعند الخلاف في المحكمة تصبح الدفاتر المنظمة دليل إثبات قوياً!', en: 'Mandates formal books and accepts properly kept records as court evidence.' },
      },
      {
        icon: '🎲',
        heading: { ar: 'الصديق 4: الإحصاء وبحوث العمليات = عينات ذكية ومعادلات', en: 'Statistics & OR = Sampling & Math' },
        text: { ar: 'بدلاً من فحص مليون فاتورة يدوياً، نستخدم المعاينة الإحصائية ونماذج رياضية لتقليل التكلفة وزيادة الربح!', en: 'Uses statistical sampling in audits and math models to minimize costs and maximize profit.' },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: المحاسبة لا تعمل وحدها — فهي تغذي «الإدارة» بالقرارات، وتتقاسم الثروة والأسعار مع «الاقتصاد»، وتستمد الإلزام والحجية من «القانون»، وتستعمل نماذج «الإحصاء وبحوث العمليات».',
      en: 'Golden Rule: Accounting collaborates tightly with Management (control), Economics (wealth/pricing), Law (court proof), and Statistics/OR (sampling & optimization).',
    },
    academicPoints: [
      { badge: { ar: '1', en: '1' }, heading: { ar: 'علاقتها بعلم الإدارة', en: 'Management' }, details: { ar: 'تعتبر القوائم والتقارير المالية مدخلات أساسية للمديرين في التخطيط والرقابة وتقييم الأداء.', en: 'Financial reports are essential inputs for managerial planning, control, and evaluation.' } },
      { badge: { ar: '2', en: '2' }, heading: { ar: 'علاقتها بعلم الاقتصاد', en: 'Economics' }, details: { ar: 'يشتركان في قياس الثروة وتوزيع الموارد، وتعتمد محاسبة التكاليف على قوى العرض والطلب وتحديد الأسعار وتكاليف الإنتاج.', en: 'Both measure wealth and allocate resources; cost accounting relies on supply/demand and pricing.' } },
      { badge: { ar: '3', en: '3' }, heading: { ar: 'علاقتها بعلم القانون', en: 'Law' }, details: { ar: 'يحدد الشكل القانوني للمنشأة ويفرض إلزامية الدفاتر المحاسبية، وتُعتبر السجلات المحاسبية وسيلة إثبات قانونية أمام القضاء.', en: 'Defines legal entity form, mandates ledgers, and grants accounting records evidentiary authority in courts.' } },
      { badge: { ar: '4', en: '4' }, heading: { ar: 'علاقتها بعلم الإحصاء وبحوث العمليات', en: 'Statistics & Operations Research' }, details: { ar: 'الاستعانة بأساليب المعاينة الإحصائية في التدقيق وبناء النماذج الرياضية لتخفيض التكاليف وتعظيم الأرباح.', en: 'Uses statistical sampling for audits and mathematical models to cut costs and maximize profit.' } },
    ],
    lab: {
      kind: 'buckets',
      missionTitle: {
        ar: 'مختبر الشراكة العلمية: أي علم تعاون مع المحاسبة هنا؟',
        en: 'Allied Sciences Lab: Which Science Partnered Here?',
      },
      missionInstruction: {
        ar: 'اربط كل موقف عملي داخل الشركة بالعلم المساعد الصحيح.',
        en: 'Match each workplace scenario to the right allied science.',
      },
      buckets: [
        { id: 'mgmt', label: { ar: 'علم الإدارة', en: 'Management' }, hint: { ar: 'تخطيط ورقابة وتقييم أداء', en: 'Planning & evaluation' } },
        { id: 'econ', label: { ar: 'علم الاقتصاد', en: 'Economics' }, hint: { ar: 'الثروة، العرض والطلب، التسعير', en: 'Wealth & supply/demand' } },
        { id: 'law', label: { ar: 'علم القانون', en: 'Law' }, hint: { ar: 'إلزامية الدفاتر وإثبات قضائي', en: 'Mandatory books & court proof' } },
        { id: 'stats', label: { ar: 'الإحصاء وبحوث العمليات', en: 'Stats & OR' }, hint: { ar: 'المعاينة الإحصائية والنماذج الرياضية', en: 'Sampling & optimization math' } },
      ],
      items: [
        {
          id: 'sci-1',
          prompt: { ar: 'استند القاضي في المحكمة إلى دفتر اليومية العامة المنتظم للشركة لإثبات حق التاجر في النزاع التجاري.', en: 'A court judge relied on the firm’s orderly General Journal to verify a commercial claim.' },
          correctBucketId: 'law',
          whyRight: { ar: 'علم القانون يفرض إلزامية الدفاتر ويعتبر السجلات المحاسبية وسيلة إثبات أمام القضاء.', en: 'Law mandates statutory ledgers and accepts them as court evidence.' },
        },
        {
          id: 'sci-2',
          prompt: { ar: 'سحب المدقق عينة عشوائية ممثلة (5%) من الفواتير، وبنى فريق التوريد معادلة خطية لتخفيض كلفة النقل.', en: 'An auditor pulled a 5% statistical sample while logistics built a math model to cut shipping cost.' },
          correctBucketId: 'stats',
          whyRight: { ar: 'المعاينة الإحصائية والنماذج الرياضية لتخفيض التكاليف وتعظيم الأرباح هي صميم الإحصاء وبحوث العمليات.', en: 'Audit sampling and cost-minimization math models belong to Statistics & OR.' },
        },
        {
          id: 'sci-3',
          prompt: { ar: 'درس محاسب التكاليف مرونة العرض والطلب في السوق لتسعير المنتج الجديد وتوجيه الموارد بكفاءة.', en: 'A cost accountant studied market supply and demand dynamics before pricing a new line.' },
          correctBucketId: 'econ',
          whyRight: { ar: 'قياس الثروة وقوى العرض والطلب وتسعير المنتجات هي نقطة الالتقاء مع علم الاقتصاد.', en: 'Supply, demand, resource allocation, and pricing connect directly to Economics.' },
        },
        {
          id: 'sci-4',
          prompt: { ar: 'راجع مدير الفرع قائمة الدخل الشهرية ليقيّم أداء الفريق ويخطط لخفض مصاريف الكهرباء الشهر المقبل.', en: 'A branch director used the monthly income report to evaluate staff performance and cut next month’s overhead.' },
          correctBucketId: 'mgmt',
          whyRight: { ar: 'تستخدم الإدارة التقارير المالية كمدخلات للتخطيط والرقابة وتقييم الأداء.', en: 'Managers rely on financial outputs for planning, control, and performance appraisal.' },
        },
      ],
    },
  },

  // ===========================================================================
  // LESSON 7: Accounting Concepts & Accounting Equation (Interactive Scale!)
  // ===========================================================================
  {
    id: 7,
    emoji: '⚖️',
    durationMinutes: 9,
    xpReward: 80,
    shortTitle: { ar: '7. المفاهيم ومعادلة الميزانية', en: '7. Balance Sheet Equation Lab' },
    title: {
      ar: 'المفاهيم المحاسبية ومعادلة الميزانية التفاعلية',
      en: 'Accounting Concepts & Live Accounting Equation',
    },
    subtitle: {
      ar: 'الأصول = الالتزامات + حقوق الملكية (ومفهوم الإيراد والمصروف)',
      en: 'Assets = Liabilities + Equity, plus Revenues & Expenses',
    },
    kidStoryTitle: {
      ar: 'الميزان السحري ذو الكفتين: لازم يبقوا قد بعض دائماً! ⚖️',
      en: 'The Magic Two-Pan Scale: Always Perfectly Level! ⚖️',
    },
    kidStorySteps: [
      {
        icon: '🎁',
        heading: { ar: 'الكفة اليمنى: الأصول (ماذا نملك؟)', en: 'Right Pan: Assets (What We Own)' },
        text: {
          ar: 'أي شيء جميل ومفيد تملكه شركتنا أو يفيدنا مستقبلاً: كاش في الجيب، أرض، مبنى، سيارات، بضاعة في المخزن.',
          en: 'Future economic resources controlled by the firm: cash, land, buildings, inventory.',
        },
      },
      {
        icon: '🤝',
        heading: { ar: 'الكفة اليسرى: من أين أتت؟ (التزامات + حقوق ملكية)', en: 'Left Pan: Who Funded Them?' },
        text: {
          ar: 'كل أصل إما اشتريناه بدين للناس («التزامات» مثل القرض)، أو بمال المالك نفسه («حقوق الملكية» = الباقي بعد سداد الديون)!',
          en: 'Every asset is funded either by debts owed to outsiders (Liabilities) or net residual owner stake (Equity = Assets − Liabilities).',
        },
      },
      {
        icon: '💧',
        heading: { ar: 'ما الذي يكبّر حقوق الملكية أو ينقصها؟', en: 'Revenues Grow It, Expenses Shrink It' },
        text: {
          ar: '«الإيرادات» (بعنا خدمة أو سلعة فدخلت أصول) تكبّر حق المالك؛ و«المصروفات» (دفعنا إيجاراً أو رواتب لنعمل) تنقصه!',
          en: 'Revenues bring inflows from sales/services; Expenses spend resources to generate those revenues.',
        },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: الأصول = الالتزامات + حقوق الملكية، ولذلك حقوق الملكية = الأصول − الالتزامات (صافي الأصول) مهما تغيرت العمليات!',
      en: 'Golden Rule: Assets = Liabilities + Equity always holds; Equity (Net Assets) = Assets − Liabilities.',
    },
    academicPoints: [
      { badge: { ar: 'المعادلة الأم', en: 'Core Equation' }, heading: { ar: 'معادلة الميزانية الأساسية', en: 'Fundamental Accounting Equation' }, details: { ar: 'الأصول = الالتزامات + حقوق الملكية (وبالتحويل: حقوق الملكية = الأصول − الالتزامات).', en: 'Assets = Liabilities + Equity (equivalently: Equity = Assets − Liabilities).' } },
      { badge: { ar: 'الموجودات', en: 'Assets' }, heading: { ar: 'الأصول (الموجودات)', en: 'Assets' }, details: { ar: 'منافع وموارد اقتصادية مستقبلية يسيطر عليها المشروع نتيجة أحداث ومعاملات سابقة (أراضٍ، مبانٍ، نقدية، مخزون...).', en: 'Future economic benefits/resources controlled by the enterprise from past events (land, buildings, cash, inventory).' } },
      { badge: { ar: 'المطلوبات', en: 'Liabilities' }, heading: { ar: 'الالتزامات (المطلوبات)', en: 'Liabilities' }, details: { ar: 'تعهد حالي على المنشأة تحويل منافع وموارد اقتصادية نتيجة أحداث سابقة، وهي ديون مستحقة للغير (قروض، دائنون...).', en: 'Present obligations requiring transfer of economic resources from past events (loans, accounts payable).' } },
      { badge: { ar: 'صافي الأصول', en: 'Net Assets' }, heading: { ar: 'حقوق الملكية (صافي الأصول)', en: 'Owners’ Equity' }, details: { ar: 'الحصة المتبقية في أصول المنشأة بعد استبعاد كافة التزاماتها؛ أي: حقوق الملكية = الأصول − الالتزامات.', en: 'Residual interest in assets after deducting all liabilities: Equity = Assets − Liabilities.' } },
      { badge: { ar: 'قائمة الدخل', en: 'Income Concepts' }, heading: { ar: 'الإيرادات والمصروفات', en: 'Revenues & Expenses' }, details: { ar: 'الإيرادات: تدفقات نقدية داخلة أو زيادة في الأصول ناتجة عن بيع السلع أو تقديم الخدمات. المصروفات: تدفقات خارجة أو استخدام للأصول أو تحمل التزامات في سبيل توليد الإيرادات.', en: 'Revenues: inflows/asset increases from selling goods or services. Expenses: outflows/asset consumption incurred to earn revenues.' } },
    ],
    lab: {
      kind: 'equation-scale',
      missionTitle: {
        ar: 'مختبر الميزان التفاعلي: وازِن المعادلة بيدك خطوة بخطوة!',
        en: 'Live Equation Scale Lab: Balance Real Transactions!',
      },
      missionInstruction: {
        ar: 'نفّذ 3 عمليات حقيقية واكتب الأرقام التراكمية للأصول والالتزامات وحقوق الملكية وراقب الميزان يتزن فوراً، ثم احسب التحدي الرابع.',
        en: 'Update running totals across 3 live transactions and watch the balance beam level out, then solve Challenge 4.',
      },
      transactions: [
        {
          id: 'tx-1',
          stepLabel: { ar: 'العملية 1: التأسيس', en: 'Tx 1: Founding' },
          story: {
            ar: 'بدأ المالك مشروعه الجديد وأودع 20,000 د.أ نقداً في الصندوق كرأس مال (الرصيد السابق 0).',
            en: 'The owner starts the business by depositing 20,000 JOD cash as capital (starting from 0).',
          },
          hint: {
            ar: 'زاد الصندوق (أصول) بمقدار 20,000، ولا توجد ديون (0)، وزاد رأس المال (حقوق ملكية) بـ 20,000.',
            en: 'Cash (Asset) becomes 20,000, Liabilities stay 0, Equity becomes 20,000.',
          },
          expectedAssets: 20000,
          expectedLiabilities: 0,
          expectedEquity: 20000,
          whyBalanced: {
            ar: 'ممتاز! الأصول (20,000) = الالتزامات (0) + حقوق الملكية (20,000). الميزان متزن تماماً!',
            en: 'Balanced! Assets (20,000) = Liabilities (0) + Equity (20,000).',
          },
        },
        {
          id: 'tx-2',
          stepLabel: { ar: 'العملية 2: شراء بقرض', en: 'Tx 2: Loan Purchase' },
          story: {
            ar: 'اشترت الشركة معدات بقيمة 8,000 د.أ على الحساب (بالدين / قرض من المورد) بالإضافة للأرصدة السابقة (20,000 أصول، 20,000 ملكية).',
            en: 'Firm buys 8,000 JOD equipment on credit (payable). Add this to prior balances (20,000 Assets, 20,000 Equity).',
          },
          hint: {
            ar: 'الأصول أصبحت 20,000 + 8,000 = 28,000، وزادت الالتزامات إلى 8,000، وبقيت حقوق الملكية 20,000.',
            en: 'Assets rise to 28,000; Liabilities become 8,000; Equity stays 20,000.',
          },
          expectedAssets: 28000,
          expectedLiabilities: 8000,
          expectedEquity: 20000,
          whyBalanced: {
            ar: 'رائع! 28,000 أصول = 8,000 التزامات + 20,000 حقوق ملكية!',
            en: 'Spot on! 28,000 Assets = 8,000 Liabilities + 20,000 Equity.',
          },
        },
        {
          id: 'tx-3',
          stepLabel: { ar: 'العملية 3: إيراد ومصروف', en: 'Tx 3: Revenue & Expense' },
          story: {
            ar: 'قدمت الشركة خدمة وقبضت 3,000 د.أ نقداً (إيراد)، ثم دفعت 1,000 د.أ نقداً لإيجار المكتب (مصروف). احسب الأرصدة النهائية من (28,000 / 8,000 / 20,000)!',
            en: 'Earned 3,000 JOD cash service revenue and paid 1,000 JOD cash rent. Update totals from (28,000 / 8,000 / 20,000)!',
          },
          hint: {
            ar: 'صافي زيادة النقدية (الأصول) = +3,000 - 1,000 = +2,000 -> الأصول 30,000. وصافي الربح +2,000 يرفع حقوق الملكية إلى 22,000.',
            en: 'Net cash +2,000 -> Assets 30,000. Net profit +2,000 increases Equity to 22,000. Liabilities remain 8,000.',
          },
          expectedAssets: 30000,
          expectedLiabilities: 8000,
          expectedEquity: 22000,
          whyBalanced: {
            ar: 'عبقري! الإيرادات رفعت الأصول والملكية والمصروف خفّضهما بصافي +2,000 لتصبح المعادلة 30,000 = 8,000 + 22,000.',
            en: 'Well done! Net +2,000 profit leaves Assets 30,000 = Liabilities 8,000 + Equity 22,000.',
          },
        },
      ],
      solveChallenge: {
        prompt: {
          ar: 'تحدي صافي الأصول: شركة تملك أصولاً مجموعها 50,000 د.أ وعليها التزامات مقدارها 18,000 د.أ. كم تبلغ حقوق الملكية؟',
          en: 'Net Assets Challenge: A firm has 50,000 JOD in Total Assets and 18,000 JOD in Liabilities. Calculate Owners’ Equity:',
        },
        givenAssets: 50000,
        givenLiabilities: 18000,
        expectedEquity: 32000,
        explanation: {
          ar: 'حقوق الملكية (صافي الأصول) = الأصول (50,000) − الالتزامات (18,000) = 32,000 د.أ.',
          en: 'Equity (Net Assets) = Assets (50,000) − Liabilities (18,000) = 32,000 JOD.',
        },
      },
    },
  },

  // ===========================================================================
  // LESSON 8: Accounting Assumptions (The 4 Rules of the Game)
  // ===========================================================================
  {
    id: 8,
    emoji: '🧱',
    durationMinutes: 6,
    xpReward: 60,
    shortTitle: { ar: '8. الفروض المحاسبية الأربعة', en: '8. The 4 Accounting Assumptions' },
    title: {
      ar: 'الفروض المحاسبية الأربعة (Accounting Assumptions)',
      en: 'The Four Accounting Assumptions',
    },
    subtitle: {
      ar: 'الوحدة المستقلة، الاستمرارية، الفترة المحاسبية، ووحدة القياس النقدي',
      en: 'Separate Entity, Going Concern, Periodicity & Monetary Unit',
    },
    kidStoryTitle: {
      ar: 'القواعد الأربع قبل ما يبدأ اللعب! 🏁',
      en: '4 Ground Rules Before the Match Begins! 🏁',
    },
    kidStorySteps: [
      {
        icon: '🚪',
        heading: { ar: '1. الوحدة المستقلة = بيتك غير دكانك!', en: '1. Separate Entity = Home vs. Shop' },
        text: {
          ar: 'لو أخذ المالك مالاً من الصندوق ليشتري هدية لأولاده، لا نسجلها مصروفاً للشركة بل «مسحوبات شخصية» أو «جاري الشريك»!',
          en: 'The business has its own wallet separate from the owner. Personal spending goes to Drawings / Partner Account.',
        },
      },
      {
        icon: '♾️',
        heading: { ar: '2. الاستمرارية = المشروع باقٍ ولن يغلق غداً', en: '2. Going Concern = Here to Stay' },
        text: {
          ar: 'نفترض أن الدكان مفتوح ليعمل سنوات طويلة، والتصفية حالة نادرة واستثنائية.',
          en: 'We assume operations continue indefinitely; liquidation is the rare exception.',
        },
      },
      {
        icon: '🗓️',
        heading: { ar: '3. الفترة (الدورية) = نقطّع العمر لسنوات متساوية', en: '3. Periodicity = Equal Time Slices' },
        text: {
          ar: 'بدل الانتظار 50 عاماً لنعرف هل ربحنا، نقسّم عمر الشركة لفترات متساوية (سنة مالية عادة) لنحاسب أنفسنا دورياً.',
          en: 'Slices continuous business life into equal periods (usually 1 year) to check results regularly.',
        },
      },
      {
        icon: '💵',
        heading: { ar: '4. القياس النقدي = كل شيء بالدفتر يترجم لنقود!', en: '4. Monetary Unit = Money Only' },
        text: {
          ar: 'النقود لغتنا المشتركة: «سمعة الموظفين الطيبة» لا تسجل في القوائم لأننا لا نستطيع تسعيرها بدنانير دقيقة!',
          en: 'Only transactions measurable reliably in monetary units enter the accounting ledger.',
        },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: الفروض 4 — الوحدة المستقلة (تفصل ذمة المالك)، الاستمرارية (البقاء مستمراً)، الفترة (التقسيم الدوري)، والقياس النقدي (الترجمة للنقود).',
      en: 'Golden Rule: 4 assumptions — Separate Entity, Going Concern, Periodicity, and Monetary Unit.',
    },
    academicPoints: [
      { badge: { ar: 'فرض 1', en: 'Assumption 1' }, heading: { ar: 'فرض الوحدة المحاسبية المستقلة', en: 'Economic / Separate Entity' }, details: { ar: 'للمنشأة شخصية معنوية وذمة مالية مستقلة تماماً عن شخصية أصحابها، وتُفصل حسابات المالك الشخصية عبر حساب «المسحوبات الشخصية» أو «جاري الشريك».', en: 'The enterprise is distinct from owners; personal transactions are separated via Personal Drawings or Partner Current Account.' } },
      { badge: { ar: 'فرض 2', en: 'Assumption 2' }, heading: { ar: 'فرض الاستمرارية', en: 'Going Concern' }, details: { ar: 'افتراض استمرار المنشأة في عملياتها إلى أجل غير مسمى، وأن التصفية حالة استثنائية.', en: 'Assumes the entity continues operating indefinitely; liquidation is exceptional.' } },
      { badge: { ar: 'فرض 3', en: 'Assumption 3' }, heading: { ar: 'فرض الفترة المحاسبية (الدورية)', en: 'Periodicity (Accounting Period)' }, details: { ar: 'تقسيم عمر المشروع المستمر إلى فترات زمنية دورية متساوية (سنة مالية عادةً) لقياس نتائج أعماله دورياً.', en: 'Divides ongoing entity life into equal periodic intervals (typically 1 fiscal year) to report results.' } },
      { badge: { ar: 'فرض 4', en: 'Assumption 4' }, heading: { ar: 'فرض وحدة القياس النقدي', en: 'Monetary Unit' }, details: { ar: 'النقود هي وحدة القياس والترجمة الموحدة لكافة المعاملات المالية، واستبعاد الأحداث التي لا يمكن قياسها نقدياً.', en: 'Money is the common measuring unit; non-quantifiable events are excluded from the ledger.' } },
    ],
    lab: {
      kind: 'case-audit',
      missionTitle: {
        ar: 'مختبر القاضي المحاسبي: احكم على الحالات وفق الفروض الأربع',
        en: 'Assumptions Auditor Lab: Judge 4 Real Workplace Cases',
      },
      missionInstruction: {
        ar: 'اقرأ كل موقف داخل الشركة، وحدد التصرف المحاسبي الصحيح والفرض الذي يحكمه.',
        en: 'Review each situation and select the valid accounting treatment and assumption.',
      },
      cases: [
        {
          id: 'assump-1',
          scenario: {
            ar: 'سحب مالك الشركة 4,000 د.أ من صندوق الشركة ليشتري سيارة خاصة لعائلته، وطلب تسجيلها كمصاريف دعاية للشركة!',
            en: 'The owner withdrew 4,000 JOD from firm cash to buy a personal family car and wants it booked as Company Marketing Expense!',
          },
          question: { ar: 'بصفتك محاسباً، ما التصرف الصحيح وما الفرض المحاسبي هنا؟', en: 'What is the proper action and assumption?' },
          options: [
            { id: 'entity', label: { ar: 'يُسجّل في «المسحوبات الشخصية» أو «جاري الشريك» (فرض الوحدة المحاسبية المستقلة)', en: 'Book to Personal Drawings / Partner Account (Separate Entity)' } },
            { id: 'period', label: { ar: 'يسجل كمصاريف شركة عادية (فرض الاستمرارية)', en: 'Record as company expense (Going Concern)' } },
          ],
          correctOptionId: 'entity',
          whyRight: {
            ar: 'فرض الوحدة المستقلة يفصل الذمة المالية للمالك عن المنشأة ويُقيّد أي سحب شخصي على حساب «المسحوبات الشخصية» أو «جاري الشريك».',
            en: 'Separate Entity separates owner personal affairs into Drawings / Partner Current Account.',
          },
        },
        {
          id: 'assump-2',
          scenario: {
            ar: 'أراد مدير الموارد البشرية تسجيل قيد مالي بمبلغ تقديري لـ «إخلاص الموظفين وروحهم المعنوية العالية» في الميزانية.',
            en: 'An HR manager wants to book a journal entry in the balance sheet for "high employee morale & loyalty".',
          },
          question: { ar: 'ما قرارك بشأن هذا القيد؟', en: 'What is your ruling?' },
          options: [
            { id: 'monetary', label: { ar: 'يُستبعد ولا يُسجل لعدم إمكانية قياسه بوحدة نقدية موضوعية (فرض وحدة القياس النقدي)', en: 'Exclude it — cannot be measured reliably in monetary units (Monetary Unit)' } },
            { id: 'ok', label: { ar: 'يسجل ضمن الأصول بمبلغ تقديري عشوائي', en: 'Record it under Assets with a guess' } },
          ],
          correctOptionId: 'monetary',
          whyRight: {
            ar: 'فرض وحدة القياس النقدي يترجم المعاملات بالنقود ويستبعد الأحداث التي لا يمكن قياسها نقدياً.',
            en: 'Monetary Unit requires excluding events that cannot be reliably measured in money.',
          },
        },
        {
          id: 'assump-3',
          scenario: {
            ar: 'قررت شركة ناشئة إصدار تقاريرها لقياس الربح أو الخسارة كل 12 شهراً بدلاً من انتظار انتهاء عمر المشروع بعد عشرات السنين.',
            en: 'A startup decides to report profit or loss every 12 months rather than waiting decades until shutdown.',
          },
          question: { ar: 'أي فرض محاسبي تطبقه الشركة؟', en: 'Which assumption supports this practice?' },
          options: [
            { id: 'period', label: { ar: 'فرض الفترة المحاسبية (الدورية)', en: 'Periodicity (Accounting Period) Assumption' } },
            { id: 'monetary', label: { ar: 'فرض وحدة القياس النقدي', en: 'Monetary Unit Assumption' } },
          ],
          correctOptionId: 'period',
          whyRight: {
            ar: 'تقسيم عمر المشروع المستمر إلى فترات دورية متساوية (سنة مالية عادة) لقياس النتائج دورياً هو فرض الفترة المحاسبية.',
            en: 'Slicing continuous business life into equal periods defines the Periodicity Assumption.',
          },
        },
        {
          id: 'assump-4',
          scenario: {
            ar: 'رفض المحاسب تقويم آلات المصنع بأسعار البيع القسري عند التصفية لأن المصنع يعمل بنشاط مستمر ولا توجد نية لإغلاقه.',
            en: 'The accountant refused to mark down factory equipment to fire-sale liquidation value because operations remain active.',
          },
          question: { ar: 'ما الأساس الذي استند إليه المحاسب؟', en: 'Which assumption backs this decision?' },
          options: [
            { id: 'going', label: { ar: 'فرض الاستمرارية (التصفية حالة استثنائية)', en: 'Going Concern (liquidation is exceptional)' } },
            { id: 'entity', label: { ar: 'فرض الوحدة المستقلة', en: 'Separate Entity Assumption' } },
          ],
          correctOptionId: 'going',
          whyRight: {
            ar: 'فرض الاستمرارية يفترض استمرار المنشأة إلى أجل غير مسمى وأن التصفية حالة استثنائية.',
            en: 'Going Concern assumes indefinite ongoing operation unless liquidation is imminent.',
          },
        },
      ],
    },
  },

  // ===========================================================================
  // LESSON 9: Accounting Principles (Numerical + Exceptions + Matching)
  // ===========================================================================
  {
    id: 9,
    emoji: '📜',
    durationMinutes: 8,
    xpReward: 75,
    shortTitle: { ar: '9. المبادئ المحاسبية الأربعة', en: '9. The 4 Accounting Principles' },
    title: {
      ar: 'المبادئ المحاسبية الأربعة وتطبيقاتها بالأرقام',
      en: 'The Four Accounting Principles & Applied Calculations',
    },
    subtitle: {
      ar: 'التكلفة التاريخية (وعيوبها)، تحقق الإيراد (واستثناءاته)، المقابلة، والإفصاح التام',
      en: 'Historical Cost (+ Limits), Revenue Recognition (+ Exceptions), Matching & Full Disclosure',
    },
    kidStoryTitle: {
      ar: '4 قواعد ذهبية تضبط التسجيل مثل ساعة سويسرية! ⌚',
      en: '4 Golden Rules Setting Accounts Like Clockwork! ⌚',
    },
    kidStorySteps: [
      {
        icon: '🏷️',
        heading: { ar: '1. التكلفة التاريخية = نسجل السعر على الفاتورة الأصلية', en: '1. Historical Cost = Original Receipt' },
        text: {
          ar: 'اشتريت أرضاً بـ 40,000 اليوم، وصارت تساوي 55,000 بعد سنة؛ تبقى مسجلة بـ 40,000! (عيوبها: مع التضخم لا تعكس القيمة الحالية وقد تصنع ربحاً وهمياً لقلة الإهلاك).',
          en: 'Record assets at original cost. Caveat: inflation distances books from current values and creates illusory profits via historical depreciation.',
        },
      },
      {
        icon: '🤝',
        heading: { ar: '2. تحقق الإيراد = عند البيع والتسليم (+ 3 استثناءات!)', en: '2. Revenue Recognition (+ 3 Exceptions)' },
        text: {
          ar: 'نسجل الإيراد لحظة تسليم السلعة أو أداء الخدمة. الاستثناءات الثلاثة: المقاولات (بنسبة الإنجاز)، الذهب والنفط (عند اكتمال الإنتاج)، والتقسيط (عند التحصيل).',
          en: 'Recognize at delivery/service point. Exceptions: construction (% completion), gold/oil (production completed), installment sales (cash collected).',
        },
      },
      {
        icon: '⚖️',
        heading: { ar: '3. المقابلة + 4. الإفصاح التام', en: '3. Matching + 4. Full Disclosure' },
        text: {
          ar: 'المقابلة: إيرادات 2026 تقابل مصاريف 2026 فقط (ومنها الإهلاك والتسويات). والإفصاح التام: لا نخفي أي معلومة مهمة عن المستثمر!',
          en: 'Matching pairs 2026 revenue only with 2026 costs (basis for depreciation & adjustments); Full Disclosure hides no material fact.',
        },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: المبادئ 4 — التكلفة التاريخية، تحقق الإيراد (وعنده استثناءات المقاولات/الذهب والنفط/التقسيط)، مقابلة الإيرادات بالمصروفات (أساس التسويات والإهلاك)، والإفصاح التام.',
      en: 'Golden Rule: Historical Cost, Revenue Recognition (plus 3 exceptions), Matching Principle (adjustments & depreciation), and Full Disclosure.',
    },
    academicPoints: [
      {
        badge: { ar: 'مبدأ 1', en: 'Principle 1' },
        heading: { ar: 'مبدأ التكلفة التاريخية (وعيوبها)', en: 'Historical Cost (& Its Criticisms)' },
        details: {
          ar: 'تسجيل الأصول والالتزامات بتكلفتها الفعلية عند الشراء دون تعديلها بتقلبات الأسعار.',
          en: 'Record assets and liabilities at actual acquisition cost without adjusting for subsequent price fluctuations.',
        },
        subPoints: [
          {
            ar: 'عيوبها: لا تعكس القيمة الحقيقية للأصول بمرور الزمن وخصوصاً في فترات التضخم، وتخلق أرباحاً وهمية لاحتساب الإهلاك على أسس تاريخية.',
            en: 'Drawbacks: ignores inflation-driven market value shifts and can overstate profit via low historical depreciation.',
          },
        ],
      },
      {
        badge: { ar: 'مبدأ 2', en: 'Principle 2' },
        heading: { ar: 'مبدأ تحقق (اعتراف) الإيراد واستثناءاته', en: 'Revenue Recognition & Exceptions' },
        details: {
          ar: 'يُعترف بالإيراد عند نقطة البيع وتسليم السلعة أو أداء الخدمة.',
          en: 'Generally recognized at point of sale / delivery of goods or service performance.',
        },
        subPoints: [
          {
            ar: 'الاستثناءات: أثناء الإنتاج (عقود المقاولات بنسبة الإنجاز)، عند اكتمال الإنتاج مباشرة (الذهب والنفط)، أو بعد التحصيل (البيع بالتقسيط).',
            en: 'Exceptions: during production (construction % completion), at completion (gold/oil), or upon cash collection (installment sales).',
          },
        ],
      },
      {
        badge: { ar: 'مبدأ 3', en: 'Principle 3' },
        heading: { ar: 'مبدأ مقابلة الإيرادات بالمصروفات', en: 'Matching Principle' },
        details: {
          ar: 'تحميل الفترة بما يخصها من مصروفات ساهمت في توليد إيرادات نفس الفترة، وهو الأساس في عمل التسويات الجردية واحتساب قسط الإهلاك للأصول الثابتة.',
          en: 'Charge each period with the expenses that helped earn that period’s revenues — foundation for adjusting entries & depreciation.',
        },
      },
      {
        badge: { ar: 'مبدأ 4', en: 'Principle 4' },
        heading: { ar: 'مبدأ الإفصاح التام', en: 'Full Disclosure' },
        details: {
          ar: 'شمول التقارير لكافة المعلومات المالية الضرورية لخدمة متخذي القرارات وعدم حجب أي بيانات جوهرية.',
          en: 'Include all material information necessary for users and conceal zero crucial facts.',
        },
      },
    ],
    lab: {
      kind: 'numeric-and-cases',
      missionTitle: {
        ar: 'مختبر حساب المبادئ: طبّق التكلفة والمقابلة والاستثناءات بيدك',
        en: 'Principles Calculator Lab: Apply Cost, Matching & Exceptions',
      },
      missionInstruction: {
        ar: 'احسب القيمتين الرقميتين في الأعلى، ثم حلّ الموقفين العمليين للاستثناءات والإفصاح.',
        en: 'Enter the exact accounting amounts in both numeric tasks, then rule on the 2 case decisions.',
      },
      numericTasks: [
        {
          id: 'prin-n1',
          badge: { ar: 'التكلفة التاريخية', en: 'Historical Cost' },
          scenario: {
            ar: 'اشترت الشركة قطعة أرض بسعر فعلي 40,000 د.أ في عام 2023. في نهاية 2026 ارتفع سعرها في السوق إلى 55,000 د.أ. بكم يجب تسجيل الأرض في الدفاتر وفق مبدأ التكلفة التاريخية؟',
            en: 'A firm purchased land for 40,000 JOD in 2023. By late 2026 its market price rose to 55,000 JOD. At what value is it recorded under Historical Cost?',
          },
          inputLabel: { ar: 'القيمة المسجلة بالدفاتر (د.أ)', en: 'Book Value to Record (JOD)' },
          unitLabel: { ar: 'د.أ', en: 'JOD' },
          expectedValue: 40000,
          hint: { ar: 'مبدأ التكلفة التاريخية يسجل الأصل بتكلفته الفعلية عند الشراء ولا يرفعه بتقلبات السوق.', en: 'Historical cost uses the original purchase price regardless of market rise.' },
          whyRight: {
            ar: 'صحيح! تبقى مسجلة بـ 40,000 د.أ (ومع ذلك نذكر في النقد الأكاديمي أن من عيوب التكلفة التاريخية تجاهل التضخم واحتساب إهلاك قد يخلق أرباحاً وهمية).',
            en: 'Correct! Booked at 40,000 JOD (noting the classic inflation limitation in academic evaluation).',
          },
        },
        {
          id: 'prin-n2',
          badge: { ar: 'مقابلة الإيرادات بالمصروفات', en: 'Matching Principle' },
          scenario: {
            ar: 'في عام 2026 حققت شركة إيرادات 15,000 د.أ، ودفعت مصروف رواتب 2026 = 3,000 د.أ، وقسط إهلاك 2026 = 1,000 د.أ، كما دفعت 2,000 د.أ إيجاراً مقدماً يخص عام 2027. احسب صافي ربح عام 2026 بدقة:',
            en: 'In 2026 a firm earned 15,000 JOD, incurred 2026 salaries of 3,000 + 2026 depreciation of 1,000, AND prepaid 2,000 JOD rent for 2027. Compute 2026 Net Income:',
          },
          inputLabel: { ar: 'صافي ربح عام 2026 (د.أ)', en: '2026 Net Income (JOD)' },
          unitLabel: { ar: 'د.أ', en: 'JOD' },
          expectedValue: 11000,
          hint: { ar: 'نطرح فقط مصروفات 2026 (3,000 + 1,000 = 4,000) من إيراد 15,000، ونستبعد الـ 2,000 لأنها تخص 2027!', en: 'Subtract only 2026 expenses (3,000 + 1,000) from 15,000; exclude 2027 prepaid rent!' },
          whyRight: {
            ar: 'ممتاز! 15,000 − (3,000 + 1,000) = 11,000 د.أ؛ لأن مبدأ المقابلة يحمّل السنة بما يخصها فقط وهو أساس التسويات الجردية والإهلاك.',
            en: 'Exact! 15,000 − 4,000 = 11,000 JOD; Matching aligns only current-period costs & depreciation.',
          },
        },
      ],
      decisionTasks: [
        {
          id: 'prin-d1',
          badge: { ar: 'استثناء تحقق الإيراد', en: 'Revenue Exception' },
          scenario: {
            ar: 'تعمل شركة مقاولات على بناء جسر مدته 4 سنوات وقد أنجزت 40% من المشروع هذا العام. متى تعترف بإيراد الـ 40% استثناءً من قاعدة التسليم النهائي؟',
            en: 'A construction firm has completed 40% of a 4-year bridge project this year. Under which exception can it recognize revenue during construction?',
          },
          options: [
            { id: 'pct', label: { ar: 'أثناء الإنتاج بنسبة الإنجاز (استثناء عقود المقاولات)', en: 'During production by Percentage of Completion' } },
            { id: 'never', label: { ar: 'لا يمكن الاعتراف بأي إيراد قبل مرور 4 سنوات', en: 'Never until the 4th year ends' } },
          ],
          correctOptionId: 'pct',
          whyRight: {
            ar: 'من الاستثناءات الثلاثة لتحقق الإيراد: أثناء الإنتاج (عقود المقاولات بنسبة الإنجاز)، وعند اكتمال الإنتاج (الذهب والنفط)، وبعد التحصيل (التقسيط).',
            en: 'Long-term construction recognizes revenue during production via % completion; gold/oil at production; installments after collection.',
          },
        },
        {
          id: 'prin-d2',
          badge: { ar: 'الإفصاح التام', en: 'Full Disclosure' },
          scenario: {
            ar: 'تواجه الشركة دعوى قضائية جوهرية في المحكمة قد تكلفها خسارة كبيرة، واقترح أحد الشركاء حذفها من الملاحظات كي لا يقلق المستثمرون.',
            en: 'A partner suggests omitting a major pending lawsuit from the notes so investors won’t worry.',
          },
          options: [
            { id: 'disclose', label: { ar: 'مرفوض — يجب ذكرها في الإيضاحات وفق مبدأ «الإفصاح التام»', en: 'Reject — must disclose per Full Disclosure Principle' } },
            { id: 'hide', label: { ar: 'موافق — نُخفي أي خبر مقلق لمتخذي القرار', en: 'Accept — conceal negative contingencies' } },
          ],
          correctOptionId: 'disclose',
          whyRight: {
            ar: 'مبدأ الإفصاح التام يوجب شمول التقارير كافة المعلومات الضرورية وعدم حجب أي بيانات جوهرية.',
            en: 'Full Disclosure requires revealing all material facts needed by decision-makers.',
          },
        },
      ],
    },
  },

  // ===========================================================================
  // LESSON 10: Accounting Conventions / Policies
  // ===========================================================================
  {
    id: 10,
    emoji: '🛡️',
    durationMinutes: 6,
    xpReward: 65,
    shortTitle: { ar: '10. السياسات المحاسبية الثلاث', en: '10. Accounting Conventions' },
    title: {
      ar: 'السياسات المحاسبية الثلاث (Accounting Conventions)',
      en: 'The Three Accounting Conventions',
    },
    subtitle: {
      ar: 'الحيطة والحذر (التحفظ)، الأهمية النسبية، والثبات والتجانس',
      en: 'Conservatism (Prudence), Materiality & Consistency',
    },
    kidStoryTitle: {
      ar: 'ثلاث حِكم ذكية يحبها كل محاسب محترف! 🧠',
      en: '3 Wise Habits Every Pro Accountant Uses! 🧠',
    },
    kidStorySteps: [
      {
        icon: '☔',
        heading: { ar: '1. الحيطة والحذر = خذ المظلة للخسارة ولا تحسب أرباحاً قبل حدوثها!', en: '1. Conservatism = Prepare for Loss, Wait for Profit' },
        text: {
          ar: 'إذا توقعت خسارة احسب حسابها فوراً (كمخصص الديون المشكوك فيها)، لكن لا تعدّ أرباحاً متوقعة إلا بعد تحققها! ونقيّم بضاعة آخر المدة بالتكلفة أو السوق أيهما أقل.',
          en: 'Account for expected losses (bad debt allowance, lower of cost or market), never anticipate unverified gains.',
        },
      },
      {
        icon: '📎',
        heading: { ar: '2. الأهمية النسبية = الدباسة الصغيرة لا تستحق جدول إهلاك 5 سنوات!', en: '2. Materiality = Don’t Sweat Tiny Pencils' },
        text: {
          ar: 'شراء أقلام وممحاة بـ 7 دنانير مبلغ صغير غير مؤثر؛ نسجله مصروفاً فورياً بدل تعقيده كأصل طويل الأجل.',
          en: 'Trivial stationery is expensed immediately rather than depreciated over years.',
        },
      },
      {
        icon: '🔁',
        heading: { ar: '3. الثبات والتجانس = لا تغيّر الميزان كل يوم حتى نقدر نقارن!', en: '3. Consistency = Compare Apples to Apples' },
        text: {
          ar: 'ثبات الطريقة المحاسبية من سنة لأخرى يجعل مقارنة أرباح 2025 مع 2026 عادلة ودقيقة.',
          en: 'Using consistent policies across periods enables fair year-to-year comparisons.',
        },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: السياسات 3 — الحيطة والحذر (التكلفة أو السوق أيهما أقل + مخصص ديون مشكوك فيها)، الأهمية النسبية، والثبات والتجانس.',
      en: 'Golden Rule: Conservatism (lower of cost/market & loss provisions), Materiality, and Consistency.',
    },
    academicPoints: [
      {
        badge: { ar: 'سياسة 1', en: 'Policy 1' },
        heading: { ar: 'سياسة الحيطة والحذر (التحفظ المحاسبي)', en: 'Conservatism / Prudence' },
        details: {
          ar: 'أخذ الخسائر المحتملة بالحسبان فور توقعها (مثل تكوين مخصص ديون مشكوك فيها)، وتجاهل الأرباح المتوقعة حتى تتحقق فعلياً، وتقييم بضاعة آخر المدة بسعر التكلفة أو السوق أيهما أقل.',
          en: 'Recognize probable losses immediately (e.g., bad-debt allowance), wait for actual profit realization, and value ending inventory at Lower of Cost or Market.',
        },
      },
      {
        badge: { ar: 'سياسة 2', en: 'Policy 2' },
        heading: { ar: 'سياسة الأهمية النسبية', en: 'Materiality' },
        details: {
          ar: 'التركيز على البنود المؤثرة في اتخاذ القرار، وإعفاء البنود الصغيرة من التطبيق الصارم للقواعد (مثل قيد الأدوات المكتبية الصغيرة كمصروف فور شرائها).',
          en: 'Focus rigor on decision-impacting items while expensing minor items (like small office stationery) immediately.',
        },
      },
      {
        badge: { ar: 'سياسة 3', en: 'Policy 3' },
        heading: { ar: 'مبدأ الثبات والتجانس', en: 'Consistency' },
        details: {
          ar: 'الالتزام بتطبيق نفس السياسات والمبادئ المحاسبية من فترة لأخرى لتمكين المقارنة الدقيقة بين الفترات المالية.',
          en: 'Apply identical accounting methods across periods to preserve valid financial comparison.',
        },
      },
    ],
    lab: {
      kind: 'numeric-and-cases',
      missionTitle: {
        ar: 'مختبر السياسات المحاسبية: قيّم المخزون واحكم على التحفظ والثبات',
        en: 'Conventions Lab: Inventory Valuation & Judgment Calls',
      },
      missionInstruction: {
        ar: 'قيّم بضاعة آخر المدة بيدك وفق الحيطة والحذر، ثم اتخذ القرار الصحيح في 3 مواقف.',
        en: 'Compute Lower-of-Cost-or-Market inventory value, then judge the 3 policy scenarios.',
      },
      numericTasks: [
        {
          id: 'conv-n1',
          badge: { ar: 'الحيطة والحذر (بضاعة آخر المدة)', en: 'Lower of Cost or Market' },
          scenario: {
            ar: 'عند الجرد، كانت تكلفة بضاعة آخر المدة 12,000 د.أ، بينما هبط سعرها في السوق إلى 9,500 د.أ. بأي مبلغ تقيّم البضاعة وفق سياسة الحيطة والحذر؟',
            en: 'At year-end, ending inventory cost is 12,000 JOD, while current market value dropped to 9,500 JOD. Under Conservatism, what amount must you report?',
          },
          inputLabel: { ar: 'قيمة بضاعة آخر المدة المعتمدة (د.أ)', en: 'Reported Inventory Value (JOD)' },
          unitLabel: { ar: 'د.أ', en: 'JOD' },
          expectedValue: 9500,
          hint: { ar: 'بضاعة آخر المدة تُقيّم بسعر التكلفة أو السوق أيهما أقل! أي الأقل بين 12,000 و9,500.', en: 'Pick the LOWER of Cost (12,000) or Market (9,500).' },
          whyRight: {
            ar: 'أحسنت! نختار الأقل (9,500 د.أ) تنفيذاً لسياسة الحيطة والحذر بأخذ الخسارة المتوقعة في الحسبان.',
            en: 'Correct! Lower of Cost or Market selects 9,500 JOD.',
          },
        },
      ],
      decisionTasks: [
        {
          id: 'conv-d1',
          badge: { ar: 'التحفظ المحاسبي', en: 'Prudence' },
          scenario: {
            ar: 'يتوقع المحاسب أن عميلاً متعثراً لن يسدد 3,000 د.أ، وفي الوقت نفسه يأمل توقيع صفقة جديدة الشهر القادم ستربح 10,000 د.أ. ماذا يسجل اليوم؟',
            en: 'An accountant expects a 3,000 JOD customer default AND hopes to win a 10,000 JOD deal next month. What should be booked today?',
          },
          options: [
            { id: 'provision', label: { ar: 'يكوّن مخصص ديون مشكوك فيها للخسارة المتوقعة (3,000) ويتجاهل ربح الصفقة المأمولة حتى يتحقق', en: 'Create a 3,000 bad-debt allowance now and ignore hoped-for profit until realized' } },
            { id: 'both', label: { ar: 'يسجل ربح الصفقة المأمولة اليوم كإيراد جاهز', en: 'Recognize the hoped-for 10,000 profit today' } },
          ],
          correctOptionId: 'provision',
          whyRight: {
            ar: 'هذه هي سياسة الحيطة والحذر: أخذ الخسائر المحتملة بالحسبان فور توقعها وتجاهل الأرباح المتوقعة حتى تتحقق فعلياً.',
            en: 'Conservatism recognizes expected losses immediately while waiting for profits to realize.',
          },
        },
        {
          id: 'conv-d2',
          badge: { ar: 'الأهمية النسبية', en: 'Materiality' },
          scenario: {
            ar: 'اشترت الشركة مكابس ورق وأقلاماً مكتبية بقيمة 7 د.أ، بينما يبلغ إجمالي مصاريفها السنوية ملايين الدنانير.',
            en: 'A multimillion-dinar firm purchases staplers and pens for 7 JOD.',
          },
          options: [
            { id: 'expense-now', label: { ar: 'تقيد الأدوات المكتبية الصغيرة كمصروف فور شرائها (الأهمية النسبية)', en: 'Expense stationery immediately upon purchase (Materiality)' } },
            { id: 'depreciate', label: { ar: 'تسجل الأقلام كأصل ثابت يُهلك على 10 سنوات', en: 'Capitalize pens and depreciate over 10 years' } },
          ],
          correctOptionId: 'expense-now',
          whyRight: {
            ar: 'سياسة الأهمية النسبية تُعفي البنود الصغيرة غير المؤثرة في القرار من التطبيق الصارم للرسملة والإهلاك.',
            en: 'Materiality exempts trivial items from strict asset capitalization.',
          },
        },
        {
          id: 'conv-d3',
          badge: { ar: 'الثبات والتجانس', en: 'Consistency' },
          scenario: {
            ar: 'أراد مدير تغيير طريقة احتساب الإهلاك كل سنة فقط ليبدو الربح أعلى عند المقارنة بالعام السابق.',
            en: 'A manager wants to switch depreciation methods every year just to inflate YoY comparisons.',
          },
          options: [
            { id: 'keep-consistent', label: { ar: 'مرفوض — يجب الالتزام بنفس السياسات لتمكين المقارنة الدقيقة (مبدأ الثبات والتجانس)', en: 'Reject — keep methods consistent for accurate comparability (Consistency)' } },
            { id: 'switch', label: { ar: 'يجوز تغيير السياسة عشوائياً كل شهر لتحسين المظهر', en: 'Allow random switching each period' } },
          ],
          correctOptionId: 'keep-consistent',
          whyRight: {
            ar: 'مبدأ الثبات والتجانس يضمن تطبيق نفس السياسات من فترة لأخرى لتمكين المقارنة الدقيقة.',
            en: 'Consistency safeguards meaningful period-over-period comparisons.',
          },
        },
      ],
    },
  },

  // ===========================================================================
  // LESSON 11: Accounting System Components & 1–5 Chart of Accounts Coding
  // ===========================================================================
  {
    id: 11,
    emoji: '🗂️',
    durationMinutes: 9,
    xpReward: 90,
    shortTitle: { ar: '11. مقومات النظام ودليل الحسابات (1-5)', en: '11. AIS Components & COA (1-5)' },
    title: {
      ar: 'مقومات نظام المعلومات المحاسبي ودليل الحسابات (1–5)',
      en: 'Accounting System Components & Chart of Accounts (1–5)',
    },
    subtitle: {
      ar: 'المستندات الداخلية والخارجية، الدفاتر الإلزامية والمساعدة، ودليل الحسابات الخماسي',
      en: 'Internal vs External Docs, Mandatory vs Auxiliary Books & 5-Group Chart Coding',
    },
    kidStoryTitle: {
      ar: 'مطبخ المحاسب المنظم: أوراق، دفاتر، وأرقام سحرية (1 إلى 5)! 📒',
      en: 'The Organized Accountant Toolkit: Docs, Ledgers & 1–5 Codes! 📒',
    },
    kidStorySteps: [
      {
        icon: '🧾',
        heading: { ar: '1. المستندات = الشاهد قبل التسجيل', en: '1. Source Docs = Proof Before Entry' },
        text: {
          ar: 'فواتير الشراء من المورد وإشعارات البنك «مستندات خارجية» وهي الأقوى قانونياً! أما مستند الصرف والقبض وفاتورة مبيعاتنا فهي «مستندات داخلية».',
          en: 'External docs (vendor invoices, bank notices) carry highest legal weight; internal docs include payment/receipt vouchers and sales bills.',
        },
      },
      {
        icon: '📘',
        heading: { ar: '2. الدفاتر الإلزامية مقابل المساعدة', en: '2. Mandatory vs. Auxiliary Books' },
        text: {
          ar: 'القانون يفرض 3 دفاتر إلزامية: (اليومية العامة، الجرد والميزانية، وصور المراسلات). أما الأستاذ العام وأستاذ المخازن والعملاء فدفاتر مساعدة (اختيارية).',
          en: 'Legally mandatory: General Journal, Inventory & Balance Book, Correspondence Copy Book. Auxiliary: General Ledger & sub-ledgers.',
        },
      },
      {
        icon: '🔢',
        heading: { ar: '3. دليل الحسابات الخماسي بالترتيب الدقيق (1–5)', en: '3. Five-Group Chart of Accounts (1–5)' },
        text: {
          ar: '(1) الأصول (مدينة)، (2) المطلوبات/الالتزامات (دائنة)، (3) حقوق الملكية (دائنة)، (4) الإيرادات (دائنة)، (5) المصروفات (مدينة)! تحفظها على أصابع يدك الخمسة!',
          en: '(1) Assets [Debit], (2) Liabilities [Credit], (3) Equity [Credit], (4) Revenues [Credit], (5) Expenses [Debit]!',
        },
      },
    ],
    goldenRule: {
      ar: 'القاعدة الذهبية: لا قيد دون مستند (والخارجي أقوى)، والدفاتر الإلزامية 3 (اليومية، الجرد والميزانية، صور المراسلات)، ودليلنا الخماسي: (1) أصول مدينة، (2) مطلوبات دائنة، (3) ملكية دائنة، (4) إيرادات دائنة، (5) مصروفات مدينة.',
      en: 'Golden Rule: External docs hold strongest proof; 3 mandatory books; Chart Groups: (1) Assets Dr, (2) Liabilities Cr, (3) Equity Cr, (4) Revenues Cr, (5) Expenses Dr.',
    },
    academicPoints: [
      {
        badge: { ar: 'أولاً', en: 'Part 1' },
        heading: { ar: 'المجموعة المستندية (داخلية وخارجية)', en: 'Documentary Collection' },
        details: {
          ar: 'هي المصدر الموضوعي الذي تثبت به العمليات المالية قبل تسجيلها:',
          en: 'Objective proof supporting every accounting transaction:',
        },
        subPoints: [
          {
            ar: 'مستندات داخلية: تصدر من داخل المنشأة (مستند صرف، مستند قبض، فاتورة مبيعات).',
            en: 'Internal Docs: issued internally (payment voucher, receipt voucher, sales invoice).',
          },
          {
            ar: 'مستندات خارجية: تصدر من أطراف خارج المنشأة وتعتبر أعلى حجية في الإثبات القانوني (فواتير المشتريات، إشعارات البنك).',
            en: 'External Docs: issued by outsiders — highest legal proof (purchase invoices, bank notices).',
          },
        ],
      },
      {
        badge: { ar: 'ثانياً', en: 'Part 2' },
        heading: { ar: 'المجموعة الدفترية (إلزامية ومساعدة)', en: 'Bookkeeping Ledgers' },
        details: {
          ar: 'الدفاتر والسجلات التي تُقيد وتُبوب فيها المعاملات المالية:',
          en: 'Formal registers storing chronological and classified records:',
        },
        subPoints: [
          {
            ar: 'دفاتر إلزامية قانوناً: دفتر اليومية العامة (للتسجيل الزمني)، دفتر الجرد والميزانية، ودفتر صور المراسلات.',
            en: 'Legally Mandatory: General Journal (chronological), Inventory & Balance Sheet Book, Correspondence Copy Book.',
          },
          {
            ar: 'دفاتر مساعدة (اختيارية): دفتر الأستاذ العام (للتبويب والترحيل)، ودفاتر أستاذ المخازن والعملاء المساعدين.',
            en: 'Auxiliary (Optional): General Ledger (posting/classification), Inventory & Customer Subsidiary Ledgers.',
          },
        ],
      },
      {
        badge: { ar: 'ثالثاً', en: 'Part 3' },
        heading: { ar: 'دليل الحسابات الخماسي (Chart of Accounts)', en: '5-Group Chart of Accounts' },
        details: {
          ar: 'فهرس منظم يحدد أسماء الحسابات وأرقامها ويقسمها إلى خمس مجموعات رئيسية:',
          en: 'Structured index organizing account names, codes, and normal balances across five main groups:',
        },
        subPoints: [
          { ar: '1. الأصول (طبيعتها مدينة)', en: '1. Assets (Normal Balance: Debit)' },
          { ar: '2. المطلوبات / الالتزامات (طبيعتها دائنة)', en: '2. Liabilities (Normal Balance: Credit)' },
          { ar: '3. حقوق الملكية (طبيعتها دائنة)', en: '3. Owners’ Equity (Normal Balance: Credit)' },
          { ar: '4. الإيرادات (طبيعتها دائنة)', en: '4. Revenues (Normal Balance: Credit)' },
          { ar: '5. المصروفات (طبيعتها مدينة)', en: '5. Expenses (Normal Balance: Debit)' },
        ],
      },
    ],
    lab: {
      kind: 'coa-docs',
      missionTitle: {
        ar: 'مختبر ختام الوحدة 1: صنّف المستندات والدفاتر وابنِ دليل الحسابات (1–5)',
        en: 'Unit 1 Capstone Lab: Classify Docs/Books & Code Chart of Accounts (1–5)',
      },
      missionInstruction: {
        ar: 'في القسم (أ) صنّف كل عنصر لمكانه المستندي أو الدفتري الصحيح، وفي القسم (ب) اكتب رقم المجموعة (1–5) والطبيعة (مدين/دائن) لكل حساب.',
        en: 'Part A: Classify documents and books. Part B: Assign the exact group number (1–5) and Normal Balance (Dr/Cr) for all 5 accounts.',
      },
      docItems: [
        {
          id: 'cd-1',
          label: { ar: 'فواتير المشتريات وإشعارات البنك', en: 'Vendor Purchase Invoices & Bank Notices' },
          correctCategory: 'external-doc',
          whyRight: { ar: 'مستندات خارجية تصدر من أطراف خارج المنشأة وتُعد أعلى حجية في الإثبات القانوني.', en: 'External documents carrying highest legal evidentiary authority.' },
        },
        {
          id: 'cd-2',
          label: { ar: 'مستند الصرف ومستند القبض وفاتورة المبيعات', en: 'Payment Voucher, Receipt Voucher & Sales Invoice' },
          correctCategory: 'internal-doc',
          whyRight: { ar: 'مستندات داخلية تصدر من داخل المنشأة نفسها.', en: 'Internal documents generated inside the business.' },
        },
        {
          id: 'cd-3',
          label: { ar: 'دفتر اليومية العامة ودفتر الجرد والميزانية ودفتر صور المراسلات', en: 'General Journal, Inventory & Balance Book, Correspondence Copy Book' },
          correctCategory: 'mandatory-book',
          whyRight: { ar: 'هذه الدفاتر الثلاثة هي الدفاتر الإلزامية قانوناً.', en: 'These three constitute the legally mandatory books.' },
        },
        {
          id: 'cd-4',
          label: { ar: 'دفتر الأستاذ العام ودفاتر أستاذ المخازن والعملاء', en: 'General Ledger & Inventory/Customer Sub-Ledgers' },
          correctCategory: 'auxiliary-book',
          whyRight: { ar: 'دفاتر مساعدة (اختيارية) تسهل التبويب والترحيل ومتابعة التفصيل.', en: 'Auxiliary (optional) books used for posting and subsidiary tracking.' },
        },
      ],
      coaRows: [
        {
          id: 'coa-1',
          accountName: { ar: 'النقدية بالصندوق والبنك', en: 'Cash on Hand & at Bank' },
          exampleHint: { ar: 'ممتلكات وموارد اقتصادية للمنشأة', en: 'Economic resource owned by firm' },
          expectedGroup: '1',
          expectedNormalBalance: 'debit',
          whyRight: { ar: 'مجموعة (1) الأصول — وطبيعتها دائماً مدينة.', en: 'Group (1) Assets — Normal balance: Debit.' },
        },
        {
          id: 'coa-2',
          accountName: { ar: 'الدائنون والقروض البنكية', en: 'Accounts Payable & Bank Loans' },
          exampleHint: { ar: 'ديون وتعهدات للغير', en: 'Debts owed to outsiders' },
          expectedGroup: '2',
          expectedNormalBalance: 'credit',
          whyRight: { ar: 'مجموعة (2) المطلوبات / الالتزامات — وطبيعتها دائماً دائنة.', en: 'Group (2) Liabilities — Normal balance: Credit.' },
        },
        {
          id: 'coa-3',
          accountName: { ar: 'رأس المال', en: 'Owner’s Capital' },
          exampleHint: { ar: 'صافي حق أصحاب المشروع', en: 'Owners’ residual claim' },
          expectedGroup: '3',
          expectedNormalBalance: 'credit',
          whyRight: { ar: 'مجموعة (3) حقوق الملكية — وطبيعتها دائنة.', en: 'Group (3) Owners’ Equity — Normal balance: Credit.' },
        },
        {
          id: 'coa-4',
          accountName: { ar: 'إيرادات المبيعات والخدمات', en: 'Sales & Service Revenues' },
          exampleHint: { ar: 'تدفقات ناتجة عن بيع السلع والخدمات', en: 'Inflows from sales & services' },
          expectedGroup: '4',
          expectedNormalBalance: 'credit',
          whyRight: { ar: 'مجموعة (4) الإيرادات — وطبيعتها دائنة.', en: 'Group (4) Revenues — Normal balance: Credit.' },
        },
        {
          id: 'coa-5',
          accountName: { ar: 'مصروف الرواتب والإيجار', en: 'Salaries & Rent Expense' },
          exampleHint: { ar: 'تكاليف لتوليد الإيرادات', en: 'Outflows incurred to earn revenue' },
          expectedGroup: '5',
          expectedNormalBalance: 'debit',
          whyRight: { ar: 'مجموعة (5) المصروفات — وطبيعتها مدينة.', en: 'Group (5) Expenses — Normal balance: Debit.' },
        },
      ],
    },
  },
];
