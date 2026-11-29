// Pure quiz logic for the anatomy lab (no React, no DOM), so it can be unit-tested.
//
// Modes
//   identify-mcq    a structure is highlighted; pick its name from 4 options
//   identify-typed  a structure is highlighted; type its name (Arabic, English or Latin)
//   locate          a name is shown; click the structure on the model
//   label           numbered pins sit on several structures; place each name on its pin
//
// XP is "mastery XP": a structure earns XP in a mode only the first time it is answered
// correctly in that mode. Repeating rounds cannot farm points, and every point maps to
// one real correct answer.

import { normalizeQuery } from './search';
import type { AnatomyStructure } from './types';

export type QuizMode = 'identify-mcq' | 'identify-typed' | 'locate' | 'label';

export const QUIZ_MODES: QuizMode[] = ['identify-mcq', 'identify-typed', 'locate', 'label'];
export const XP_PER_MASTERY: Record<QuizMode, number> = { 'identify-mcq': 2, 'identify-typed': 4, locate: 3, label: 2 };
export const ROUND_LENGTH = 10;
export const LABEL_BOARD_SIZE = 5;

export interface QuizQuestion {
  mode: QuizMode;
  target: AnatomyStructure;
  /** Option structures for identify-mcq (target included), in display order. */
  options: AnatomyStructure[];
}

export interface QuizAnswer {
  targetId: string;
  mode: QuizMode;
  correct: boolean;
  /** What the student gave: an option id, typed text, or the clicked structure id. */
  given: string | null;
}

/** Small deterministic PRNG (mulberry32) so tests and replays are reproducible. */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Only structures with a mesh can be highlighted or clicked. */
export function quizPool(structures: AnatomyStructure[]): AnatomyStructure[] {
  return structures.filter((s) => s.meshName);
}

export function displayName(s: AnatomyStructure, locale: 'ar' | 'en'): string {
  return locale === 'ar' ? s.nameAr ?? s.nameEn : s.nameEn;
}

/**
 * Three distractors whose display names differ from the target and from each other.
 * Structures that share an ancestor with the target (e.g. other ribs for a rib) come first,
 * so options are plausible rather than random.
 */
export function pickDistractors(
  target: AnatomyStructure,
  pool: AnatomyStructure[],
  rng: () => number,
  locale: 'ar' | 'en'
): AnatomyStructure[] {
  const targetName = displayName(target, locale);
  const related = new Set(target.tags);
  // In Arabic, an option shown in English (no Arabic term yet) next to Arabic ones gives the
  // answer away, so options share the target's script whenever the pool allows.
  const sameScript = (s: AnatomyStructure) => locale === 'en' || Boolean(s.nameAr) === Boolean(target.nameAr);
  const candidates = shuffle(
    pool.filter((s) => s.id !== target.id && displayName(s, locale) !== targetName),
    rng
  ).sort((a, b) => {
    const sa = sameScript(a) ? 1 : 0;
    const sb = sameScript(b) ? 1 : 0;
    if (sa !== sb) return sb - sa;
    const ra = a.tags.filter((t) => related.has(t)).length;
    const rb = b.tags.filter((t) => related.has(t)).length;
    return rb - ra;
  });
  // Take from the closest third, shuffled, so the answer is not always the odd one out.
  const nearPool = candidates.filter(sameScript);
  const near = shuffle(nearPool.slice(0, Math.max(6, Math.ceil(nearPool.length / 3))), rng);
  const out: AnatomyStructure[] = [];
  const names = new Set([targetName]);
  for (const s of [...near, ...candidates]) {
    const n = displayName(s, locale);
    if (names.has(n)) continue;
    names.add(n);
    out.push(s);
    if (out.length === 3) break;
  }
  return out;
}

/**
 * Build a round. Structures the student has not mastered in this mode come first;
 * mastered ones fill the rest, so a round is always full length when the pool allows.
 */
export function buildRound(
  mode: QuizMode,
  pool: AnatomyStructure[],
  mastered: ReadonlySet<string>,
  rng: () => number,
  locale: 'ar' | 'en',
  length = ROUND_LENGTH
): QuizQuestion[] {
  // Typed answers need a name the student can reasonably type in the current language.
  const usable = mode === 'identify-typed' && locale === 'ar' ? pool.filter((s) => s.nameAr) : pool;
  const fresh = shuffle(usable.filter((s) => !mastered.has(s.id)), rng);
  const seen = shuffle(usable.filter((s) => mastered.has(s.id)), rng);
  const targets = [...fresh, ...seen].slice(0, Math.min(length, usable.length));
  return targets.map((target) => ({
    mode,
    target,
    options: mode === 'identify-mcq' ? shuffle([target, ...pickDistractors(target, pool, rng, locale)], rng) : [],
  }));
}

/** Levenshtein distance, capped for speed: returns cap+1 once the distance exceeds cap. */
export function editDistance(a: string, b: string, cap = 2): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > cap) return cap + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Strip the Arabic definite article from each word so "عظم فخذ" matches "عظم الفخذ". */
function looseForm(text: string): string {
  return normalizeQuery(text)
    .split(' ')
    .map((w) => w.replace(/^ال/, ''))
    .join(' ');
}

/**
 * A typed answer is correct if it matches the Arabic, English or Latin name after
 * normalization, allowing one typo for names of 6+ characters. Side matters:
 * "left femur" is not accepted for the right femur.
 */
export function checkTypedAnswer(input: string, target: AnatomyStructure): boolean {
  const given = looseForm(input);
  if (!given) return false;
  for (const name of [target.nameAr, target.nameEn, target.nameLatin]) {
    if (!name) continue;
    const expected = looseForm(name);
    if (given === expected) return true;
    if (expected.length >= 6 && editDistance(given, expected, 1) <= 1) {
      // A one-letter typo must not flip the side (أيمن/أيسر, left/right).
      const flipsSide = /أيمن|ايمن|يمنى|يمني|right/.test(given) !== /أيمن|ايمن|يمنى|يمني|right/.test(expected);
      if (!flipsSide) return true;
    }
  }
  return false;
}

export function gradeAnswer(question: QuizQuestion, given: string | null): QuizAnswer {
  let correct = false;
  if (given !== null) {
    if (question.mode === 'identify-typed') correct = checkTypedAnswer(given, question.target);
    else correct = given === question.target.id;
  }
  return { targetId: question.target.id, mode: question.mode, correct, given };
}

/** Structure ids answered correctly this round that were not mastered before. */
export function newlyMastered(answers: QuizAnswer[], mastered: ReadonlySet<string>): string[] {
  const out = new Set<string>();
  for (const a of answers) if (a.correct && !mastered.has(a.targetId)) out.add(a.targetId);
  return [...out];
}

export function roundXp(mode: QuizMode, newIds: string[]): number {
  return newIds.length * XP_PER_MASTERY[mode];
}

/**
 * Structures for one labeling board. Unmastered ones come first. Names must differ, and structures
 * under different parent concepts are preferred, so a board rarely holds a left/right pair or five
 * neighbouring ribs whose pins would sit on top of each other.
 */
export function buildLabelBoard(
  pool: AnatomyStructure[],
  mastered: ReadonlySet<string>,
  rng: () => number,
  locale: 'ar' | 'en',
  size = LABEL_BOARD_SIZE
): AnatomyStructure[] {
  const fresh = shuffle(pool.filter((s) => !mastered.has(s.id)), rng);
  const seen = shuffle(pool.filter((s) => mastered.has(s.id)), rng);
  const out: AnatomyStructure[] = [];
  const names = new Set<string>();
  const parents = new Set<string>();
  // Unmastered first; within each group, spread over different parents before allowing repeats.
  const passes: [AnatomyStructure[], boolean][] = [
    [fresh, true],
    [fresh, false],
    [seen, true],
    [seen, false],
  ];
  for (const [ordered, pass] of passes) {
    for (const s of ordered) {
      if (out.length === size) break;
      if (out.includes(s)) continue;
      const n = displayName(s, locale);
      if (names.has(n)) continue;
      if (pass && s.parentId && parents.has(s.parentId)) continue; // relax only if the pool is too small
      out.push(s);
      names.add(n);
      if (s.parentId) parents.add(s.parentId);
    }
  }
  return out;
}

/** Grade a board: `placed` maps each pin's structure id to the structure id of the name dropped on it. */
export function gradeLabelBoard(targets: AnatomyStructure[], placed: Readonly<Record<string, string | null>>): QuizAnswer[] {
  return targets.map((t) => {
    const given = placed[t.id] ?? null;
    return { targetId: t.id, mode: 'label' as const, correct: given === t.id, given };
  });
}

/**
 * Review round: "identify with choices" questions for structures due in the spaced-repetition
 * queue, possibly from several systems. Distractors come from the target's own system.
 */
export function buildReviewRound(
  targets: AnatomyStructure[],
  structures: AnatomyStructure[],
  rng: () => number,
  locale: 'ar' | 'en',
  length = ROUND_LENGTH
): QuizQuestion[] {
  return targets
    .filter((t) => t.meshName)
    .slice(0, length)
    .map((target) => ({
      mode: 'identify-mcq' as const,
      target,
      options: shuffle([target, ...pickDistractors(target, quizPool(structures.filter((s) => s.system === target.system)), rng, locale)], rng),
    }));
}
