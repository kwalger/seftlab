// Spaced repetition for missed structures (a small Leitner system). Pure functions, unit-tested.
//
// Every real answer (any quiz mode) updates a structure's box:
//   wrong  -> box 0, due now
//   right  -> next box, due after REVIEW_INTERVAL_DAYS[box]; box GRADUATED_BOX leaves the review list
// Only structures that were missed at least once are ever reviewed.

export const REVIEW_INTERVAL_DAYS = [0, 1, 3, 7, 16] as const;
export const GRADUATED_BOX = REVIEW_INTERVAL_DAYS.length;
export const REVIEW_ROUND_LENGTH = 10;
const DAY = 24 * 60 * 60 * 1000;

export interface ReviewFields {
  box?: number;
  dueAt?: string | null;
  lastMissAt: string | null;
}

export function scheduleAfter(prev: { box?: number } | undefined, correct: boolean, now: Date): { box: number; dueAt: string | null } {
  if (!correct) return { box: 0, dueAt: now.toISOString() };
  const box = Math.min((prev?.box ?? 0) + 1, GRADUATED_BOX);
  return { box, dueAt: box >= GRADUATED_BOX ? null : new Date(now.getTime() + REVIEW_INTERVAL_DAYS[box] * DAY).toISOString() };
}

export interface ReviewQueue {
  /** Due now, most overdue first. */
  due: string[];
  /** Scheduled later, soonest first. */
  upcoming: { id: string; dueAt: string }[];
}

export function reviewQueue(stats: Readonly<Record<string, ReviewFields>>, now: Date, isKnown: (id: string) => boolean): ReviewQueue {
  const items: { id: string; dueAt: string }[] = [];
  for (const [id, s] of Object.entries(stats)) {
    if (!s.lastMissAt || (s.box ?? 0) >= GRADUATED_BOX || !isKnown(id)) continue;
    // Progress saved before scheduling existed has no dueAt: a past miss is due now.
    items.push({ id, dueAt: s.dueAt ?? s.lastMissAt });
  }
  items.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const t = now.toISOString();
  return {
    due: items.filter((i) => i.dueAt <= t).map((i) => i.id),
    upcoming: items.filter((i) => i.dueAt > t),
  };
}
