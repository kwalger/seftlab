import { StudentTalent } from '@/types';
import { LabMetadata } from '@/data/mock-data';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seftlab.com';

export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

export function getRootJsonLd() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      '@id': `${BASE_URL}/#organization`,
      name: 'مبادرة SEFT Lab التطوعية — Skills, Experience, Future, Training (seftlab.com)',
      url: BASE_URL,
      logo: `${BASE_URL}/pwa-512x512.png`,
      description:
        'مبادرة SEFT Lab التطوعية الفردية المجانية في التعليم والتدريب العملي والابتكار لتمكين طلبة الجامعات والخريجين وسد فجوة التطبيق العملي عبر 4 مختبرات وتصحيح آلي وبروفايل مخرجات أعمال دون أي رسوم.',
      founder: {
        '@type': 'Person',
        name: 'حسن عبدالرحمن العرجان',
        jobTitle: 'مؤسس مبادرة SEFT Lab التطوعية للتعليم والتدريب العملي',
        image: `${BASE_URL}/founder-hasan-alarjan.jpg`,
        url: `${BASE_URL}/about`,
        sameAs: ['https://ibb.co/qY9QF7wS'],
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Amman',
        addressCountry: 'JO',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${BASE_URL}/#website`,
      name: 'SEFT Lab — seftlab.com',
      url: BASE_URL,
      inLanguage: 'ar',
      potentialAction: {
        '@type': 'SearchAction',
        target: `${BASE_URL}/labs?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

export function getCourseJsonLd(lab: LabMetadata) {
  return {
    '@context': 'https://schema.org',
    '@type': ['Course', 'LearningResource'],
    name: lab.title,
    description: lab.description,
    provider: {
      '@type': 'Organization',
      name: 'SEFT Lab — seftlab.com',
      sameAs: BASE_URL,
    },
    educationalLevel: 'Beginner to Advanced',
    learningResourceType: 'Interactive Simulation Lab',
    inLanguage: 'ar',
    teaches: lab.skillsLearned,
    url: `${BASE_URL}${lab.slug}`,
  };
}

export function getPersonJsonLd(student: StudentTalent) {
  if (!student.isPublicToCompanies) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: student.fullName,
    url: `${BASE_URL}/students/${student.username}`,
    description: student.bio,
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: student.university,
    },
    knowsAbout: [
      student.major,
      'المحاسبة المالية',
      'التسويق الرقمي',
      'إدارة الأعمال',
      'Python',
    ],
    address: {
      '@type': 'PostalAddress',
      addressLocality: student.city,
    },
  };
}

export function getBreadcrumbJsonLd(
  items: { name: string; path: string }[]
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${BASE_URL}${item.path}`,
    })),
  };
}

export const HOME_FAQS: { question: string; answer: string }[] = [
  {
    question: 'هل SEFT Lab مبادرة تطوعية مجانية فعلاً دون أي رسوم؟',
    answer:
      'نعم، SEFT Lab مبادرة تطوعية فردية غير ربحية ممولة ذاتياً، وتقدّم المختبرات الأربعة والتصحيح الآلي وبروفايل الأعمال العملي مجاناً بالكامل (0 د.أ) لضمان تكافؤ الفرص لطلبة الجامعات والخريجين دون عوائق.',
  },
  {
    question: 'كيف يبني الطالب بروفايل أعمال حقيقي يعرض كفاءته أمام أصحاب العمل؟',
    answer:
      'ينفّذ الطالب سيناريوهات ومشاريع عملية داخل المختبرات؛ فتظهر مخرجاته الفعلية في بروفايله كأكواد ومشاريع في بايثون، وعمليات وقيود وقوائم مالية في المحاسبة، وتحليلات وقرارات في الإدارة والتسويق.',
  },
  {
    question: 'كيف تميّز المنصة بين السجلات الحقيقية والنماذج التوضيحية عند التقييم؟',
    answer:
      'ترتبط المؤشرات المعروضة بالمعطيات الفعلية للمنصة (المستخدمون النشطون، الواجبات العملية المنشورة حالياً، والمختبرات المبنية)، بينما تُوسَم قوائم المتصدرين والشركات النموذجية صراحةً بأنها «نماذج محاكاة توضيحية — ليست بيانات تشغيلية أو مستفيدين فعليين».',
  },
  {
    question: 'هل أحتاج إلى خبرة مسبقة أو حاسوب متطور للبدء؟',
    answer:
      'لا. تبدأ التدريب مباشرة من الهاتف أو الكمبيوتر دون رسوم أو اشتراكات، مع حفظ محلي تلقائي وتصحيح آلي فوري يشرح الخطأ وسببه خطوة بخطوة.',
  },
  {
    question: 'ما مدى استدامة المبادرة وتغطيتها الجغرافية؟',
    answer:
      'تعمل المبادرة بمعمارية سحابية خفيفة (Zero Server Load) تقلّل كلفة التشغيل إلى الحد الأدنى وتضمن استمرارية التمويل الذاتي التطوعي، مع تغطية رقمية شاملة لمحافظات الأردن وإتاحة مفتوحة للطلبة العرب.',
  },
  {
    question: 'كيف تستفيد الجامعات وأصحاب العمل من المبادرة؟',
    answer:
      'يمكن لأعضاء هيئة التدريس إنشاء شعب وواجبات مجانية بتصحيح آلي وتقارير أداء، بينما يطّلع أصحاب العمل مجاناً على مخرجات الطلبة العملية في بروفايلاتهم بدلاً من الاعتماد على السير الذاتية النظرية.',
  },
];

export function getFaqJsonLd(
  faqs: { question: string; answer: string }[] = HOME_FAQS
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: f.answer,
      },
    })),
  };
}

export const HOME_FAQS_EN: { question: string; answer: string }[] = [
  {
    question: 'Is SEFT Lab genuinely a 100% free voluntary initiative with no fees?',
    answer:
      'Yes. SEFT Lab is an individual, non-profit, self-funded voluntary initiative providing all four labs, automated grading, and the practical portfolio completely free of charge (0 JOD) to ensure equal opportunity for students and graduates.',
  },
  {
    question: 'How does a student build a real practical portfolio for employers?',
    answer:
      'Learners execute practical projects inside the interactive labs—producing verified Python scripts, double-entry accounting ledgers and financial statements, and marketing/management analyses documented directly on their profile.',
  },
  {
    question: 'How does the platform distinguish live records from illustrative demo models?',
    answer:
      'Live impact panels pull real platform records (active users, published practical tasks, built-in labs), while sample leaderboards and demo company pages carry explicit labels marking them as illustrative simulation models.',
  },
  {
    question: 'Do I need prior experience or a high-spec computer to get started?',
    answer:
      'No. You can start training immediately from any smartphone or computer with zero fees or subscriptions, supported by automatic local saving and step-by-step instant feedback.',
  },
  {
    question: 'How sustainable is the initiative and what is its geographic reach?',
    answer:
      'Built on a lightweight Zero Server Load browser-first architecture that minimizes hosting overhead, enabling sustained self-funded operation across all governorates of Jordan and open access for learners regionally.',
  },
  {
    question: 'How do universities and employers benefit from SEFT Lab?',
    answer:
      'Faculty members can launch free course sections with auto-graded assignments and performance reports, while employers can review verified practical student outputs instead of relying solely on theoretical CVs.',
  },
];

