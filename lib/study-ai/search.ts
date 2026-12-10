/**
 * محرك «الذكاء الدراسي»: بحث بالكلمات (BM25) مع معالجة للعربي،
 * واستخراج الجملة اللي فيها الجواب (Extractive QA).
 * طبقة البحث بالمعنى (embeddings) بتنضاف فوقه بالسيرفر لما تكون متاحة.
 */

export interface Chunk {
  id: string;
  title: string;
  text: string;
  source: string;
  extra?: string;
}

/* ------------------------------------------------------------------ */
/* معالجة النص العربي                                                  */
/* ------------------------------------------------------------------ */
export function normalize(s: string): string {
  return s
    .normalize('NFKC')
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .toLowerCase()
    .replace(/[^ء-يa-z0-9]+/g, ' ')
    .trim();
}

const STOP = new Set(
  (
    'ما ماذا من في على الى الي عن ان او و ثم هل كيف لماذا ليش شو ايش وش شنو متى لما هذا هذه هاد هاي ذلك تلك التي الذي الذين مع كل بين عند لي لو بدي ' +
    'فرق الفرق مقارنه قارن اشرح اشرحلي وضح وضحلي فسر عرف عرفلي يعني معني مفهوم ممكن لو سمحت قديش كم هو هي هم انا انت احنا نحن كان يكون تكون بعد قبل اي لا نعم ' +
    'the a an of is what why how'
  ).split(' ')
);

/** مرادفات عامية وصيغ شائعة → جذر موحّد */
const SYN: Record<string, string> = {
  مصاريف: 'مصروف', مصروفات: 'مصروف', مصروفاته: 'مصروف', مصارف: 'مصروف',
  ايرادات: 'ايراد', مداخيل: 'ايراد', دخل: 'ايراد',
  التزامات: 'التزام', مطلوبات: 'التزام', ديون: 'التزام', خصوم: 'التزام',
  اصول: 'اصل', موجودات: 'اصل', ممتلكات: 'اصل',
  مسحوبات: 'مسحوب', سحوبات: 'مسحوب', سحب: 'مسحوب',
  قيود: 'قيد', ميزانيه: 'ميزان', ميزانيات: 'ميزان',
  فلوس: 'نقد', نقديه: 'نقد', نقدا: 'نقد', كاش: 'نقد', صندوق: 'نقد',
  شيك: 'بنك', بشيك: 'بنك', كمبياله: 'كمبيال', كمبيالات: 'كمبيال',
  مدينه: 'مدين', دائنه: 'دائن', مدينون: 'مدين', دائنون: 'دائن',
  راسمال: 'راس', راس: 'راس',
  اعتراف: 'سجل', تسجيل: 'سجل', اثبات: 'سجل',
  نقصان: 'نقص', انخفاض: 'نقص', زياده: 'زيد', ارتفاع: 'زيد',
};

/** أفعال عامية وفصحى بصيغة المضارع: بتنقص، بنسجّل، ينقص، تزيد → الجذر */
function verbStem(w: string): string {
  let x = w;
  if (/^ب[تينا]/.test(x) && x.length >= 5) x = x.slice(2);
  else if (/^[تين]/.test(x) && x.length >= 4) x = x.slice(1);
  else return w;
  if (x.length >= 4 && /[هي]$/.test(x)) x = x.slice(0, -1);
  if (x.length >= 4 && /[وا]/.test(x[1])) x = x[0] + x.slice(2);
  return x.length >= 3 ? x : w;
}

const PREFIXES = ['وبال', 'وال', 'بال', 'كال', 'فال', 'لل', 'ال'];

export function stem(word: string): string {
  let w = word;
  if (SYN[w]) return SYN[w];
  for (const p of PREFIXES) {
    if (w.startsWith(p) && w.length - p.length >= 2) {
      w = w.slice(p.length);
      break;
    }
  }
  if (SYN[w]) return SYN[w];
  if (w.length >= 4 && (w.startsWith('و') || w.startsWith('ب')) && !SYN[w]) {
    const rest = w.slice(1);
    if (SYN[rest]) return SYN[rest];
  }
  if (w.length >= 5 && /(ات|ون|ين|ان)$/.test(w)) w = w.slice(0, -2);
  else if (w.length >= 4 && /[هي]$/.test(w)) w = w.slice(0, -1);
  return SYN[w] ?? w;
}

/** نفس stem بس بيجرّب كمان جذر الفعل (للأسئلة اللي فيها أفعال) */
export function stemAll(word: string): string[] {
  const a = stem(word);
  const v = verbStem(word);
  if (v === word) return [a];
  const vs = SYN[v] ?? v;
  return vs !== a && vs.length >= 3 ? [a, vs] : [a];
}

export function tokens(s: string): string[] {
  return normalize(s)
    .split(' ')
    .filter((t) => t.length > 1 && !STOP.has(t))
    .flatMap(stemAll)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

/* ------------------------------------------------------------------ */
/* BM25                                                                */
/* ------------------------------------------------------------------ */
export interface Index {
  chunks: Chunk[];
  docs: Map<string, number>[];
  lens: number[];
  avg: number;
  df: Map<string, number>;
}

export function buildIndex(chunks: Chunk[]): Index {
  const docs: Map<string, number>[] = [];
  const df = new Map<string, number>();
  const lens: number[] = [];
  for (const c of chunks) {
    // العنوان والصيغ الإضافية بوزن أعلى
    const toks = [...tokens(c.title), ...tokens(c.title), ...tokens(c.text), ...tokens(c.extra ?? '')];
    const tf = new Map<string, number>();
    for (const t of toks) tf.set(t, (tf.get(t) ?? 0) + 1);
    for (const t of tf.keys()) df.set(t, (df.get(t) ?? 0) + 1);
    docs.push(tf);
    lens.push(toks.length);
  }
  const avg = lens.reduce((a, b) => a + b, 0) / Math.max(1, lens.length);
  return { chunks, docs, lens, avg, df };
}

const idf = (ix: Index, t: string) => {
  const n = ix.df.get(t) ?? 0;
  return Math.log(1 + (ix.chunks.length - n + 0.5) / (n + 0.5));
};

export function bm25(ix: Index, query: string): { i: number; score: number }[] {
  const q = [...new Set(tokens(query))];
  if (!q.length) return [];
  const k1 = 1.4;
  const b = 0.72;
  const out: { i: number; score: number }[] = [];
  ix.docs.forEach((tf, i) => {
    let s = 0;
    for (const t of q) {
      const f = tf.get(t);
      if (!f) continue;
      s += idf(ix, t) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * ix.lens[i]) / ix.avg)));
    }
    if (s > 0) out.push({ i, score: s });
  });
  return out.sort((a, b2) => b2.score - a.score);
}

/** نسبة كلمات السؤال المهمة الموجودة بالمقطع (وزن idf) */
export function coverage(ix: Index, query: string, i: number): number {
  const q = [...new Set(tokens(query))];
  if (!q.length) return 0;
  let have = 0;
  let all = 0;
  for (const t of q) {
    const w = idf(ix, t);
    all += w;
    if (ix.docs[i].has(t)) have += w;
  }
  return all ? have / all : 0;
}

/* ------------------------------------------------------------------ */
/* استخراج الجملة                                                      */
/* ------------------------------------------------------------------ */
export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!؟?؛])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 8);
}

export function bestSentenceLexical(ix: Index, query: string, text: string): number {
  const q = new Set(tokens(query));
  const ss = sentences(text);
  let best = 0;
  let bestScore = -1;
  ss.forEach((s, i) => {
    const st = new Set(tokens(s));
    let sc = s.length < 25 || /:$/.test(s) ? -1 : 0;
    for (const t of q) if (st.has(t)) sc += idf(ix, t);
    sc += i === 0 ? 0.15 : 0; // الجملة الأولى غالباً التعريف
    if (sc > bestScore) {
      bestScore = sc;
      best = i;
    }
  });
  return best;
}

export interface StudyAnswer {
  id: string;
  title: string;
  source: string;
  sentences: string[];
  highlight: number;
  score: number;
}

export interface StudyResult {
  mode: 'semantic' | 'keyword';
  confident: boolean;
  answers: StudyAnswer[];
}
