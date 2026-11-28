import { createRng, type Rng } from './rng';
import { CHART_OF_ACCOUNTS, getAccount } from './accounts';
import * as eng from './engine';
import { MCQ_BANK } from './mcq-bank';
import type {
  AccountType,
  ClassifyExercise,
  Exercise,
  JournalExercise,
  JournalLine,
  McqExercise,
  ModuleId,
  NumericExercise,
} from './types';
import { MODULE_IDS } from './types';

const fmt = (n: number): string => n.toLocaleString('en-US');
const dr = (account: string, amount: number): JournalLine => ({ account, debit: amount, credit: 0 });
const cr = (account: string, amount: number): JournalLine => ({ account, debit: 0, credit: amount });

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

type Diff = 1 | 2 | 3;

/* =====================================================================
 * 1) الإطار المفاهيمي: تصنيف البنود
 * ===================================================================== */
const CLASSIFY_POOL: { label: string; answer: AccountType }[] = [
  { label: 'نقد في البنك', answer: 'asset' },
  { label: 'بضاعة جاهزة للبيع', answer: 'asset' },
  { label: 'آلات ومعدات المصنع', answer: 'asset' },
  { label: 'ذمم العملاء', answer: 'asset' },
  { label: 'تأمين مدفوع مقدماً لسنة قادمة', answer: 'asset' },
  { label: 'أصل حق استخدام لمبنى مستأجر', answer: 'asset' },
  { label: 'قرض بنكي', answer: 'liability' },
  { label: 'ذمم الموردين', answer: 'liability' },
  { label: 'رواتب مستحقة لم تُدفع', answer: 'liability' },
  { label: 'مبلغ مقبوض من عميل قبل تقديم الخدمة', answer: 'liability' },
  { label: 'التزام إيجار', answer: 'liability' },
  { label: 'ضريبة دخل مستحقة', answer: 'liability' },
  { label: 'رأس المال المدفوع', answer: 'equity' },
  { label: 'الأرباح المبقاة', answer: 'equity' },
  { label: 'احتياطي قانوني', answer: 'equity' },
  { label: 'مسحوبات المالك', answer: 'equity' },
  { label: 'إيرادات مبيعات', answer: 'revenue' },
  { label: 'إيرادات خدمات استشارية', answer: 'revenue' },
  { label: 'إيرادات فوائد بنكية', answer: 'revenue' },
  { label: 'ربح بيع سيارة قديمة', answer: 'revenue' },
  { label: 'رواتب الموظفين', answer: 'expense' },
  { label: 'إيجار المكتب', answer: 'expense' },
  { label: 'إهلاك المعدات', answer: 'expense' },
  { label: 'فوائد القرض', answer: 'expense' },
  { label: 'تكلفة البضاعة المباعة', answer: 'expense' },
  { label: 'خسائر ائتمانية متوقعة', answer: 'expense' },
];

function genClassify(r: Rng, seed: number, d: Diff): ClassifyExercise {
  const items = r.shuffle(CLASSIFY_POOL).slice(0, 6);
  return {
    id: `framework-${seed}`,
    moduleId: 'framework',
    kind: 'classify',
    difficulty: d,
    prompt: 'صنّف كل بند حسب عناصر القوائم المالية في الإطار المفاهيمي: أصل، التزام، حقوق ملكية، دخل/إيراد، أو مصروف.',
    standardRef: 'Conceptual Framework 2018 — الفصل 4',
    explanation:
      'الأصول والالتزامات وحقوق الملكية عناصر المركز المالي، والدخل والمصروفات عناصر الأداء. مسحوبات المالك واحتياطيات الأرباح من حقوق الملكية، وربح بيع الأصل «دخل» وفق الإطار.',
    items,
  };
}

/* =====================================================================
 * 2) القيود المزدوجة
 * ===================================================================== */
interface JournalTpl {
  prompt: string;
  expected: JournalLine[];
  explanation: string;
  standardRef?: string;
}

const SIMPLE_JOURNAL: ((r: Rng) => JournalTpl)[] = [
  (r) => {
    const a = r.step(10000, 90000, 5000);
    return {
      prompt: `استثمر المالك مبلغ ${fmt(a)} نقداً في المنشأة عند التأسيس.`,
      expected: [dr('1010', a), cr('3010', a)],
      explanation: 'النقد (أصل) يزداد بالمدين، ورأس المال (حقوق ملكية) يزداد بالدائن.',
      standardRef: 'Conceptual Framework — حقوق الملكية',
    };
  },
  (r) => {
    const a = r.step(8000, 60000, 1000);
    return {
      prompt: `اشترت المنشأة معدات بمبلغ ${fmt(a)} ودفعت ثمنها نقداً.`,
      expected: [dr('1500', a), cr('1010', a)],
      explanation: 'تُسجَّل المعدات بتكلفتها كأصل ثابت (مدين) ويُخفَّض النقد (دائن).',
      standardRef: 'IAS 16 — الفقرة 15',
    };
  },
  (r) => {
    const a = r.step(5000, 40000, 500);
    return {
      prompt: `اشترت المنشأة بضاعة بمبلغ ${fmt(a)} بالآجل من أحد الموردين (نظام الجرد المستمر).`,
      expected: [dr('1200', a), cr('2010', a)],
      explanation: 'المخزون أصل يزداد بالمدين، والذمم الدائنة التزام يزداد بالدائن.',
      standardRef: 'IAS 2',
    };
  },
  (r) => {
    const a = r.step(3000, 30000, 500);
    return {
      prompt: `قدّمت المنشأة خدمات لعميل بمبلغ ${fmt(a)} على الحساب (لم يُسدَّد بعد) وأتمّت أداء الخدمة.`,
      expected: [dr('1100', a), cr('4010', a)],
      explanation: 'عند أداء الخدمة يُعترف بالإيراد (دائن) ويُسجَّل حق التحصيل ذمةً مدينة.',
      standardRef: 'IFRS 15 — الفقرة 31',
    };
  },
  (r) => {
    const a = r.step(2000, 25000, 500);
    return {
      prompt: `حصّلت المنشأة نقداً مبلغ ${fmt(a)} من أحد العملاء سداداً لذمة قائمة.`,
      expected: [dr('1010', a), cr('1100', a)],
      explanation: 'تحوّل أصل من ذمم إلى نقد دون أثر على الإيراد، فالإيراد سُجِّل عند البيع.',
      standardRef: 'IAS 1 — أساس الاستحقاق',
    };
  },
  (r) => {
    const a = r.step(2000, 25000, 500);
    return {
      prompt: `سدّدت المنشأة نقداً مبلغ ${fmt(a)} لأحد الموردين عن بضاعة اشترتها سابقاً بالآجل.`,
      expected: [dr('2010', a), cr('1010', a)],
      explanation: 'سداد الالتزام يخفض الذمم الدائنة (مدين) ويخفض النقد (دائن).',
    };
  },
  (r) => {
    const a = r.step(500, 6000, 100);
    return {
      prompt: `دفعت المنشأة إيجار الشهر الحالي نقداً بمبلغ ${fmt(a)}.`,
      expected: [dr('5110', a), cr('1010', a)],
      explanation: 'إيجار فترة قصيرة يُعدّ مصروفاً للفترة (مدين) مقابل خروج نقد (دائن).',
    };
  },
  (r) => {
    const a = r.step(3000, 20000, 500);
    return {
      prompt: `دفعت المنشأة رواتب الموظفين عن الشهر بمبلغ ${fmt(a)} نقداً.`,
      expected: [dr('5100', a), cr('1010', a)],
      explanation: 'الرواتب مصروف تشغيلي يُخفض الربح ويُخفض النقد.',
    };
  },
  (r) => {
    const a = r.step(20000, 100000, 5000);
    return {
      prompt: `حصلت المنشأة على قرض من البنك بمبلغ ${fmt(a)} أودع في حسابها.`,
      expected: [dr('1010', a), cr('2300', a)],
      explanation: 'يزداد النقد (مدين) ويُسجَّل التزام القرض (دائن) دون أي أثر على الإيراد.',
      standardRef: 'IFRS 9',
    };
  },
  (r) => {
    const a = r.step(1000, 8000, 500);
    return {
      prompt: `سحب المالك مبلغ ${fmt(a)} نقداً من المنشأة لاستخدامه الشخصي.`,
      expected: [dr('3200', a), cr('1010', a)],
      explanation: 'المسحوبات تخفض حقوق الملكية (مدين) وليست مصروفاً تشغيلياً.',
    };
  },
];

const COMPOUND_JOURNAL: ((r: Rng) => JournalTpl)[] = [
  (r) => {
    const a = r.step(5000, 40000, 1000);
    return {
      prompt: `استلمت المنشأة دفعة مقدمة قدرها ${fmt(a)} من عميل نقداً مقابل خدمة ستُقدَّم في الشهر القادم.`,
      expected: [dr('1010', a), cr('2200', a)],
      explanation: 'لم يُؤدَّ التزام الأداء بعد، فيُسجَّل التزام عقد وليس إيراداً.',
      standardRef: 'IFRS 15 — الفقرة 106',
    };
  },
  (r) => {
    const price = r.step(10000, 60000, 1000);
    const cost = Math.round((price * r.pick([0.5, 0.6, 0.7])) / 100) * 100;
    return {
      prompt: `باعت المنشأة بضاعة على الحساب بسعر ${fmt(price)} وكانت تكلفتها ${fmt(cost)} (نظام الجرد المستمر). سجّل قيد البيع وقيد التكلفة معاً.`,
      expected: [dr('1100', price), cr('4020', price), dr('5010', cost), cr('1200', cost)],
      explanation: 'قيد الإيراد: ذمم مدينة / مبيعات. وقيد التكلفة: تكلفة المبيعات / مخزون.',
      standardRef: 'IFRS 15 + IAS 2',
    };
  },
  (r) => {
    const a = r.step(2400, 14400, 1200);
    return {
      prompt: `دفعت المنشأة نقداً ${fmt(a)} قسط تأمين لمدة 12 شهراً قادمة.`,
      expected: [dr('1300', a), cr('1010', a)],
      explanation: 'المنفعة مستقبلية فتُسجَّل أصلاً (مصروف مدفوع مقدماً) ثم يُستنفد بالتسوية.',
      standardRef: 'Conceptual Framework — تعريف الأصل',
    };
  },
  (r) => {
    const a = r.step(30000, 90000, 10000);
    const down = a / 2;
    return {
      prompt: `اشترت المنشأة معدات بمبلغ ${fmt(a)}؛ دفعت نصفه نقداً وبقي النصف الآخر على الحساب للمورد.`,
      expected: [dr('1500', a), cr('1010', down), cr('2010', down)],
      explanation: 'قيد مركب: الأصل بكامل التكلفة، ويُقابله النقد المدفوع والذمة الدائنة للباقي.',
      standardRef: 'IAS 16',
    };
  },
];

function accountChoicesFor(r: Rng, expected: JournalLine[]): string[] {
  const needed = [...new Set(expected.map((l) => l.account))];
  const pool = CHART_OF_ACCOUNTS.map((a) => a.code).filter((c) => !needed.includes(c));
  return r.shuffle([...needed, ...r.shuffle(pool).slice(0, 5)]);
}

function toJournalExercise(
  r: Rng,
  id: string,
  moduleId: ModuleId,
  tpl: JournalTpl,
  d: Diff,
  prompt?: string
): JournalExercise {
  return {
    id,
    moduleId,
    kind: 'journal',
    difficulty: d,
    prompt: prompt ?? tpl.prompt,
    explanation: tpl.explanation,
    standardRef: tpl.standardRef,
    accountChoices: accountChoicesFor(r, tpl.expected),
    expected: tpl.expected,
  };
}

function genJournal(r: Rng, seed: number, d: Diff): JournalExercise {
  const pool = d === 1 ? SIMPLE_JOURNAL : [...SIMPLE_JOURNAL, ...COMPOUND_JOURNAL];
  const tpl = r.pick(pool)(r);
  return toJournalExercise(r, `journal-${seed}`, 'journal', tpl, d, `${tpl.prompt}\nسجّل قيد اليومية.`);
}

/* =====================================================================
 * 3) دفتر الأستاذ وميزان المراجعة
 * ===================================================================== */
function genLedger(r: Rng, seed: number, d: Diff): NumericExercise {
  const count = d === 1 ? 4 : 5;
  const indexes = r.shuffle(SIMPLE_JOURNAL.map((_, i) => i)).slice(0, count);
  const tpls = indexes.map((i) => SIMPLE_JOURNAL[i](r));
  const ledger = eng.buildLedger(tpls.map((t) => t.expected));
  const tb = eng.trialBalance(ledger);

  const codes = Object.keys(ledger);
  const extra = r.shuffle(codes.filter((c) => c !== '1010')).slice(0, 2);
  const asked = ledger['1010'] ? ['1010', ...extra] : extra.slice(0, 2);

  const fields = asked.map((code) => ({
    key: `bal-${code}`,
    label: `رصيد حساب ${getAccount(code).ar} (مدين موجب، دائن سالب)`,
    answer: ledger[code].balance,
    tolerance: 0.5,
  }));
  fields.push({
    key: 'tb',
    label: 'مجموع الأرصدة المدينة في ميزان المراجعة',
    answer: tb.totalDebit,
    tolerance: 0.5,
  });

  const lines = tpls.map((t, i) => [i + 1, t.prompt]);
  return {
    id: `ledger-${seed}`,
    moduleId: 'ledger',
    kind: 'numeric',
    difficulty: d,
    prompt:
      'سجّل كل عملية في اليومية ثم رحّلها إلى دفتر الأستاذ، واحسب الأرصدة المطلوبة (الرصيد = مجموع المدين − مجموع الدائن).',
    standardRef: 'الدورة المحاسبية',
    explanation: tpls
      .map((t, i) => `${i + 1}) ${t.expected.map((l) => `${l.debit ? 'من' : 'إلى'} ${getAccount(l.account).ar} ${fmt(l.debit || l.credit)}`).join(' / ')}`)
      .join('\n'),
    table: { headers: ['#', 'العملية'], rows: lines },
    fields,
  };
}

/* =====================================================================
 * 4) التسويات
 * ===================================================================== */
const ADJUST_TEMPLATES: ((r: Rng) => JournalTpl)[] = [
  (r) => {
    const premium = r.step(1200, 9600, 1200);
    const months = r.pick([3, 4, 6, 9]);
    const used = (premium / 12) * months;
    return {
      prompt: `دُفع قسط تأمين سنوي ${fmt(premium)} (12 شهراً) وسُجِّل كمصروف مدفوع مقدماً. انقضى منه ${months} أشهر حتى نهاية الفترة. سجّل قيد التسوية.`,
      expected: [dr('5120', used), cr('1300', used)],
      explanation: `الجزء المستنفد = ${fmt(premium)} ÷ 12 × ${months} = ${fmt(used)}.`,
      standardRef: 'IAS 1 — الفقرة 27',
    };
  },
  (r) => {
    const salary = r.step(3000, 18000, 300);
    const days = r.pick([5, 10, 15, 20]);
    const accrued = (salary / 30) * days;
    return {
      prompt: `الراتب الشهري الإجمالي ${fmt(salary)} (30 يوماً). في نهاية الفترة بقيت ${days} أيام عمل لم تُسدَّد رواتبها. سجّل قيد الاستحقاق.`,
      expected: [dr('5100', accrued), cr('2110', accrued)],
      explanation: `الراتب المستحق = ${fmt(salary)} ÷ 30 × ${days} = ${fmt(accrued)}.`,
      standardRef: 'IAS 1 — الفقرة 27',
    };
  },
  (r) => {
    const advance = r.step(2400, 14400, 1200);
    const months = r.pick([3, 4, 6, 8]);
    const earned = (advance / 12) * months;
    return {
      prompt: `استلمت المنشأة مقدماً ${fmt(advance)} عن خدمات لمدة 12 شهراً وسجّلتها التزام عقد. قُدِّمت الخدمات فعلاً لمدة ${months} أشهر. سجّل قيد التسوية.`,
      expected: [dr('2200', earned), cr('4010', earned)],
      explanation: `الإيراد المكتسب = ${fmt(advance)} ÷ 12 × ${months} = ${fmt(earned)}؛ يُحوَّل من التزام العقد إلى الإيراد.`,
      standardRef: 'IFRS 15 — الفقرة 31',
    };
  },
  (r) => {
    const k = r.int(1, 5);
    const principal = 1200 * k;
    const rate = r.pick([5, 6, 8, 10]);
    const months = r.pick([2, 3, 4, 6]);
    const interest = k * rate * months;
    return {
      prompt: `أقرضت المنشأة مبلغ ${fmt(principal)} بفائدة ${rate}% سنوياً. استحقت فائدة ${months} أشهر ولم تُقبض بعد. سجّل قيد تسوية الإيراد المستحق.`,
      expected: [dr('1320', interest), cr('4100', interest)],
      explanation: `الفائدة = ${fmt(principal)} × ${rate}% × ${months}/12 = ${fmt(interest)}.`,
      standardRef: 'IFRS 9 — الفقرة 5.4.1 (طريقة الفائدة الفعلية)',
    };
  },
  (r) => {
    const k = r.int(1, 5);
    const annual = 1200 * k;
    const life = r.pick([4, 5, 8, 10]);
    const residual = r.step(1000, 6000, 1000);
    const cost = annual * life + residual;
    const months = r.pick([3, 6, 9, 12]);
    const dep = (annual / 12) * months;
    return {
      prompt: `اشترت المنشأة معدات بتكلفة ${fmt(cost)}، عمرها الإنتاجي ${life} سنوات وقيمتها التخريدية ${fmt(residual)}، وتستخدم القسط الثابت. استُخدمت المعدات ${months} أشهر في الفترة. سجّل قيد الإهلاك.`,
      expected: [dr('5140', dep), cr('1590', dep)],
      explanation: `الإهلاك السنوي = (${fmt(cost)} − ${fmt(residual)}) ÷ ${life} = ${fmt(annual)}، وللمدة = ${fmt(annual)} ÷ 12 × ${months} = ${fmt(dep)}.`,
      standardRef: 'IAS 16 — الفقرات 50–62',
    };
  },
  (r) => {
    const bought = r.step(1000, 4000, 200);
    const left = Math.round((bought * r.pick([0.2, 0.3, 0.4])) / 100) * 100;
    const used = bought - left;
    return {
      prompt: `اشترت المنشأة مستلزمات بمبلغ ${fmt(bought)} وسُجِّلت أصلاً. في نهاية الفترة أظهر الجرد مستلزمات متبقية قيمتها ${fmt(left)}. سجّل قيد التسوية.`,
      expected: [dr('5130', used), cr('1310', used)],
      explanation: `المستهلك = ${fmt(bought)} − ${fmt(left)} = ${fmt(used)}.`,
    };
  },
];

function genAdjusting(r: Rng, seed: number, d: Diff): JournalExercise {
  const tpl = r.pick(ADJUST_TEMPLATES)(r);
  return toJournalExercise(r, `adjusting-${seed}`, 'adjusting', tpl, d);
}

/* =====================================================================
 * 5) الإيراد IFRS 15
 * ===================================================================== */
function genRevenue(r: Rng, seed: number, d: Diff): NumericExercise {
  const a = r.step(8000, 40000, 1000);
  const b = r.step(2000, 12000, 1000);
  const discount = r.pick([5, 10, 15]);
  const price = Math.round((a + b) * (1 - discount / 100));
  const [allocA, allocB] = eng.allocateTransactionPrice(price, [a, b]);

  const contract = r.step(200000, 900000, 50000);
  const totalCost = r.step(100000, 600000, 20000);
  const p = r.pick([0.2, 0.25, 0.4, 0.5, 0.6]);
  const incurred = Math.round(totalCost * p);
  const pct = (incurred / totalCost) * 100;
  const revenue = eng.round2((contract * incurred) / totalCost);

  return {
    id: `revenue-${seed}`,
    moduleId: 'revenue',
    kind: 'numeric',
    difficulty: d,
    prompt:
      'الجزء (أ): بيعت حزمة تضم سلعة وخدمة صيانة بسعر إجمالي مخفّض. خصّص سعر المعاملة على التزامي الأداء.\nالجزء (ب): عقد إنشاء يُنجَز على مدى الزمن ويُقاس التقدم بطريقة التكلفة إلى التكلفة.',
    standardRef: 'IFRS 15 — الفقرات 73–80 و41–45',
    explanation: `(أ) السلعة = ${fmt(price)} × ${fmt(a)} ÷ ${fmt(a + b)} = ${fmt(allocA)}، والخدمة = ${fmt(allocB)}.\n(ب) نسبة الإنجاز = ${fmt(incurred)} ÷ ${fmt(totalCost)} = ${eng.round2(pct)}%، والإيراد = ${fmt(contract)} × النسبة = ${fmt(revenue)}.`,
    table: {
      headers: ['البند', 'القيمة'],
      rows: [
        ['سعر البيع المستقل للسلعة', a],
        ['سعر البيع المستقل للخدمة', b],
        ['السعر الإجمالي للحزمة', price],
        ['سعر العقد (الجزء ب)', contract],
        ['إجمالي التكلفة المقدرة للعقد', totalCost],
        ['التكلفة المتكبدة حتى تاريخه', incurred],
      ],
    },
    fields: [
      { key: 'allocA', label: 'المخصص للسلعة', answer: allocA, tolerance: 1 },
      { key: 'allocB', label: 'المخصص للخدمة', answer: allocB, tolerance: 1 },
      { key: 'pct', label: 'نسبة الإنجاز', answer: eng.round2(pct), tolerance: 0.1, unit: '%' },
      { key: 'rev', label: 'الإيراد المعترف به للفترة', answer: revenue, tolerance: 1 },
    ],
  };
}

/* =====================================================================
 * 6) المخزون IAS 2
 * ===================================================================== */
function genInventory(r: Rng, seed: number, d: Diff): NumericExercise {
  const c0 = r.int(10, 20);
  const c1 = c0 + r.int(1, 3);
  const c2 = c1 + r.int(1, 3);
  const layers = [
    { units: r.step(100, 300, 50), unitCost: c0 },
    { units: r.step(100, 300, 50), unitCost: c1 },
    { units: r.step(100, 300, 50), unitCost: c2 },
  ];
  const total = layers.reduce((s, l) => s + l.units, 0);
  const sold = r.step(Math.floor(total * 0.55), Math.floor(total * 0.8), 10);
  const f = eng.fifo(layers, sold);
  const wa = eng.weightedAverage(layers, sold);
  const nrv = Math.round((f.endingValue * r.pick([0.8, 0.9, 1.1])) / 10) * 10;
  const down = eng.nrvWriteDown(f.endingValue, nrv);

  return {
    id: `inventory-${seed}`,
    moduleId: 'inventory',
    kind: 'numeric',
    difficulty: d,
    prompt: `بلغت الوحدات المباعة ${fmt(sold)} وحدة خلال الفترة. صافي القيمة القابلة للتحقق لمخزون آخر المدة (بحسب FIFO) = ${fmt(nrv)}. اعتمد نظام الجرد الدوري.`,
    standardRef: 'IAS 2 — الفقرات 9 و25 و28',
    explanation: `FIFO: تكلفة المبيعات = ${fmt(f.cogs)} ومخزون آخر المدة = ${fmt(f.endingValue)}.\nالمتوسط المرجح: تكلفة الوحدة = ${wa.unitCost} وتكلفة المبيعات = ${fmt(wa.cogs)}.\nالتخفيض إلى NRV = max(0، ${fmt(f.endingValue)} − ${fmt(nrv)}) = ${fmt(down)}.`,
    table: {
      headers: ['الدفعة', 'الوحدات', 'تكلفة الوحدة'],
      rows: [
        ['رصيد أول المدة', layers[0].units, layers[0].unitCost],
        ['مشتريات 1', layers[1].units, layers[1].unitCost],
        ['مشتريات 2', layers[2].units, layers[2].unitCost],
      ],
    },
    fields: [
      { key: 'fifoCogs', label: 'تكلفة المبيعات (FIFO)', answer: f.cogs, tolerance: 1 },
      { key: 'fifoEnd', label: 'مخزون آخر المدة (FIFO)', answer: f.endingValue, tolerance: 1 },
      { key: 'waUnit', label: 'تكلفة الوحدة بالمتوسط المرجح', answer: wa.unitCost, tolerance: 0.02 },
      { key: 'waCogs', label: 'تكلفة المبيعات (متوسط مرجح)', answer: wa.cogs, tolerance: 1 },
      { key: 'nrv', label: 'مبلغ تخفيض المخزون إلى NRV (0 إن لم يلزم)', answer: down, tolerance: 1 },
    ],
  };
}

/* =====================================================================
 * 7) الأصول الثابتة IAS 16
 * ===================================================================== */
function genPpe(r: Rng, seed: number, d: Diff): NumericExercise {
  const n = r.pick([4, 5, 8, 10]);
  const cost = r.step(40000, 120000, 10000);
  const residual = r.step(1000, Math.floor((cost * 0.1) / 1000) * 1000, 1000);
  const sl = eng.straightLine(cost, residual, n);
  const ddb = eng.decliningBalanceSchedule(cost, residual, n, 2 / n);
  const carrying2 = eng.round2(cost - 2 * sl);
  const proceeds = Math.round((carrying2 * r.pick([0.8, 0.9, 1.1, 1.2])) / 100) * 100;
  const gain = eng.disposalGainLoss(proceeds, carrying2);

  return {
    id: `ppe-${seed}`,
    moduleId: 'ppe',
    kind: 'numeric',
    difficulty: d,
    prompt: `اشترت المنشأة آلة بتكلفة ${fmt(cost)}، عمرها الإنتاجي ${n} سنوات، وقيمتها التخريدية ${fmt(residual)}. باعتها بعد سنتين كاملتين بمبلغ ${fmt(proceeds)} نقداً. معدل القسط المتناقص = ${eng.round2((2 / n) * 100)}% (ضعف معدل القسط الثابت) ويُطبَّق على القيمة الدفترية.`,
    standardRef: 'IAS 16 — الفقرات 50–62 و68–71',
    explanation: `القسط الثابت السنوي = (${fmt(cost)} − ${fmt(residual)}) ÷ ${n} = ${fmt(eng.round2(sl))}.\nالقسط المتناقص للسنة الثانية = ${fmt(ddb[1].depreciation)}.\nالقيمة الدفترية بعد سنتين (قسط ثابت) = ${fmt(carrying2)}.\nالربح/الخسارة = ${fmt(proceeds)} − ${fmt(carrying2)} = ${fmt(gain)}.`,
    fields: [
      { key: 'sl', label: 'إهلاك السنة بالقسط الثابت', answer: eng.round2(sl), tolerance: 1 },
      { key: 'ddb2', label: 'إهلاك السنة الثانية بالقسط المتناقص', answer: ddb[1].depreciation, tolerance: 1 },
      { key: 'carry', label: 'القيمة الدفترية بعد سنتين (قسط ثابت)', answer: carrying2, tolerance: 1 },
      { key: 'gl', label: 'ربح (+) أو خسارة (−) البيع', answer: gain, tolerance: 1 },
    ],
  };
}

/* =====================================================================
 * 8) الذمم والخسائر الائتمانية IFRS 9
 * ===================================================================== */
function genReceivables(r: Rng, seed: number, d: Diff): NumericExercise {
  const buckets: eng.AgeBucket[] = [
    { label: 'غير مستحقة / 0–30 يوماً', balance: r.step(40000, 120000, 5000), ratePct: r.pick([0.5, 1, 1.5, 2]) },
    { label: '31–60 يوماً', balance: r.step(10000, 50000, 5000), ratePct: r.pick([3, 4, 5]) },
    { label: '61–90 يوماً', balance: r.step(5000, 25000, 5000), ratePct: r.pick([8, 10, 12]) },
    { label: 'أكثر من 90 يوماً', balance: r.step(2000, 15000, 1000), ratePct: r.pick([25, 30, 40, 50]) },
  ];
  const required = eng.eclAllowance(buckets);
  const existing = Math.round((required * r.pick([0.3, 0.5, 0.7])) / 10) * 10;
  const expense = eng.round2(required - existing);

  return {
    id: `receivables-${seed}`,
    moduleId: 'receivables',
    kind: 'numeric',
    difficulty: d,
    prompt: `تستخدم المنشأة مصفوفة مخصصات مبنية على أعمار الذمم (النهج المبسّط). رصيد مخصص الخسائر الائتمانية قبل التسوية = ${fmt(existing)} (دائن).`,
    standardRef: 'IFRS 9 — الفقرتان 5.5.15 و B5.5.35',
    explanation: `المخصص المطلوب = مجموع (الرصيد × النسبة) = ${fmt(required)}.\nمصروف الخسائر الائتمانية = ${fmt(required)} − ${fmt(existing)} = ${fmt(expense)} (من حـ/ خسائر ائتمانية متوقعة إلى حـ/ مخصص خسائر ائتمانية).`,
    table: {
      headers: ['شريحة العمر', 'الرصيد', 'نسبة الخسارة %'],
      rows: buckets.map((b) => [b.label, b.balance, b.ratePct]),
    },
    fields: [
      { key: 'allowance', label: 'المخصص المطلوب في نهاية الفترة', answer: required, tolerance: 1 },
      { key: 'expense', label: 'مصروف الخسائر الائتمانية الواجب تسجيله', answer: expense, tolerance: 1 },
    ],
  };
}

/* =====================================================================
 * 9) الإيجار IFRS 16
 * ===================================================================== */
function genLeases(r: Rng, seed: number, d: Diff): NumericExercise {
  const payment = r.step(10000, 50000, 5000);
  const years = r.pick([3, 4, 5]);
  const rate = r.pick([5, 6, 8, 10]);
  const pv = eng.presentValueAnnuity(payment, rate, years);
  const sched = eng.leaseSchedule(payment, rate, years);

  return {
    id: `leases-${seed}`,
    moduleId: 'leases',
    kind: 'numeric',
    difficulty: d,
    prompt: `استأجرت المنشأة معدات لمدة ${years} سنوات بدفعات سنوية ثابتة قدرها ${fmt(payment)} تُسدَّد في نهاية كل سنة. معدل الاقتراض الإضافي ${rate}% سنوياً. لا توجد تكاليف مباشرة أولية ولا حوافز، ويُهلك أصل حق الاستخدام بالقسط الثابت على مدة العقد.`,
    standardRef: 'IFRS 16 — الفقرات 22–26 و29–33',
    explanation: `التزام الإيجار عند البدء = القيمة الحالية للدفعات = ${fmt(pv)}، وهو أيضاً تكلفة أصل حق الاستخدام.\nفائدة السنة الأولى = ${fmt(pv)} × ${rate}% = ${fmt(sched[0].interest)}.\nإهلاك السنة الأولى = ${fmt(pv)} ÷ ${years} = ${fmt(eng.round2(pv / years))}.\nرصيد الالتزام بعد السنة الأولى = ${fmt(pv)} + ${fmt(sched[0].interest)} − ${fmt(payment)} = ${fmt(sched[0].closing)}.`,
    fields: [
      { key: 'liab', label: 'التزام الإيجار عند بدء العقد', answer: pv, tolerance: 1 },
      { key: 'int1', label: 'مصروف الفائدة للسنة الأولى', answer: sched[0].interest, tolerance: 1 },
      { key: 'dep1', label: 'إهلاك أصل حق الاستخدام للسنة الأولى', answer: eng.round2(pv / years), tolerance: 1 },
      { key: 'close1', label: 'رصيد التزام الإيجار بعد السنة الأولى', answer: sched[0].closing, tolerance: 1 },
    ],
  };
}

/* =====================================================================
 * 10) القوائم والتدفقات النقدية
 * ===================================================================== */
function genStatements(r: Rng, seed: number, d: Diff): NumericExercise {
  const revenue = r.step(400000, 900000, 50000);
  const cogs = Math.round((revenue * r.pick([0.55, 0.6, 0.65])) / 1000) * 1000;
  // أقصى تكاليف (80k + 30k + 15k) أقل من أدنى مجمل ربح (140k) فيبقى الربح قبل الضريبة موجباً دائماً
  const opEx = r.step(30000, 80000, 10000);
  const dep = r.step(10000, 30000, 5000);
  const fin = r.step(5000, 15000, 5000);
  const tax = r.pick([15, 20, 25]);
  const inc = eng.incomeStatement({
    revenue,
    cogs,
    operatingExpenses: opEx,
    depreciation: dep,
    financeCost: fin,
    taxRatePct: tax,
  });

  const ar0 = r.step(30000, 80000, 5000);
  const inv0 = r.step(30000, 80000, 5000);
  const ap0 = r.step(30000, 80000, 5000);
  const ar1 = ar0 + r.pick([-10000, -5000, 5000, 10000]);
  const inv1 = inv0 + r.pick([-10000, -5000, 5000, 10000]);
  const ap1 = ap0 + r.pick([-10000, -5000, 5000, 10000]);
  const capex = r.step(20000, 80000, 10000);
  const loan = r.step(0, 50000, 10000);
  const draw = r.step(10000, 30000, 10000);
  const cf = eng.cashFlowIndirect({
    netProfit: inc.netProfit,
    depreciation: dep,
    receivablesOpening: ar0,
    receivablesClosing: ar1,
    inventoryOpening: inv0,
    inventoryClosing: inv1,
    payablesOpening: ap0,
    payablesClosing: ap1,
    capex,
    loanProceeds: loan,
    drawingsOrDividends: draw,
  });

  return {
    id: `statements-${seed}`,
    moduleId: 'statements',
    kind: 'numeric',
    difficulty: d,
    prompt:
      'أعدّ قائمة الأرباح أو الخسائر ثم قائمة التدفقات النقدية بالطريقة غير المباشرة (IAS 7). كل الضرائب والفوائد دُفعت نقداً خلال السنة نفسها.',
    standardRef: 'IAS 1 + IAS 7 — الفقرتان 18(ب) و20',
    explanation: `مجمل الربح = ${fmt(revenue)} − ${fmt(cogs)} = ${fmt(inc.grossProfit)}.\nالربح قبل الضريبة = ${fmt(inc.grossProfit)} − ${fmt(opEx)} − ${fmt(dep)} − ${fmt(fin)} = ${fmt(inc.profitBeforeTax)}.\nصافي الربح بعد ضريبة ${tax}% = ${fmt(inc.netProfit)}.\nالتشغيلية = صافي الربح + الإهلاك − الزيادة في الذمم − الزيادة في المخزون + الزيادة في الدائنين = ${fmt(cf.operating)}.\nالاستثمارية = −${fmt(capex)}، والتمويلية = ${fmt(loan)} − ${fmt(draw)} = ${fmt(cf.financing)}.\nصافي التغير في النقد = ${fmt(cf.netChange)}.`,
    table: {
      headers: ['البند', 'القيمة'],
      rows: [
        ['الإيرادات', revenue],
        ['تكلفة المبيعات', cogs],
        ['مصروفات تشغيلية (بدون الإهلاك)', opEx],
        ['مصروف الإهلاك', dep],
        ['تكلفة التمويل (فوائد)', fin],
        ['معدل الضريبة %', tax],
        ['ذمم مدينة (أول → آخر)', `${fmt(ar0)} → ${fmt(ar1)}`],
        ['مخزون (أول → آخر)', `${fmt(inv0)} → ${fmt(inv1)}`],
        ['ذمم دائنة (أول → آخر)', `${fmt(ap0)} → ${fmt(ap1)}`],
        ['شراء معدات نقداً', capex],
        ['قرض جديد مقبوض', loan],
        ['مسحوبات المالك', draw],
      ],
    },
    fields: [
      { key: 'gp', label: 'مجمل الربح', answer: inc.grossProfit, tolerance: 1 },
      { key: 'pbt', label: 'الربح قبل الضريبة', answer: inc.profitBeforeTax, tolerance: 1 },
      { key: 'np', label: 'صافي الربح', answer: inc.netProfit, tolerance: 1 },
      { key: 'cfo', label: 'صافي التدفق النقدي من الأنشطة التشغيلية', answer: cf.operating, tolerance: 1 },
      { key: 'net', label: 'صافي التغير في النقد', answer: cf.netChange, tolerance: 1 },
    ],
  };
}

/* =====================================================================
 * 11) النسب المالية
 * ===================================================================== */
function genRatios(r: Rng, seed: number, d: Diff): NumericExercise {
  const revenue = r.step(400000, 900000, 50000);
  const input: eng.RatioInputs = {
    cash: r.step(20000, 80000, 5000),
    receivables: r.step(30000, 90000, 5000),
    inventory: r.step(30000, 100000, 5000),
    currentLiabilities: r.step(60000, 150000, 5000),
    totalDebt: r.step(50000, 200000, 10000),
    equity: r.step(100000, 300000, 10000),
    revenue,
    cogs: Math.round((revenue * r.pick([0.6, 0.65, 0.7])) / 1000) * 1000,
    netProfit: Math.round((revenue * r.pick([0.05, 0.08, 0.1])) / 1000) * 1000,
  };
  const res = eng.ratios(input);

  const all = [
    { key: 'currentRatio', label: 'نسبة التداول (أصول متداولة ÷ التزامات متداولة)', answer: res.currentRatio, tolerance: 0.02, unit: 'مرة' },
    { key: 'quickRatio', label: 'نسبة السيولة السريعة ((نقد + ذمم) ÷ التزامات متداولة)', answer: res.quickRatio, tolerance: 0.02, unit: 'مرة' },
    { key: 'grossMarginPct', label: 'هامش مجمل الربح', answer: res.grossMarginPct, tolerance: 0.1, unit: '%' },
    { key: 'netMarginPct', label: 'هامش صافي الربح', answer: res.netMarginPct, tolerance: 0.1, unit: '%' },
    { key: 'debtToEquity', label: 'نسبة الديون إلى حقوق الملكية', answer: res.debtToEquity, tolerance: 0.02, unit: 'مرة' },
    { key: 'roePct', label: 'العائد على حقوق الملكية (ROE)', answer: res.roePct, tolerance: 0.1, unit: '%' },
    { key: 'inventoryTurnover', label: 'معدل دوران المخزون (تكلفة المبيعات ÷ المخزون)', answer: res.inventoryTurnover, tolerance: 0.02, unit: 'مرة' },
    { key: 'dso', label: 'متوسط فترة التحصيل (ذمم ÷ مبيعات × 365)', answer: res.dso, tolerance: 0.5, unit: 'يوم' },
  ];
  const fields = r.shuffle(all).slice(0, 4);

  return {
    id: `ratios-${seed}`,
    moduleId: 'ratios',
    kind: 'numeric',
    difficulty: d,
    prompt: 'احسب النسب المطلوبة من البيانات التالية (قرّب إلى منزلتين عشريتين). افترض أن كل المبيعات آجلة وأن الأصول المتداولة = النقد + الذمم + المخزون.',
    standardRef: 'تحليل القوائم المالية',
    explanation: `الأصول المتداولة = ${fmt(input.cash + input.receivables + input.inventory)}.\n${fields.map((f) => `${f.label}: ${f.answer}`).join('\n')}`,
    table: {
      headers: ['البند', 'القيمة'],
      rows: [
        ['النقد', input.cash],
        ['الذمم المدينة', input.receivables],
        ['المخزون', input.inventory],
        ['الالتزامات المتداولة', input.currentLiabilities],
        ['إجمالي الديون', input.totalDebt],
        ['حقوق الملكية', input.equity],
        ['الإيرادات', input.revenue],
        ['تكلفة المبيعات', input.cogs],
        ['صافي الربح', input.netProfit],
      ],
    },
    fields,
  };
}

/* =====================================================================
 * 12) التكاليف والتحليل الإداري
 * ===================================================================== */
function genCvp(r: Rng, seed: number, d: Diff): NumericExercise {
  const price = r.step(50, 200, 10);
  const vc = Math.round(price * r.pick([0.4, 0.5, 0.6]));
  const cm = price - vc;
  const beUnits = r.step(100, 500, 50);
  const fixed = cm * beUnits;
  const targetUnits = r.step(100, 400, 50);
  const target = cm * targetUnits;
  const actual = beUnits + r.step(100, 600, 50);
  const res = eng.cvp(price, vc, fixed);
  const mos = eng.marginOfSafetyPct(actual, res.breakEvenUnits);

  return {
    id: `cvp-${seed}`,
    moduleId: 'cvp',
    kind: 'numeric',
    difficulty: d,
    prompt: `منتج يُباع بسعر ${fmt(price)} للوحدة، وتكلفته المتغيرة ${fmt(vc)} للوحدة، والتكاليف الثابتة الكلية ${fmt(fixed)}. الربح المستهدف ${fmt(target)} والمبيعات المتوقعة ${fmt(actual)} وحدة.`,
    standardRef: 'محاسبة التكاليف — تحليل التكلفة والحجم والربح',
    explanation: `هامش المساهمة = ${fmt(price)} − ${fmt(vc)} = ${fmt(cm)}.\nالتعادل بالوحدات = ${fmt(fixed)} ÷ ${fmt(cm)} = ${fmt(res.breakEvenUnits)}، وبالقيمة = ${fmt(res.breakEvenRevenue)}.\nوحدات الربح المستهدف = (${fmt(fixed)} + ${fmt(target)}) ÷ ${fmt(cm)} = ${fmt(eng.unitsForTargetProfit(fixed, cm, target))}.\nهامش الأمان = (${fmt(actual)} − ${fmt(res.breakEvenUnits)}) ÷ ${fmt(actual)} = ${mos}%.`,
    fields: [
      { key: 'cm', label: 'هامش المساهمة للوحدة', answer: cm, tolerance: 0.01 },
      { key: 'beUnits', label: 'نقطة التعادل بالوحدات', answer: res.breakEvenUnits, tolerance: 0.5 },
      { key: 'beRev', label: 'نقطة التعادل بالقيمة', answer: res.breakEvenRevenue, tolerance: 1 },
      { key: 'target', label: 'الوحدات اللازمة لتحقيق الربح المستهدف', answer: eng.unitsForTargetProfit(fixed, cm, target), tolerance: 0.5 },
      { key: 'mos', label: 'هامش الأمان', answer: mos, tolerance: 0.1, unit: '%' },
    ],
  };
}

/* =====================================================================
 * أسئلة الاختيار من متعدد (من بنك المعايير)
 * ===================================================================== */
function genMcq(moduleId: ModuleId, r: Rng, seed: number, d: Diff): McqExercise | null {
  const pool = MCQ_BANK.filter((q) => q.moduleId === moduleId);
  if (pool.length === 0) return null;
  const q = r.pick(pool);
  const correct = q.options[0];
  const options = r.shuffle(q.options);
  return {
    id: `${moduleId}-mcq-${seed}`,
    moduleId,
    kind: 'mcq',
    difficulty: d,
    prompt: q.prompt,
    standardRef: q.standardRef,
    explanation: q.explanation,
    options,
    answerIndex: options.indexOf(correct),
  };
}

/* =====================================================================
 * الواجهة العامة
 * ===================================================================== */
const MAIN_GENERATORS: Record<Exclude<ModuleId, 'standards'>, (r: Rng, seed: number, d: Diff) => Exercise> = {
  framework: genClassify,
  journal: genJournal,
  ledger: genLedger,
  adjusting: genAdjusting,
  revenue: genRevenue,
  inventory: genInventory,
  ppe: genPpe,
  receivables: genReceivables,
  leases: genLeases,
  statements: genStatements,
  ratios: genRatios,
  cvp: genCvp,
};

/** يولّد تمريناً حتمياً من (الوحدة، البذرة). لا شبكة ولا خادم. */
export function generateExercise(moduleId: ModuleId, seed: number, difficulty: Diff = 1): Exercise {
  const r = createRng(seed * 7919 + hashString(moduleId));
  if (moduleId === 'standards' || r.next() < 0.25) {
    const q = genMcq(moduleId, r, seed, difficulty);
    if (q) return q;
  }
  const gen = MAIN_GENERATORS[moduleId as Exclude<ModuleId, 'standards'>];
  return gen(r, seed, difficulty);
}

/** اختبار شامل: تمرين من كل وحدة + تمرين قيود إضافيان (15 تمريناً). */
export function generateExam(seed: number): Exercise[] {
  const ids: ModuleId[] = [...MODULE_IDS, 'journal', 'adjusting'];
  return ids.map((m, i) => generateExercise(m, seed * 131 + i * 17 + 3, 2));
}
