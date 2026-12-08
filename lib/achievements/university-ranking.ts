/**
 * University ranking built only from verified lab results stored on each
 * student's Firestore profile (`labProgress`), never from self-reported or
 * demo XP. A completed accounting case or a mastered anatomy structure only
 * exists there after the student actually solved it in the lab.
 */

/** Anatomy XP per mastered structure, kept in sync with `XP_PER_MASTERY` in lib/labs/anatomy/quiz.ts. */
const ANATOMY_XP: Record<string, number> = { 'identify-mcq': 2, 'identify-typed': 4, locate: 3, label: 2 };

export interface RankableUser {
  university?: unknown;
  organizationOrUniversity?: unknown;
  role?: unknown;
  /** set when the student confirmed name/university/major themselves */
  profileCompletedAt?: unknown;
  labProgress?: {
    accountingCycle?: Record<string, { xp?: unknown } | undefined>;
    anatomy?: { mastered?: Record<string, Record<string, unknown> | undefined> };
  };
}

export interface UniversityRow {
  university: string;
  /** verified lab points (sum of XP earned in labs that record verified results) */
  points: number;
  /** completed practical lab cases (e.g. the full accounting cycle) */
  completions: number;
  /** students from this university with at least one verified result */
  students: number;
  rank: number;
}

const PLACEHOLDERS = new Set(['', '-', '—', 'غير محدد', 'غير محددة', 'n/a', 'na', 'none', 'other', 'أخرى']);

/** Normalize a university name so small spelling variants count as one university. */
export function normalizeUniversity(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const name = raw
    .replace(/[ً-ْـ]/g, '') // tashkeel + tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/\s+/g, ' ')
    .trim();
  if (PLACEHOLDERS.has(name.toLowerCase())) return null;
  return name;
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

export function rankUniversities(users: RankableUser[]): UniversityRow[] {
  const byName = new Map<string, { display: string; points: number; completions: number; students: number }>();
  for (const u of users) {
    if (typeof u.role === 'string' && u.role && u.role.toLowerCase() !== 'student') continue;
    // sign-in alone fills a default university, so only count universities the student confirmed
    if (!u.profileCompletedAt) continue;
    const display = typeof u.university === 'string' && u.university.trim() ? u.university : u.organizationOrUniversity;
    const key = normalizeUniversity(display);
    if (!key) continue;
    const { points, completions } = verifiedResults(u);
    if (points === 0 && completions === 0) continue;
    const row = byName.get(key) ?? { display: String(display).trim(), points: 0, completions: 0, students: 0 };
    row.points += points;
    row.completions += completions;
    row.students += 1;
    byName.set(key, row);
  }
  const rows = [...byName.values()].sort(
    (a, b) => b.points - a.points || b.completions - a.completions || a.display.localeCompare(b.display, 'ar')
  );
  // shared rank for ties
  let lastRank = 0;
  return rows.map((r, i) => {
    const prev = rows[i - 1];
    const rank = prev && prev.points === r.points && prev.completions === r.completions ? lastRank : i + 1;
    lastRank = rank;
    return { university: r.display, points: r.points, completions: r.completions, students: r.students, rank };
  });
}

export function findUniversityRank(rows: UniversityRow[], university: string | undefined | null): UniversityRow | null {
  const key = normalizeUniversity(university);
  if (!key) return null;
  return rows.find((r) => normalizeUniversity(r.university) === key) ?? null;
}
