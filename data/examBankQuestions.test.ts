import test from 'node:test';
import assert from 'node:assert/strict';
import { EXAM_BANK_QUESTIONS, EXAM_UNITS_CONFIG } from './examBankQuestions';

// مفتاح الإجابة من ورقة الحل (أ. مهند رباح)
const KEY = ['أ', 'ج', 'د', 'ج', 'د', 'ب', 'ب', 'ج', 'أ', 'أ', 'د', 'أ', 'ج', 'ب', 'أ'];

test('question 1 answers match the instructor key', () => {
  const mcqs = EXAM_BANK_QUESTIONS.filter((q) => q.type === 'mcq');
  assert.equal(mcqs.length, 15);
  mcqs.forEach((q, i) => {
    const opt = q.options?.find((o) => o.id === q.correctOptionId);
    assert.ok(opt, `Q${q.number} has no correct option`);
    assert.ok(opt.label.startsWith(`${KEY[i]})`), `Q${q.number}: expected ${KEY[i]}, got ${opt.label}`);
  });
});

test('every unit has questions and ids are unique', () => {
  for (const u of EXAM_UNITS_CONFIG) {
    assert.ok(EXAM_BANK_QUESTIONS.some((q) => q.unit === u.unitNumber), `unit ${u.unitNumber} empty`);
  }
  assert.equal(new Set(EXAM_BANK_QUESTIONS.map((q) => q.id)).size, EXAM_BANK_QUESTIONS.length);
});

test('Al-Reef figures balance', () => {
  const cash = 25_000 + 3_000 + 2_500 - (1_200 + 3_000 + 900);
  const receivables = 3_000 + 2_500 - 2_500;
  const assets = cash + 15_000 + receivables + 3_000;
  const profit = 8_500 - (1_200 + 900);
  assert.equal(cash, 25_400);
  assert.equal(assets, 46_400);
  assert.equal(40_000 + profit, assets);
  const debit = 30_500 + 15_000 + 5_500 + 1_200 + 900 + 3_000;
  const credit = 5_100 + 40_000 + 2_500 + 8_500;
  assert.equal(debit, 56_100);
  assert.equal(credit, debit);
});
