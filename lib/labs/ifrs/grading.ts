import { getAccount } from './accounts';
import { round2 } from './engine';
import type { AccountType, Exercise, GradeResult, StudentAnswer } from './types';
import { ACCOUNT_TYPE_LABEL } from './accounts';

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** يقبل الأرقام العربية والهندية وفواصل الآلاف والفاصلة العشرية العربية. */
export function parseNumber(input: string): number | null {
  if (!input) return null;
  let s = input.trim();
  if (s === '') return null;
  s = s.replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
  s = s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
  s = s.replace(/٫/g, '.').replace(/[٬,،\s]/g, '').replace(/%/g, '');
  s = s.replace(/^\((.*)\)$/, '-$1'); // (1,000) = سالب
  if (!/^-?\d*\.?\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });

export function gradeAnswer(ex: Exercise, ans: StudentAnswer): GradeResult {
  switch (ex.kind) {
    case 'classify': {
      if (ans.kind !== 'classify') return invalid();
      let right = 0;
      const feedback: string[] = [];
      ex.items.forEach((item, i) => {
        const given = ans.values[i] as AccountType | '' | undefined;
        if (given === item.answer) right += 1;
        else
          feedback.push(
            `«${item.label}» ${given ? `ليس ${ACCOUNT_TYPE_LABEL[given as AccountType]}` : 'لم يُصنَّف'}؛ الصحيح: ${ACCOUNT_TYPE_LABEL[item.answer]}.`
          );
      });
      const score = right / ex.items.length;
      return { score, correct: right === ex.items.length, feedback };
    }

    case 'journal': {
      if (ans.kind !== 'journal') return invalid();
      const given = new Map<string, number>();
      let totalD = 0;
      let totalC = 0;
      for (const l of ans.lines) {
        if (!l.account) continue;
        const d = parseNumber(l.debit) ?? 0;
        const c = parseNumber(l.credit) ?? 0;
        if (d === 0 && c === 0) continue;
        totalD += d;
        totalC += c;
        given.set(l.account, round2((given.get(l.account) ?? 0) + d - c));
      }
      totalD = round2(totalD);
      totalC = round2(totalC);

      const expected = new Map<string, number>();
      for (const l of ex.expected) {
        expected.set(l.account, round2((expected.get(l.account) ?? 0) + l.debit - l.credit));
      }

      const feedback: string[] = [];
      if (given.size === 0) {
        return { score: 0, correct: false, feedback: ['لم تُدخل أي سطر في القيد.'] };
      }
      if (totalD !== totalC) {
        feedback.push(`القيد غير متوازن: المدين ${fmt(totalD)} والدائن ${fmt(totalC)}.`);
      }

      let matched = 0;
      for (const [code, net] of expected) {
        const g = given.get(code);
        const name = getAccount(code).ar;
        if (g === undefined) feedback.push(`ينقص حساب «${name}».`);
        else if (Math.abs(g - net) < 0.01) matched += 1;
        else if (Math.abs(g + net) < 0.01) feedback.push(`حساب «${name}» في الطرف المعاكس (مدين/دائن).`);
        else feedback.push(`مبلغ حساب «${name}» غير صحيح.`);
      }
      for (const code of given.keys()) {
        if (!expected.has(code)) feedback.push(`الحساب «${getAccount(code).ar}» غير مطلوب في هذا القيد.`);
      }

      const denom = Math.max(expected.size, given.size);
      const score = matched / denom;
      return { score, correct: score === 1 && totalD === totalC, feedback };
    }

    case 'numeric': {
      if (ans.kind !== 'numeric') return invalid();
      let right = 0;
      const feedback: string[] = [];
      for (const f of ex.fields) {
        const v = parseNumber(ans.values[f.key] ?? '');
        if (v !== null && Math.abs(v - f.answer) <= f.tolerance) right += 1;
        else
          feedback.push(
            v === null
              ? `«${f.label}»: لم تُدخل رقماً صحيحاً. الإجابة: ${fmt(f.answer)}${f.unit ? ` ${f.unit}` : ''}.`
              : `«${f.label}»: إجابتك ${fmt(v)} والصحيح ${fmt(f.answer)}${f.unit ? ` ${f.unit}` : ''}.`
          );
      }
      const score = right / ex.fields.length;
      return { score, correct: right === ex.fields.length, feedback };
    }

    case 'mcq': {
      if (ans.kind !== 'mcq') return invalid();
      const ok = ans.index === ex.answerIndex;
      return {
        score: ok ? 1 : 0,
        correct: ok,
        feedback: ok ? [] : [`الإجابة الصحيحة: ${ex.options[ex.answerIndex]}`],
      };
    }
  }
}

function invalid(): GradeResult {
  return { score: 0, correct: false, feedback: ['نوع الإجابة لا يطابق نوع التمرين.'] };
}
