import { StudentTalent } from '@/types';
import { LabMetadata } from '@/data/mock-data';
import {
  FOUNDER_ALTERNATE_NAMES,
  FOUNDER_AWARDS,
  FOUNDER_BIO_AR,
  FOUNDER_BIO_EN,
  FOUNDER_IMAGE_PATH,
  FOUNDER_NAME_AR,
  FOUNDER_NAME_EN,
  FOUNDER_SAME_AS,
  FOUNDER_TITLE_AR,
  INITIATIVE_EXPANSION,
  INITIATIVE_FOUNDING_DATE,
  INITIATIVE_NAME_AR,
  INITIATIVE_NAME_EN,
  INITIATIVE_PARTNERS,
  INITIATIVE_SAME_AS,
} from '@/lib/founder-profile';
import {
  getStudentSameAs,
  getStudentSeoDescription,
  getStudentShareImage,
  getStudentTopics,
} from '@/lib/seo/student-profile-seo';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://seftlab.com';

export const ORGANIZATION_ID = `${BASE_URL}/#organization`;
export const WEBSITE_ID = `${BASE_URL}/#website`;
export const FOUNDER_ID = `${BASE_URL}/about#founder`;

export function safeJsonLdStringify(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

/** The founder as one Person node; every page refers to it by `FOUNDER_ID`. */
export function getFounderPersonJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': FOUNDER_ID,
    name: FOUNDER_NAME_AR,
    alternateName: [FOUNDER_NAME_EN, ...FOUNDER_ALTERNATE_NAMES],
    givenName: 'حسن',
    familyName: 'العرجان',
    jobTitle: FOUNDER_TITLE_AR,
    description: FOUNDER_BIO_AR,
    disambiguatingDescription: FOUNDER_BIO_EN,
    image: {
      '@type': 'ImageObject',
      url: `${BASE_URL}${FOUNDER_IMAGE_PATH}`,
      caption: `${FOUNDER_NAME_AR} (${FOUNDER_NAME_EN})`,
    },
    url: `${BASE_URL}/about`,
    mainEntityOfPage: `${BASE_URL}/about`,
    worksFor: { '@id': ORGANIZATION_ID },
    knowsLanguage: ['ar', 'en'],
    ...(FOUNDER_SAME_AS.length ? { sameAs: FOUNDER_SAME_AS } : {}),
    ...(FOUNDER_AWARDS.length
      ? { award: FOUNDER_AWARDS.map((a) => `${a.nameAr} (${a.nameEn}) ${a.year}`) }
      : {}),
  };
}

export function getRootJsonLd() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': ['Organization', 'EducationalOrganization'],
      '@id': ORGANIZATION_ID,
      name: INITIATIVE_NAME_EN,
      alternateName: [INITIATIVE_NAME_AR, `SEFT Lab — ${INITIATIVE_EXPANSION}`, 'seftlab.com'],
      url: BASE_URL,
      logo: `${BASE_URL}/pwa-512x512.png`,
      description:
        'مبادرة SEFT Lab التطوعية الفردية المجانية في التعليم والتدريب العملي والابتكار لتمكين طلبة الجامعات والخريجين وسد فجوة التطبيق العملي عبر 4 مختبرات وتصحيح آلي وبروفايل مخرجات أعمال دون أي رسوم.',
      founder: { '@id': FOUNDER_ID },
      ...(INITIATIVE_FOUNDING_DATE ? { foundingDate: INITIATIVE_FOUNDING_DATE } : {}),
      ...(INITIATIVE_SAME_AS.length ? { sameAs: INITIATIVE_SAME_AS } : {}),
      ...(INITIATIVE_PARTNERS.length
        ? {
            memberOf: INITIATIVE_PARTNERS.map((p) => ({
              '@type': 'Organization',
              name: p.name,
              url: p.url,
            })),
          }
        : {}),
      knowsAbout: ['المحاسبة المالية', 'التسويق الرقمي', 'إدارة الأعمال', 'Python', 'العمل التطوعي'],
      areaServed: { '@type': 'Country', name: 'Jordan' },
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Amman',
        addressCountry: 'JO',
      },
    },
    getFounderPersonJsonLd(),
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      name: 'SEFT Lab — seftlab.com',
      url: BASE_URL,
      inLanguage: 'ar',
      publisher: { '@id': ORGANIZATION_ID },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${BASE_URL}/labs?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];
}

/** /about: an AboutPage about the initiative, with the founder as a main subject. */
export function getAboutPageJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': `${BASE_URL}/about#webpage`,
    url: `${BASE_URL}/about`,
    name: `عن مبادرة SEFT Lab ومؤسسها ${FOUNDER_NAME_AR}`,
    inLanguage: 'ar',
    isPartOf: { '@id': WEBSITE_ID },
    about: [{ '@id': ORGANIZATION_ID }, { '@id': FOUNDER_ID }],
    primaryImageOfPage: `${BASE_URL}${FOUNDER_IMAGE_PATH}`,
  };
}

/** /press: the media kit page. */
export function getPressPageJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${BASE_URL}/press#webpage`,
    url: `${BASE_URL}/press`,
    name: 'المركز الإعلامي لمبادرة SEFT Lab',
    inLanguage: 'ar',
    isPartOf: { '@id': WEBSITE_ID },
    about: [{ '@id': ORGANIZATION_ID }, { '@id': FOUNDER_ID }],
  };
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

/**
 * ProfilePage + Person for a public student profile. Call it only for indexable
 * profiles (see `getStudentIndexability`). Public profile fields only: no email,
 * no uid, no city (it is often a default, not something the student entered).
 */
export function getStudentProfileJsonLd(student: StudentTalent) {
  if (!student.isPublicToCompanies) return null;
  const url = `${BASE_URL}/students/${student.username}`;
  const image = getStudentShareImage(student);
  const sameAs = getStudentSameAs(student);
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${url}#profilepage`,
    url,
    name: `${student.fullName} — بروفايل الأعمال العملي`,
    description: getStudentSeoDescription(student),
    inLanguage: 'ar',
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: {
      '@type': 'Person',
      '@id': `${url}#person`,
      name: student.fullName,
      url,
      ...(image ? { image } : {}),
      ...(sameAs.length ? { sameAs } : {}),
      affiliation: [
        { '@type': 'CollegeOrUniversity', name: student.university },
        { '@id': ORGANIZATION_ID },
      ],
      knowsAbout: [student.major, ...getStudentTopics(student)],
      ...(student.topAchievements.length ? { award: student.topAchievements.slice(0, 5) } : {}),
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

