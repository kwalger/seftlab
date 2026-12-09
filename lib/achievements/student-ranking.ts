/**
 * Student leaderboard for the launch at Zarqa University. Points come only
 * from verified lab results stored on each student's Firestore profile
 * (`labProgress`), never from self-reported or demo XP.
 */
import { mapFirestoreDocToStudentTalent } from '@/lib/student-profile';

/** Anatomy XP per mastered structure, kept in sync with `XP_PER_MASTERY` in lib/labs/anatomy/quiz.ts. */
const ANATOMY_XP: Record<string, number> = { 'identify-mcq': 2, 'identify-typed': 4, locate: 3, label: 2 };

export const LAUNCH_UNIVERSITY_AR = 'جامعة الزرقاء';

export interface RankableUser {
  university?: unknown;
  organizationOrUniversity?: unknown;
  role?: unknown;
  isPublicToCompanies?: unknown;
  labProgress?: {
    accountingCycle?: Record<string, { xp?: unknown } | undefined>;
    anatomy?: { mastered?: Record<string, Record<string, unknown> | undefined> };
  };
}

export interface StudentRow {
  username: string;
  fullName: string;
  initials: string;
  major: string;
  photoURL?: string;
  /** verified lab points */
  points: number;
  /** completed practical lab courses (e.g. Accounting 1) */
  completions: number;
  rank: number;
}

/** Normalize Arabic spelling so «جامعة الزرقاء» and «جامعه الزرقاء» match. */
export function normalizeArabic(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[ً-ْـ]/g, '') // tashkeel + tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/** Zarqa University in Arabic or English (Zarqa / Zarka). */
export function isLaunchUniversity(raw: unknown): boolean {
  const n = normalizeArabic(raw);
  return n.includes('الزرقاء') || n.includes('زرقاء') || /zarq?a|zarka/.test(n);
}

export function verifiedResults(user: RankableUser): { points: number; completions: number } {
  let points = 0;
  let completions = 0;
  for (const run of Object.values(user.labProgress?.accountingCycle ?? {})) {
    if (!run) continue;
    completions += 1;
    const xp = Number(run.xp);
    if (Number.isFinite(xp) && xp > 0) points += Math.round(xp);
  }
  for (const [mode, ids] of Object.entries(user.labProgress?.anatomy?.mastered ?? {})) {
    if (!ids) continue;
    points += Object.keys(ids).length * (ANATOMY_XP[mode] ?? 0);
  }
  return { points, completions };
}

/**
 * Every registered student at the launch university, ranked by verified points.
 * Students who opted out of a public profile (isPublicToCompanies === false) are left out.
 */
export function rankStudents(docs: { id: string; data: Record<string, unknown> }[]): StudentRow[] {
  const rows: Omit<StudentRow, 'rank'>[] = [];
  for (const { id, data } of docs) {
    const u = data as RankableUser;
    if (typeof u.role === 'string' && u.role && u.role.toLowerCase() !== 'student') continue;
    if (u.isPublicToCompanies === false) continue;
    const profile = mapFirestoreDocToStudentTalent(id, data);
    if (!isLaunchUniversity(profile.university)) continue;
    if (!profile.username) continue;
    const { points, completions } = verifiedResults(u);
    rows.push({
      username: profile.username,
      fullName: profile.fullName,
      initials: profile.initials,
      major: profile.major,
      photoURL: profile.photoURL,
      points,
      completions,
    });
  }
  rows.sort(
    (a, b) => b.points - a.points || b.completions - a.completions || a.fullName.localeCompare(b.fullName, 'ar')
  );
  // tied students share a rank
  let lastRank = 0;
  return rows.map((r, i) => {
    const prev = rows[i - 1];
    const rank = prev && prev.points === r.points && prev.completions === r.completions ? lastRank : i + 1;
    lastRank = rank;
    return { ...r, rank };
  });
}

export function findStudentRank(rows: StudentRow[], username: string | undefined | null): StudentRow | null {
  if (!username) return null;
  const u = username.toLowerCase();
  return rows.find((r) => r.username.toLowerCase() === u) ?? null;
}
