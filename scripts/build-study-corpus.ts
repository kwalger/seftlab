/**
 * يبني قاعدة نصوص «الذكاء الدراسي» من محتوى الموقع:
 *   npx tsx scripts/build-study-corpus.ts
 * الناتج: lib/server/study-corpus.json (بيستخدمه السيرفر فقط).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ACCOUNTING_KNOWLEDGE_BANK } from '../lib/ai-tutor/accounting-knowledge-bank';
import { UNIT1_GLOSSARY_TERMS, UNIT1_QUICK_QUIZZES } from '../lib/labs/accounting/unit1-lessons/index';
import { UNIT2_GLOSSARY_TERMS, UNIT2_QUICK_QUIZZES } from '../lib/labs/accounting/unit2-lessons/index';
import { UNIT3_GLOSSARY_TERMS, UNIT3_QUICK_QUIZZES } from '../lib/labs/accounting/unit3-lessons/index';
import type { UnitLessonData, QuickQuizConfig, GlossaryTerm } from '../lib/labs/accounting/unit1-lessons/types';
import { EXAM_BANK_QUESTIONS } from '../data/examBankQuestions';
import { MID_EXAMS } from '../data/midExams';
import { STUDY_NOTES } from '../lib/server/study-notes';

export interface CorpusChunk {
  id: string;
  title: string;
  text: string;
  source: string;
  /** صيغ أسئلة إضافية للبحث (ما بتنعرض) */
  extra?: string;
}

const chunks: CorpusChunk[] = [];
const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
const seen = new Map<string, number>();
const push = (c: CorpusChunk) => {
  if (clean(c.text).length < 25) return;
  const n = (seen.get(c.id) ?? 0) + 1;
  seen.set(c.id, n);
  if (n > 1) c = { ...c, id: `${c.id}~${n}` };
  chunks.push({ ...c, title: clean(c.title), text: clean(c.text), extra: c.extra ? clean(c.extra) : undefined });
};

async function main() {
  // 1) ملخصات مضافة يدوياً
  for (const n of STUDY_NOTES) push({ id: `note-${n.id}`, title: n.title, text: n.text, source: n.source });

  // 2) بنك المعرفة المحاسبي
  for (const k of ACCOUNTING_KNOWLEDGE_BANK) {
    const parts = [k.answer, ...k.steps, k.ruleSummary];
    if (k.journalEntryExample) {
      const j = k.journalEntryExample;
      parts.push(`مثال القيد: من ح/ ${j.debitAccount} إلى ح/ ${j.creditAccount}. ${j.description}`);
    }
    push({ id: `kb-${k.id}`, title: k.title, text: parts.join(' '), source: `بنك المعرفة · ${k.unitLabel}`, extra: [k.topic, ...k.questionTemplates].join(' ') });
  }

  // 3) دروس مختبر المحاسبة
  for (const unit of [1, 2, 3]) {
    const dir = path.join(process.cwd(), `lib/labs/accounting/unit${unit}-lessons`);
    const files = readdirSync(dir).filter((f) => /^lesson-\d+\.ts$/.test(f));
    for (const f of files) {
      const mod = (await import(pathToFileURL(path.join(dir, f)).href)) as Record<string, unknown>;
      const lesson = Object.values(mod).find((v): v is UnitLessonData => !!v && typeof v === 'object' && 'explanationCards' in v);
      if (!lesson) continue;
      const src = `مختبر المحاسبة · الوحدة ${unit} · درس ${lesson.lessonNumber}: ${lesson.title}`;
      for (const c of lesson.explanationCards) {
        push({ id: `lab-${lesson.id}-${c.id}`, title: c.title, text: `${c.body} مثال للتوضيح: ${c.analogy}`, source: src });
      }
      const s = lesson.storyExample;
      push({ id: `lab-${lesson.id}-story`, title: s.storyTitle, text: `${s.scenario} الخلاصة: ${s.takeaway}`, source: src });
      const right = lesson.tryItQuestion.options.find((o) => o.id === lesson.tryItQuestion.correctOptionId);
      if (right) push({ id: `lab-${lesson.id}-try`, title: lesson.tryItQuestion.prompt, text: `${right.label}. ${right.why}`, source: src });
      push({ id: `lab-${lesson.id}-sum`, title: `خلاصة درس: ${lesson.title}`, text: lesson.summary, source: src });
    }
  }

  // 4) المسرد وأسئلة التدريب السريعة
  const glossary: [number, GlossaryTerm[]][] = [[1, UNIT1_GLOSSARY_TERMS], [2, UNIT2_GLOSSARY_TERMS], [3, UNIT3_GLOSSARY_TERMS]];
  for (const [unit, terms] of glossary) {
    terms.forEach((g, i) =>
      push({ id: `gl-${unit}-${i}`, title: `${g.arabicTerm} (${g.englishTerm})`, text: `${g.arabicTerm}: ${g.simpleMeaning}`, source: `مسرد المصطلحات · الوحدة ${unit}` })
    );
  }
  const quizzes: [number, QuickQuizConfig[]][] = [[1, UNIT1_QUICK_QUIZZES], [2, UNIT2_QUICK_QUIZZES], [3, UNIT3_QUICK_QUIZZES]];
  for (const [unit, list] of quizzes) {
    for (const qz of list) {
      for (const q of qz.questions) {
        const right = q.options.find((o) => o.id === q.correctOptionId);
        if (right) push({ id: `qz-${q.id}`, title: q.prompt, text: `الجواب: ${right.label}. ${right.why}`, source: `تدريب سريع · الوحدة ${unit}` });
      }
    }
  }

  // 5) بنك الأسئلة وامتحانات الميد (السؤال + الجواب + الشرح)
  for (const q of EXAM_BANK_QUESTIONS) {
    const right = q.options?.find((o) => o.id === q.correctOptionId);
    const ans = right ? `الجواب: ${right.text ?? right.label}. ` : '';
    push({ id: `bank-${q.id}`, title: q.prompt, text: `${ans}${q.explanation}${q.modelAnswer ? ' ' + q.modelAnswer : ''}`, source: `بنك الأسئلة · ${q.unitTitle}` });
  }
  for (const exam of MID_EXAMS) {
    for (const b of exam.pages.flat()) {
      if (b.t !== 'mcq') continue;
      push({ id: `mid-${b.id}`, title: b.prompt, text: `الجواب: ${b.options[b.correct]}. ${b.explain}`, source: `امتحان الميد · ${exam.term}` });
    }
  }

  // 6) كتب مرخّصة للنقل الحرفي مع ذكر المؤلف (مستخرجة بـ scripts/extract-study-book.py)
  const booksDir = path.join(process.cwd(), 'lib/server/study-books');
  for (const f of readdirSync(booksDir).filter((x) => x.endsWith('.json'))) {
    const b = JSON.parse(readFileSync(path.join(booksDir, f), 'utf8')) as {
      book: string;
      author: string;
      license: string;
      passages: { page: number; heading: string; text: string }[];
    };
    b.passages.forEach((p, i) =>
      push({
        id: `book-${f.replace(/\.json$/, '')}-${i}`,
        title: p.heading || `${b.book} · صفحة ${p.page}`,
        text: p.text,
        source: `كتاب «${b.book}» · ${b.author} · رخصة ${b.license} · ص ${p.page}`,
      })
    );
  }

  const ids = new Set<string>();
  for (const c of chunks) {
    if (ids.has(c.id)) throw new Error(`duplicate chunk id ${c.id}`);
    ids.add(c.id);
  }
  const out = path.join(process.cwd(), 'lib/server/study-corpus.json');
  writeFileSync(out, JSON.stringify({ version: Date.now().toString(36), chunks }, null, 0) + '\n', 'utf8');
  console.log(`study corpus: ${chunks.length} chunks → ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
