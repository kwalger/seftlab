import { accountName, accountOrder, getAccount } from './accounts';
import type { AccId, Cell, ExpLine, GradeOut, JournalStep, LineAns, TableStep } from './types';

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function fmt(n: number): string {
  const v = round2(n);
  const s = Math.abs(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
  return v < 0 ? `(${s})` : s;
}

/* ------------------------------------------------------------------ */
/* قراءة الأرقام والمعادلات البسيطة (مثل Excel: =1200+300)               */
/* ------------------------------------------------------------------ */
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

function normalize(input: string): string {
  return input
    .trim()
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/[٬,،\s]/g, '')
    .replace(/[×x]/g, '*')
    .replace(/÷/g, '/');
}

function parsePlain(s: string): number | null {
  const t = s.replace(/^\((.*)\)$/, '-$1');
  if (!/^-?\d*\.?\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

/** مُقيِّم حسابي آمن (+ - * / أقواس ونسبة مئوية) بدون eval. */
export function evalExpr(raw: string): number | null {
  const s = normalize(raw);
  const tokens = s.match(/\d+\.?\d*|\.\d+|[+\-*/()%]/g);
  if (!tokens || tokens.join('') !== s) return null;
  let i = 0;
  let bad = false;
  const peek = () => tokens[i];
  const expr = (): number => {
    let v = term();
    while (peek() === '+' || peek() === '-') {
      const op = tokens[i++];
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  };
  const term = (): number => {
    let v = factor();
    while (peek() === '*' || peek() === '/') {
      const op = tokens[i++];
      const r = factor();
      if (op === '/' && r === 0) bad = true;
      v = op === '*' ? v * r : r === 0 ? 0 : v / r;
    }
    return v;
  };
  const factor = (): number => {
    if (peek() === '-') {
      i++;
      return -factor();
    }
    if (peek() === '+') {
      i++;
      return factor();
    }
    let v = primary();
    while (peek() === '%') {
      i++;
      v /= 100;
    }
    return v;
  };
  const primary = (): number => {
    const t = tokens[i++];
    if (t === '(') {
      const v = expr();
      if (tokens[i++] !== ')') bad = true;
      return v;
    }
    const n = Number(t);
    if (t === undefined || !Number.isFinite(n)) {
      bad = true;
      return 0;
    }
    return n;
  };
  const v = expr();
  if (bad || i !== tokens.length || !Number.isFinite(v)) return null;
  return Math.round(v * 1e9) / 1e9;
}

/** رقم عادي أو معادلة (تبدأ بـ = أو تحوي عمليات). null إذا فارغ/غير صالح. */
export function evalCell(input: string): number | null {
  const s = normalize(input.startsWith('=') ? input.slice(1) : input);
  if (s === '') return null;
  const plain = parsePlain(s);
  if (plain !== null) return plain;
  return /[+\-*/()%]/.test(s) ? evalExpr(s) : null;
}

/* ------------------------------------------------------------------ */
/* الترحيل وميزان المراجعة                                              */
/* ------------------------------------------------------------------ */
export function isBalanced(lines: ExpLine[]): boolean {
  let d = 0;
  let c = 0;
  for (const l of lines) {
    d += l.d ?? 0;
    c += l.c ?? 0;
  }
  return Math.abs(d - c) < 0.005 && d > 0;
}

/** أرصدة الحسابات (مدين − دائن) بعد ترحيل القيود، مع رصيد افتتاحي اختياري. */
export function balancesOf(entries: ExpLine[][], start?: Map<AccId, number>): Map<AccId, number> {
  const bal = new Map<AccId, number>(start ?? []);
  for (const e of entries) {
    for (const l of e) bal.set(l.acc, round2((bal.get(l.acc) ?? 0) + (l.d ?? 0) - (l.c ?? 0)));
  }
  return bal;
}

export interface TRow {
  acc: AccId;
  debit: number;
  credit: number;
}
export function trialBalance(bal: Map<AccId, number>): { rows: TRow[]; totalD: number; totalC: number } {
  const rows: TRow[] = [...bal.entries()]
    .filter(([, v]) => Math.abs(v) >= 0.005)
    .sort((a, b) => accountOrder(a[0]) - accountOrder(b[0]))
    .map(([acc, v]) => ({ acc, debit: v > 0 ? v : 0, credit: v < 0 ? -v : 0 }));
  return {
    rows,
    totalD: round2(rows.reduce((s, r) => s + r.debit, 0)),
    totalC: round2(rows.reduce((s, r) => s + r.credit, 0)),
  };
}

export interface TAccount {
  acc: AccId;
  debits: number[];
  credits: number[];
  balance: number;
}
/** دفتر أستاذ حي من قيود الطالب (سطور صالحة فقط). */
export function ledgerFromAnswers(entries: LineAns[][]): TAccount[] {
  const map = new Map<string, TAccount>();
  for (const lines of entries) {
    for (const l of lines) {
      const amt = evalCell(l.amount);
      if (!l.acc || amt === null || amt <= 0) continue;
      let t = map.get(l.acc);
      if (!t) {
        t = { acc: l.acc, debits: [], credits: [], balance: 0 };
        map.set(l.acc, t);
      }
      if (l.side === 'D') t.debits.push(amt);
      else t.credits.push(amt);
    }
  }
  const out = [...map.values()];
  for (const t of out) {
    t.balance = round2(t.debits.reduce((s, v) => s + v, 0) - t.credits.reduce((s, v) => s + v, 0));
  }
  return out.sort((a, b) => accountOrder(a.acc) - accountOrder(b.acc));
}

/* ------------------------------------------------------------------ */
/* التصحيح                                                             */
/* ------------------------------------------------------------------ */
const sideWord = (v: number) => (v > 0 ? 'مدين' : 'دائن');

export function gradeJournal(step: JournalStep, lines: LineAns[]): GradeOut {
  const given = new Map<string, number>();
  let totalD = 0;
  let totalC = 0;
  for (const l of lines) {
    const amt = evalCell(l.amount);
    if (!l.acc || amt === null || amt <= 0) continue;
    if (l.side === 'D') totalD += amt;
    else totalC += amt;
    given.set(l.acc, round2((given.get(l.acc) ?? 0) + (l.side === 'D' ? amt : -amt)));
  }
  const expected = new Map<string, number>();
  for (const l of step.expected) {
    expected.set(l.acc, round2((expected.get(l.acc) ?? 0) + (l.d ?? 0) - (l.c ?? 0)));
  }

  const feedback: string[] = [];
  let right = 0;
  for (const [acc, exp] of expected) {
    const g = given.get(acc);
    if (g === undefined || Math.abs(g) < 0.005) {
      feedback.push(`ينقص القيد حساب «${accountName(acc)}» (${sideWord(exp)} ${fmt(Math.abs(exp))}).`);
    } else if (Math.abs(g - exp) < 0.5) {
      right += 1;
    } else if (g * exp < 0) {
      feedback.push(`جانب «${accountName(acc)}» معكوس؛ الصحيح ${sideWord(exp)}.`);
    } else {
      feedback.push(`مبلغ «${accountName(acc)}» غير صحيح؛ الصحيح ${fmt(Math.abs(exp))}.`);
    }
  }
  let extra = 0;
  for (const [acc, g] of given) {
    if (!expected.has(acc) && Math.abs(g) >= 0.005) {
      extra += 1;
      feedback.push(`حساب «${accountName(acc)}» ليس مطلوباً في هذا القيد.`);
    }
  }
  const balanced = Math.abs(totalD - totalC) < 0.005 && totalD > 0;
  if (given.size > 0 && !balanced) {
    feedback.push(`القيد غير متزن: المدين ${fmt(totalD)} والدائن ${fmt(totalC)}.`);
  }
  const denom = Math.max(expected.size, expected.size + extra);
  const score = denom === 0 ? 0 : right / denom;
  const correct = right === expected.size && extra === 0 && balanced;
  return { score, correct, feedback };
}

export const isInput = (c: Cell): c is { ans: number; tol?: number; unit?: string } => 'ans' in c;

export function gradeTable(step: TableStep, answers: string[][]): GradeOut {
  const feedback: string[] = [];
  let total = 0;
  let right = 0;
  const cells: (boolean | undefined)[][] = step.rows.map((row, r) =>
    row.cells.map((cell, c) => {
      if (!isInput(cell)) return undefined;
      total += 1;
      const raw = answers[r]?.[c] ?? '';
      const val = evalCell(raw);
      const tol = cell.tol ?? 0.5;
      const ok = val === null ? raw.trim() === '' && cell.ans === 0 : Math.abs(val - cell.ans) <= tol;
      if (ok) right += 1;
      else
        feedback.push(
          `${row.label}${step.cols[c] ? ` — ${step.cols[c]}` : ''}: الصحيح ${fmt(cell.ans)}${cell.unit ?? ''}.`
        );
      return ok;
    })
  );
  return { score: total ? right / total : 0, correct: total > 0 && right === total, feedback, cells };
}

export const blankTable = (step: TableStep): string[][] => step.rows.map((r) => r.cells.map(() => ''));
export const blankLines = (n = 2): LineAns[] =>
  Array.from({ length: n }, (_, i) => ({ acc: '', side: i === 0 ? 'D' : 'C', amount: '' }) as LineAns);

/** سطور الحل النموذجي بصيغة إجابة الطالب (لزر «أظهر الحل»). */
export function expectedAsAnswer(step: JournalStep): LineAns[] {
  return step.expected.map((l) => ({
    acc: l.acc,
    side: l.d ? 'D' : 'C',
    amount: String(l.d ?? l.c ?? ''),
  }));
}

export const accountLabel = (id: string) => {
  const a = getAccount(id);
  return `${a.code} · ${a.name}`;
};
