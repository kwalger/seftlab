/**
 * Grading with explanations taken from the instructor's handouts, so a wrong
 * answer is answered with the rule the student needs, not just "wrong".
 */
import { acc, accName, GROUP_LABEL, GROUP_SINGULAR, natureSentence, SIDE_LABEL, type Group, type Side } from './accounts';
import type { Line } from './books';

export const SRC_NATURE = 'ملف «طبيعة الحسابات»: جدول طبيعة المجموعات الخمس';
export const SRC_KEYS = 'أمثلة الفصل الثاني: مفاتيح الكلمات';

// ------------------------------------------------------------------ journal

export interface DraftLine {
  accountId: string;
  side: Side;
  amount: number | null;
}

export interface Feedback {
  correct: boolean;
  messages: string[];
}

function sumBy(lines: Line[]) {
  const m = new Map<string, number>();
  for (const l of lines) m.set(`${l.accountId}|${l.side}`, (m.get(`${l.accountId}|${l.side}`) ?? 0) + l.amount);
  return m;
}

/** `specific` names the exact accounts; the first try only gets a general nudge. */
export function gradeEntry(draft: DraftLine[], expected: Line[], specific: boolean): Feedback {
  const filled = draft.filter((l) => l.accountId && l.amount !== null && l.amount > 0) as Line[];
  if (filled.length < draft.length || filled.length < 2) {
    return {
      correct: false,
      messages: ['كل سطر بده حساب ومبلغ، والقيد بده طرف مدين وطرف دائن على الأقل.'],
    };
  }
  const messages: string[] = [];
  const dr = filled.filter((l) => l.side === 'debit').reduce((s, l) => s + l.amount, 0);
  const cr = filled.filter((l) => l.side === 'credit').reduce((s, l) => s + l.amount, 0);
  if (dr !== cr) {
    messages.push(
      `القيد مش متوازن: المدين ${dr.toLocaleString('en-US')} والدائن ${cr.toLocaleString('en-US')}. القيد المزدوج: مجموع المدين لازم يساوي مجموع الدائن.`
    );
  }
  const got = sumBy(filled);
  const want = sumBy(expected);
  const detail: string[] = [];
  for (const [k, amount] of want) {
    const [id, side] = k.split('|') as [string, Side];
    const opp = `${id}|${side === 'debit' ? 'credit' : 'debit'}`;
    if (got.has(k)) {
      if (got.get(k) !== amount) detail.push(`مبلغ «${accName(id)}» مش صحيح. ارجع لنص العملية.`);
    } else if (got.has(opp)) {
      const a = acc(id);
      const increased = side === a.normal;
      detail.push(
        `«${accName(id)}» بالطرف الغلط. هون الحساب ${increased ? 'زاد' : 'نقص'}، و${natureSentence(id)}`
      );
    } else {
      detail.push(`ناقص حساب «${accName(id)}».`);
    }
  }
  for (const k of got.keys()) {
    const [id, side] = k.split('|') as [string, Side];
    const opp = `${id}|${side === 'debit' ? 'credit' : 'debit'}`;
    if (!want.has(k) && !want.has(opp)) detail.push(`حساب «${accName(id)}» ما بتأثر بهاي العملية.`);
  }
  if (detail.length) {
    if (specific) messages.push(...detail);
    else
      messages.push(
        `في ${detail.length === 1 ? 'غلطة وحدة' : `${detail.length} غلطات`} بالحسابات أو أطرافها أو مبالغها. اسأل حالك: شو الحساب اللي زاد وشو اللي نقص؟ وشو طبيعة كل واحد؟`
      );
  }
  return { correct: messages.length === 0, messages };
}

// ----------------------------------------------------------------- analysis

export interface AnalysisSide {
  accountId: string;
  change: 'inc' | 'dec';
  side: Side;
}

export interface AnalysisDraft {
  isTransaction: boolean | null;
  sides: { accountId: string; group: Group | ''; change: 'inc' | 'dec' | ''; side: Side | '' }[];
}

export function gradeAnalysis(draft: AnalysisDraft, expected: AnalysisSide[] | null, specific: boolean): Feedback {
  if (draft.isTransaction === null) return { correct: false, messages: ['حدد أول: هل هاي عملية مالية؟'] };
  if (expected === null) {
    return draft.isTransaction
      ? {
          correct: false,
          messages: [
            'هاي مش عملية مالية: توقيع عقد بدون تقديم خدمة وبدون قبض أو دفع ما بغيّر أي أصل أو التزام أو حق ملكية، فما بنسجل إلها قيد.',
          ],
        }
      : { correct: true, messages: [] };
  }
  if (!draft.isTransaction) {
    return {
      correct: false,
      messages: ['هاي عملية مالية: بتأثر على حسابين على الأقل بمبلغ محدد، فلازم نحللها ونسجلها.'],
    };
  }
  const messages: string[] = [];
  if (draft.sides.some((s) => !s.accountId || !s.group || !s.change || !s.side)) {
    return { correct: false, messages: ['عبّي لكل طرف: الحساب، نوعه، التغير، وطبيعته (مدين/دائن).'] };
  }
  const want = new Map(expected.map((e) => [e.accountId, e]));
  const seen = new Set<string>();
  for (const s of draft.sides) {
    const e = want.get(s.accountId);
    if (!e) {
      messages.push(specific ? `حساب «${accName(s.accountId)}» ما بتأثر بهاي العملية.` : 'في حساب ما بتأثر بهاي العملية.');
      continue;
    }
    seen.add(s.accountId);
    const a = acc(s.accountId);
    if (s.group !== a.group) {
      messages.push(`«${a.nameAr}» نوعه ${GROUP_SINGULAR[a.group]}، مش ${GROUP_SINGULAR[s.group as Group]}. (${SRC_NATURE})`);
    }
    if (s.change !== e.change) {
      messages.push(`«${a.nameAr}» ${e.change === 'inc' ? 'زاد' : 'نقص'} بهاي العملية.`);
    }
    if (s.side !== e.side) {
      messages.push(`${natureSentence(a.id)} لهيك ${e.change === 'inc' ? 'زيادته' : 'نقصانه'} بتسجل ${SIDE_LABEL[e.side]}.`);
    }
  }
  for (const e of expected) {
    if (!seen.has(e.accountId)) {
      messages.push(specific ? `ناقص حساب «${accName(e.accountId)}».` : 'في حساب متأثر ما ذكرته.');
    }
  }
  return { correct: messages.length === 0, messages: [...new Set(messages)] };
}

// ----------------------------------------------------------- equation rows

export type EqBlock = 'asset' | 'liability' | 'capital' | 'revenue' | 'expense' | 'drawings';

export interface EqColumn {
  id: string;
  labelAr: string;
  block: EqBlock;
}

/** Expense and drawings columns are headed with a minus, so 540 and 540- both mean a 540 increase. */
export const isMinusColumn = (c: EqColumn) => c.block === 'expense' || c.block === 'drawings';

export function normalizeCell(c: EqColumn, v: number): number {
  return isMinusColumn(c) ? -Math.abs(v) : v;
}

export function rowSides(columns: EqColumn[], values: Record<string, number>) {
  let assets = 0;
  let claims = 0;
  for (const c of columns) {
    const v = values[c.id] ?? 0;
    if (c.block === 'asset') assets += v;
    else claims += v;
  }
  return { assets, claims };
}

export function gradeEquationRow(
  columns: EqColumn[],
  draft: Record<string, number | null>,
  expected: Record<string, number>,
  specific: boolean
): Feedback & { wrongCols: string[] } {
  if (Object.values(draft).some((v) => v === null)) {
    return { correct: false, messages: ['في خانة فيها شي مش رقم. اكتب المبلغ مع الإشارة، مثل 600+ أو 200-.'], wrongCols: [] };
  }
  const values: Record<string, number> = {};
  for (const c of columns) values[c.id] = normalizeCell(c, draft[c.id] ?? 0);
  const want: Record<string, number> = {};
  for (const c of columns) want[c.id] = normalizeCell(c, expected[c.id] ?? 0);

  const wrongCols = columns.filter((c) => values[c.id] !== want[c.id]).map((c) => c.id);
  const messages: string[] = [];
  const { assets, claims } = rowSides(columns, values);
  if (assets !== claims) {
    messages.push(
      `المعادلة مش متوازنة بهالسطر: التغير بالأصول ${assets} والتغير بالالتزامات وحقوق الملكية ${claims}. الأصول = الالتزامات + حقوق الملكية بعد كل عملية.`
    );
  }
  if (wrongCols.length) {
    if (specific) {
      for (const id of wrongCols) {
        const c = columns.find((x) => x.id === id)!;
        const w = want[id];
        const g = values[id];
        if (w === 0) messages.push(`عمود «${c.labelAr}» ما بتأثر بهاي العملية.`);
        else if (g === 0) messages.push(`عمود «${c.labelAr}» بتأثر بهاي العملية.`);
        else if (Math.sign(w) !== Math.sign(g)) messages.push(`عمود «${c.labelAr}»: انتبه للإشارة، هل زاد ولا نقص؟`);
        else messages.push(`عمود «${c.labelAr}»: المبلغ مش صحيح.`);
      }
    } else {
      messages.push(
        `في ${wrongCols.length === 1 ? 'عمود واحد غلط' : `${wrongCols.length} أعمدة غلط`}. ارجع لمفاتيح الكلمات: نقداً = الصندوق، بشيك = البنك، على الحساب = ذمم.`
      );
    }
  }
  return { correct: wrongCols.length === 0, messages: [...new Set(messages)], wrongCols };
}

// ---------------------------------------------------------------- forms

export type FieldExpected = number | Side;

export interface Field {
  id: string;
  labelAr: string;
  expected: FieldExpected;
  /** shown under a wrong field from the second try */
  whyAr?: string;
  /** a total line (bold) */
  total?: boolean;
  /** indent level for statement layouts */
  indent?: 0 | 1;
}

export function gradeFields(fields: Field[], draft: Record<string, string>, parse: (s: string) => number | null) {
  const wrong: string[] = [];
  for (const f of fields) {
    const raw = (draft[f.id] ?? '').trim();
    if (typeof f.expected === 'number') {
      const v = raw === '' || raw === '—' || raw === '-' ? 0 : parse(raw);
      if (v === null || Math.abs(v) !== Math.abs(f.expected)) wrong.push(f.id);
    } else if (raw !== f.expected) {
      wrong.push(f.id);
    }
  }
  return { correct: wrong.length === 0, wrong };
}

export function groupLabel(g: Group) {
  return GROUP_LABEL[g];
}
