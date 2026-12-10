import type { StudentTalent } from '@/types';

/**
 * When a public student profile should be indexed by search engines.
 *
 * - private: the student turned off `isPublicToCompanies`. Never show the name in metadata.
 * - demo: an illustrative sample profile from `STUDENTS_DATA`, not a real person.
 * - incomplete: a real public profile with nothing to show yet (no points, badges,
 *   achievements or own bio). It stays reachable but is `noindex` until it has content,
 *   so Google does not index dozens of near-empty pages.
 */
export type StudentIndexability = 'indexable' | 'private' | 'demo' | 'incomplete';

/** Bio that `mapFirestoreDocToStudentTalent` fills in when the student wrote none. */
const DEFAULT_BIO_PREFIX = 'طالب مسجل في مختبرات منصة SEFT Lab التطبيقية';

export function hasOwnBio(student: StudentTalent): boolean {
  const bio = student.bio.trim();
  return bio.length >= 20 && !bio.startsWith(DEFAULT_BIO_PREFIX);
}

export function getStudentIndexability(
  student: StudentTalent,
  isSimulated: boolean
): StudentIndexability {
  if (!student.isPublicToCompanies) return 'private';
  if (isSimulated) return 'demo';

  const hasRealName =
    student.fullName.trim().length > 1 &&
    student.fullName.trim().toLowerCase() !== student.username.toLowerCase();
  const hasWork =
    student.totalXp > 0 ||
    student.earnedBadges.length > 0 ||
    student.topAchievements.length > 0;

  if (!hasRealName || !(hasWork || hasOwnBio(student))) return 'incomplete';
  return 'indexable';
}

/** Labs the student actually worked in, for `knowsAbout` and the description. */
const LAB_TOPICS: Record<string, string> = {
  accounting: 'المحاسبة المالية',
  marketing: 'التسويق الرقمي',
  management: 'إدارة الأعمال',
  python: 'البرمجة ببايثون',
};

export function getStudentTopics(student: StudentTalent): string[] {
  return Object.entries(student.labXp)
    .filter(([, xp]) => xp > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([lab]) => LAB_TOPICS[lab])
    .filter((topic): topic is string => Boolean(topic));
}

/** Search description built from public profile fields only (never the email). */
export function getStudentSeoDescription(student: StudentTalent): string {
  const topics = getStudentTopics(student);
  const work = topics.length
    ? `مخرجات عملية موثقة في ${topics.join('، ')}`
    : 'مخرجات عملية ومهارات موثقة في مختبرات SEFT Lab';
  const base = `بروفايل الأعمال العملي لـ ${student.fullName} (${student.major} - ${student.university}) على SEFT Lab: ${work}.`;
  if (!hasOwnBio(student)) return base;
  const bio = student.bio.trim().replace(/\s+/g, ' ');
  const room = 300 - base.length - 1;
  if (room < 40) return base;
  return `${base} ${bio.length > room ? `${bio.slice(0, room - 1).trimEnd()}…` : bio}`;
}

/** Google profile photos come at 96px; ask for a size social cards can use. */
export function getStudentShareImage(student: StudentTalent): string | null {
  const src = student.photoURL || student.avatarUrl;
  if (!src || !/^https:\/\//i.test(src)) return null;
  if (/googleusercontent\.com\//i.test(src)) {
    return src.replace(/=s\d+(-c)?$/i, '=s400-c');
  }
  return src;
}

/** Only real http(s) links the student added themself (LinkedIn, GitHub, portfolio). */
export function getStudentSameAs(student: StudentTalent): string[] {
  return [student.linkedinUrl, student.githubOrPortfolio]
    .map((url) => (url || '').trim())
    .filter((url) => /^https?:\/\/[^\s]+\.[^\s]+/i.test(url));
}
