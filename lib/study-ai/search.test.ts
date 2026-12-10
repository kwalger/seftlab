import test from 'node:test';
import assert from 'node:assert/strict';
import { askStudyAi } from '../server/study-ai';
import { stem, tokens } from './search';

const ask = (q: string) => askStudyAi(q, () => null);

test('arabic normalisation and dialect synonyms', () => {
  assert.equal(stem('المصاريف'), 'مصروف');
  assert.equal(stem('والمسحوبات'), 'مسحوب');
  assert.deepEqual(tokens('شو يعني الأصول؟'), ['اصل']);
});

test('finds the right passage for common questions', async () => {
  const cases: [string, RegExp][] = [
    ['ليش المسحوبات بتنقص رأس المال؟', /مسحوب|السحب/],
    ['شو طبيعة الالتزامات مدين ولا دائن؟', /الالتزامات/],
    ['ما هو مبدأ التكلفة التاريخية', /التكلفة التاريخية/],
    ['شو يعني القيد المزدوج', /القيد المزدوج/],
    ['ما هي قائمة الدخل', /قائمة الدخل/],
  ];
  for (const [q, re] of cases) {
    const r = await ask(q);
    assert.equal(r.mode, 'keyword');
    assert.ok(r.answers.length > 0, q);
    const top = r.answers[0];
    assert.match(`${top.title} ${top.sentences.join(' ')}`, re, `${q} → ${top.title}`);
    assert.ok(top.highlight >= 0 && top.highlight < top.sentences.length);
  }
});

test('unrelated questions are not confident', async () => {
  const r = await ask('كيف اطبخ مقلوبة دجاج');
  assert.equal(r.confident, false);
});
