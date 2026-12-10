/**
 * الملخصات وأوراق العمل (محاسبة 1).
 * كل ملف PDF محوّل لصور صفحات بـ public/study-files/<id>/NN.jpg
 * عشان ينعرض جوّا الموقع بدون ما ينرفع ملف الـ PDF نفسه.
 */

export type StudyFileKind = 'ملخص' | 'ورقة عمل' | 'حلول' | 'أمثلة';

export interface StudyFile {
  id: string;
  title: string;
  description: string;
  kind: StudyFileKind;
  pages: number;
  /** نسبة عرض الصفحة لطولها */
  ratio: number;
  author?: string;
}

const A4 = 1400 / 1980;

export const STUDY_FILES: StudyFile[] = [
  {
    id: 'mid-summary',
    title: 'ملخص الميد · محاسبة 1',
    description: 'ملخص شامل لمادة الميد كاملة: المفاهيم، المعادلة، القيود، والقوائم المالية.',
    kind: 'ملخص',
    pages: 76,
    ratio: 1400 / 1982,
    author: 'Muhnnad Rabah',
  },
  {
    id: 'account-nature',
    title: 'طبيعة الحسابات (مهم جداً)',
    description: 'القيد المزدوج، معنى المدين والدائن، وطبيعة المجموعات الخمس عند الزيادة والنقصان.',
    kind: 'ملخص',
    pages: 4,
    ratio: A4,
  },
  {
    id: 'ch2-examples',
    title: 'أمثلة الفصل الثاني: تحليل العملية المالية',
    description: 'عناصر معادلة الميزانية، أنواع الأصول والالتزامات، وأمثلة محلولة على تحليل العمليات.',
    kind: 'أمثلة',
    pages: 7,
    ratio: A4,
  },
  {
    id: 'ch2-solutions',
    title: 'حل أسئلة الفصل الثاني',
    description: 'إجابات أسئلة الفصل الثاني مع خطوات الحل للأسئلة الحسابية.',
    kind: 'حلول',
    pages: 7,
    ratio: A4,
  },
  {
    id: 'ch3-solutions',
    title: 'حل أسئلة الفصل الثالث',
    description: 'إجابات تمارين الفصل الثالث مع تفصيل الحسابات.',
    kind: 'حلول',
    pages: 8,
    ratio: A4,
  },
  {
    id: 'amal-cycle',
    title: 'سؤال شامل على الدورة المحاسبية: منشأة الأمل',
    description: 'عمليات كانون الأول 2026: التحليل، اليومية، الترحيل للأستاذ، ميزان المراجعة، والقوائم المالية الثلاث.',
    kind: 'ورقة عمل',
    pages: 1,
    ratio: 1400 / 1981,
  },
  {
    id: 'acc1-question',
    title: 'سؤال شامل: منشأة الأفق للخدمات المحاسبية',
    description: 'عمليات شهر كانون الثاني 2026: اليومية، الترحيل للأستاذ، ميزان المراجعة، والقوائم المالية.',
    kind: 'ورقة عمل',
    pages: 4,
    ratio: A4,
  },
  {
    id: 'worksheet',
    title: 'ورقة عمل: قيود الفصل الرابع',
    description: 'سؤال شامل لجميع أفكار قيود الفصل الرابع (محلات محي الدين) مع الحل.',
    kind: 'ورقة عمل',
    pages: 3,
    ratio: 1400 / 1812,
  },
];

export const pageSrc = (id: string, page: number) => `/study-files/${id}/${String(page).padStart(2, '0')}.jpg`;
