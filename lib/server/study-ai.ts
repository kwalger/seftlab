/**
 * «الذكاء الدراسي» على السيرفر: بحث هجين.
 * - بحث بالكلمات (BM25) دايماً.
 * - بحث بالمعنى عن طريق Workers AI (موديل embeddings: bge-m3) لما يكون ربط AI متاح على كلاودفلير.
 * الجواب دايماً جمل من نصوص المنهج نفسها، ما في توليد ولا تأليف.
 */
import corpus from './study-corpus.json';
import {
  bestSentenceLexical,
  bm25,
  buildIndex,
  coverage,
  sentences,
  type Chunk,
  type StudyAnswer,
  type StudyResult,
} from '@/lib/study-ai/search';

const CHUNKS = (corpus as { version: string; chunks: Chunk[] }).chunks;
const VERSION = (corpus as { version: string }).version;
const EMBED_MODEL = '@cf/baai/bge-m3';

let index: ReturnType<typeof buildIndex> | null = null;
const getIndex = () => (index ??= buildIndex(CHUNKS));

/* ------------------------------------------------------------------ */
/* Workers AI                                                          */
/* ------------------------------------------------------------------ */
interface AiBinding {
  run(model: string, input: { text: string[] }): Promise<{ data: number[][] }>;
}

export type AiGetter = () => AiBinding | null;

const unit = (v: number[]) => {
  let n = 0;
  for (const x of v) n += x * x;
  n = Math.sqrt(n) || 1;
  return v.map((x) => x / n);
};
const dot = (a: number[], b: number[]) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};

async function embed(ai: AiBinding, texts: string[]): Promise<number[][]> {
  const out: number[][] = [];
  for (let i = 0; i < texts.length; i += 50) {
    const res = await ai.run(EMBED_MODEL, { text: texts.slice(i, i + 50) });
    out.push(...res.data.map(unit));
  }
  return out;
}

const passageText = (c: Chunk) => `${c.title}. ${c.text}`.slice(0, 1500);

let corpusVecs: Promise<number[][]> | null = null;

/** متجهات كل النصوص: بتنحسب مرة لكل نسخة، وبتتخزّن بكاش كلاودفلير */
function getCorpusVectors(ai: AiBinding): Promise<number[][]> {
  if (corpusVecs) return corpusVecs;
  corpusVecs = (async () => {
    const key = new Request(`https://study-ai.cache/${VERSION}/${EMBED_MODEL}`);
    const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
    try {
      const hit = await cache?.match(key);
      if (hit) return (await hit.json()) as number[][];
    } catch {
      /* no cache */
    }
    const vecs = await embed(ai, CHUNKS.map(passageText));
    const rounded = vecs.map((v) => v.map((x) => Math.round(x * 1e4) / 1e4));
    try {
      await cache?.put(key, new Response(JSON.stringify(rounded), { headers: { 'Cache-Control': 'public, max-age=2592000' } }));
    } catch {
      /* ignore */
    }
    return rounded;
  })().catch((e) => {
    corpusVecs = null;
    throw e;
  });
  return corpusVecs;
}

/* ------------------------------------------------------------------ */
/* البحث                                                               */
/* ------------------------------------------------------------------ */
export async function askStudyAi(question: string, getAi: AiGetter): Promise<StudyResult> {
  const ix = getIndex();
  const lex = bm25(ix, question);
  const lexMax = lex[0]?.score ?? 0;
  const lexNorm = new Map(lex.map((r) => [r.i, lexMax ? r.score / lexMax : 0]));

  const ai = getAi();
  let sem: Map<number, number> | null = null;
  let qVec: number[] | null = null;
  if (ai) {
    try {
      const [vecs, [q]] = await Promise.all([getCorpusVectors(ai), embed(ai, [question])]);
      qVec = q;
      sem = new Map(vecs.map((v, i) => [i, dot(v, q)]));
    } catch (e) {
      console.warn('[study-ai] semantic search unavailable:', e);
      sem = null;
    }
  }

  // دمج النتيجتين
  const scored: { i: number; score: number; sim: number; cov: number }[] = [];
  const pool = new Set<number>([...lex.slice(0, 40).map((r) => r.i)]);
  if (sem) {
    [...sem.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40)
      .forEach(([i]) => pool.add(i));
  }
  for (const i of pool) {
    const l = lexNorm.get(i) ?? 0;
    const s = sem?.get(i) ?? 0;
    const cov = coverage(ix, question, i);
    const score = sem ? 0.65 * s + 0.2 * l + 0.15 * cov : 0.7 * l + 0.3 * cov;
    scored.push({ i, score, sim: s, cov });
  }
  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 3);

  // استخراج الجملة الأدق
  const answers: StudyAnswer[] = [];
  for (const r of top) {
    const c = CHUNKS[r.i];
    const ss = sentences(c.text);
    if (!ss.length) continue;
    let highlight = bestSentenceLexical(ix, question, c.text);
    if (ai && qVec && answers.length === 0 && ss.length > 1) {
      try {
        const sv = await embed(ai, ss.slice(0, 24));
        let best = -1;
        sv.forEach((v, i) => {
          const s = dot(v, qVec!);
          if (s > best) {
            best = s;
            highlight = i;
          }
        });
      } catch {
        /* keep lexical */
      }
    }
    answers.push({ id: c.id, title: c.title, source: c.source, sentences: ss, highlight, score: Math.round(r.score * 1000) / 1000 });
  }

  const best = top[0];
  const confident = best ? (sem ? best.sim >= 0.55 || (best.sim >= 0.45 && best.cov >= 0.5) : best.cov >= 0.5 && lexMax >= 2) : false;

  return { mode: sem ? 'semantic' : 'keyword', confident, answers };
}

export const STUDY_CORPUS_SIZE = CHUNKS.length;
