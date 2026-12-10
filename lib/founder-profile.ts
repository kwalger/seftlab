/**
 * One source of truth for the founder and the initiative: names, bio and the
 * facts the press, Google and Wikipedia editors can check.
 *
 * Rule: only verifiable facts go here. A field left `null` or `[]` is simply not
 * shown on the site or in the JSON-LD. Fill it in when the evidence exists
 * (a public link someone else can open), never with a guess.
 */

export const FOUNDER_NAME_AR = 'حسن عبدالرحمن العرجان';
/**
 * The one English spelling used everywhere. It should match the founder's
 * passport / LinkedIn spelling; change it here only.
 */
export const FOUNDER_NAME_EN = 'Hasan Abdulrahman Alarjan';

/** Other spellings people search for; they all point at the same person. */
export const FOUNDER_ALTERNATE_NAMES = [
  'حسن العرجان',
  'حسن عبد الرحمن العرجان',
  'Hasan Alarjan',
  'Hasan Al-Arjan',
  'Hassan Alarjan',
  'Hassan Abdulrahman Al-Arjan',
];

export const FOUNDER_TITLE_AR = 'مؤسس مبادرة SEFT Lab التطوعية للتعليم والتدريب العملي';
export const FOUNDER_TITLE_EN = 'Founder of SEFT Lab, a voluntary practical-training initiative (seftlab.com)';

export const FOUNDER_IMAGE_PATH = '/founder-hasan-alarjan.jpg';

/** Short factual bio: only what the site itself shows. */
export const FOUNDER_BIO_AR =
  'حسن عبدالرحمن العرجان مؤسس مبادرة SEFT Lab (seftlab.com)، وهي مبادرة تطوعية فردية غير ربحية وممولة ذاتياً من الأردن، تقدّم لطلبة الجامعات والخريجين مختبرات تدريب عملي مجانية في المحاسبة المالية والتسويق الرقمي وإدارة الأعمال والبرمجة ببايثون، مع تصحيح آلي وبروفايل أعمال يوثّق مخرجات الطالب الفعلية.';
export const FOUNDER_BIO_EN =
  'Hasan Abdulrahman Alarjan is the founder of SEFT Lab (seftlab.com), an individual, non-profit, self-funded voluntary initiative from Jordan that gives university students and graduates free hands-on labs in financial accounting, digital marketing, business management and Python, with automated grading and a portfolio of their verified work.';

/**
 * Public profiles that belong to the founder (LinkedIn, X, Facebook, Instagram,
 * GitHub, YouTube, a Wikidata item, ORCID...). Full https URLs only.
 * TODO(owner): add the founder's real profile links.
 */
export const FOUNDER_SAME_AS: string[] = [];

/**
 * Awards and recognitions with a public source that names the founder or SEFT Lab.
 * TODO(owner): the Hussein bin Abdullah II Award for Voluntary Work is in the site's
 * keywords; add it here only with the year, the exact level (winner, nominee...) and
 * a link to the official announcement or press article.
 */
export interface Recognition {
  nameAr: string;
  nameEn: string;
  year: string;
  /** Public link that proves it (official list, news article). Required. */
  sourceUrl: string;
}
export const FOUNDER_AWARDS: Recognition[] = [];

/** Independent press coverage (newspapers, TV, university news). TODO(owner). */
export interface PressMention {
  outlet: string;
  title: string;
  date: string;
  url: string;
}
export const PRESS_MENTIONS: PressMention[] = [];

/** Media contact for journalists. TODO(owner): a dedicated address, not a personal one. */
export const PRESS_CONTACT_EMAIL: string | null = null;

export const INITIATIVE_NAME_AR = 'مبادرة SEFT Lab التطوعية';
export const INITIATIVE_NAME_EN = 'SEFT Lab';
export const INITIATIVE_EXPANSION = 'Skills, Experience, Future, Training';

/**
 * Launch date, as YYYY or YYYY-MM-DD.
 * TODO(owner): the real public launch date of seftlab.com.
 */
export const INITIATIVE_FOUNDING_DATE: string | null = null;

/** The initiative's own social pages. TODO(owner). */
export const INITIATIVE_SAME_AS: string[] = [];

/** Partners that agreed to be named (universities, NGOs, employers). TODO(owner). */
export interface Partner {
  name: string;
  url: string;
}
export const INITIATIVE_PARTNERS: Partner[] = [];
