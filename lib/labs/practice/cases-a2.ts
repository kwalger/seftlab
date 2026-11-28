import { createRng } from '@/lib/labs/ifrs/rng';
import { round2 } from './engine';
import { Cr, D, f, giv, inp, jr } from './helpers';
import type { PracticeCase } from './types';

/* ================= محاسبة 2 ================= */

export function buildPartnership(seed: number): PracticeCase {
  const r = createRng(seed);
  const ca = r.step(40000, 80000, 10000);
  const cbc = r.step(20000, 40000, 10000);
  const eqb = r.step(10000, 30000, 10000);
  const cb = cbc + eqb;
  const ni = r.step(40000, 100000, 10000);
  const salB = r.step(6000, 12000, 1000);
  const [r1, r2] = r.pick([
    [1, 1],
    [3, 2],
    [3, 1],
    [7, 3],
    [1, 4],
  ] as const);
  const intA = round2(ca * 0.1);
  const intB = round2(cb * 0.1);
  const rem = round2(ni - intA - intB - salB);
  const shA = round2((rem * r1) / (r1 + r2));
  const shB = round2(rem - shA);
  const totA = round2(intA + shA);
  const totB = round2(intB + salB + shB);
  return {
    id: 'a2-partnership',
    seed,
    unit: 2,
    title: 'الشركات التضامنية: التأسيس وتوزيع الأرباح',
    scenario: [
      `الشريك (أ) يقدّم نقداً ${f(ca)}، والشريك (ب) يقدّم نقداً ${f(cbc)} ومعدات بقيمة عادلة ${f(eqb)}.`,
      `اتفق الشريكان على: فائدة 10% على رأس المال، وراتب شهري للشريك (ب) إجماليه السنوي ${f(salB)}، ويُوزَّع الباقي بنسبة ${r1}:${r2}. صافي ربح السنة ${f(ni)}.`,
    ],
    steps: [
      jr(
        'j1',
        1,
        'سجّل قيد تأسيس الشركة بمساهمات الشريكين.',
        [D('cash', ca + cbc), D('equipment', eqb), Cr('capital_a', ca), Cr('capital_b', cb)],
        'تُسجَّل الأصول المُقدَّمة بقيمتها العادلة، وكل شريك له حساب رأس مال مستقل.'
      ),
      {
        kind: 'table',
        id: 'alloc',
        title: 'جدول توزيع صافي الربح',
        note: 'اترك خلية الراتب للشريك (أ) فارغة أو اكتب 0.',
        cols: ['الشريك (أ)', 'الشريك (ب)', 'المجموع'],
        rows: [
          { label: 'فائدة رأس المال 10%', cells: [inp(intA), inp(intB), inp(intA + intB)] },
          { label: 'راتب الشريك (ب)', cells: [inp(0), inp(salB), inp(salB)] },
          { label: `المتبقي يُقسَّم ${r1}:${r2}`, cells: [inp(shA), inp(shB), inp(rem)] },
          { label: 'إجمالي نصيب كل شريك', emphasis: true, cells: [inp(totA), inp(totB), inp(ni)] },
        ],
        explain: 'الفائدة والراتب تُوزَّع أولاً كأنها استحقاقات، ثم يُقسَّم الباقي (وقد يكون سالباً) بنسبة الأرباح.',
      },
      jr(
        'j2',
        3,
        'سجّل قيد توزيع صافي الربح على حسابي رأس المال (بعد إقفال الإيرادات والمصروفات).',
        [D('income_summary', ni), Cr('capital_a', totA), Cr('capital_b', totB)],
        'يُقفل ملخص الدخل ويُحمَّل نصيب كل شريك على حساب رأس ماله.'
      ),
    ],
  };
}

export function buildCorporation(seed: number): PracticeCase {
  const r = createRng(seed);
  const pv = r.pick([1, 5, 10]);
  const n1 = r.step(10000, 50000, 10000);
  const ip = pv + r.pick([1, 2, 3, 5]);
  const m = r.step(5000, 20000, 5000);
  const dps = r.pick([0.1, 0.2, 0.25, 0.5]);
  const re0 = r.step(50000, 150000, 10000);
  const ni = r.step(30000, 80000, 10000);
  const N = n1 + m;
  const div = round2(N * dps);
  const reEnd = re0 + ni - div;
  const scTot = N * pv;
  const spTot = N * (ip - pv);
  return {
    id: 'a2-corporation',
    seed,
    unit: 2,
    title: 'شركات المساهمة: الأسهم والتوزيعات',
    scenario: [
      `القيمة الاسمية للسهم ${f(pv)}. الأرباح المحتجزة أول السنة ${f(re0)} وصافي ربح السنة ${f(ni)}.`,
    ],
    steps: [
      jr(
        'j1',
        1,
        `أصدرت الشركة ${f(n1)} سهماً نقداً بسعر ${f(ip)} للسهم.`,
        [D('cash', n1 * ip), Cr('share_cap', n1 * pv), Cr('share_prem', n1 * (ip - pv))],
        'رأس المال بالقيمة الاسمية، والزيادة عن الاسمية علاوة إصدار.'
      ),
      jr(
        'j2',
        2,
        `أصدرت الشركة ${f(m)} سهماً مقابل معدات، وسعر السهم السوقي ${f(ip)}.`,
        [D('equipment', m * ip), Cr('share_cap', m * pv), Cr('share_prem', m * (ip - pv))],
        'المعدات تُقاس بالقيمة العادلة للأسهم المصدرة مقابلها.'
      ),
      jr(
        'j3',
        3,
        `أعلن مجلس الإدارة توزيعات نقدية ${f(dps)} للسهم على الأسهم المصدرة.`,
        [D('dividends', div), Cr('div_pay', div)],
        'عند الإعلان ينشأ التزام (توزيعات مستحقة) وتُخفَّض حقوق الملكية.'
      ),
      jr('j4', 4, 'سدّدت الشركة التوزيعات نقداً للمساهمين.', [D('div_pay', div), Cr('cash', div)], 'السداد يطفئ الالتزام ولا يؤثر على حقوق الملكية مرة ثانية.'),
      {
        kind: 'table',
        id: 'equity',
        title: 'قسم حقوق المساهمين آخر السنة',
        cols: ['المبلغ'],
        rows: [
          { label: 'رأس مال الأسهم العادية', cells: [inp(scTot)] },
          { label: 'علاوة إصدار الأسهم', cells: [inp(spTot)] },
          { label: 'الأرباح المحتجزة آخر السنة', cells: [inp(reEnd)] },
          { label: 'إجمالي حقوق المساهمين', emphasis: true, cells: [inp(scTot + spTot + reEnd)] },
        ],
        explain: 'الأرباح المحتجزة آخر السنة = أول السنة + صافي الربح − التوزيعات المعلنة.',
      },
    ],
  };
}

export function buildBonds(seed: number): PracticeCase {
  const r = createRng(seed);
  const face = r.step(100000, 500000, 100000);
  const rate = r.pick([6, 8, 10]);
  const pct = r.pick([96, 98, 102, 104]);
  const n = r.pick([4, 5]);
  const cash = round2((face * pct) / 100);
  const gap = Math.abs(face - cash);
  const amort = round2(gap / n);
  const paid = round2((face * rate) / 100);
  const disc = pct < 100;
  const expense = disc ? paid + amort : paid - amort;
  const issue = disc
    ? [D('cash', cash), D('disc_bonds', gap), Cr('bonds_pay', face)]
    : [D('cash', cash), Cr('bonds_pay', face), Cr('prem_bonds', gap)];
  const interest = disc
    ? [D('int_exp', expense), Cr('cash', paid), Cr('disc_bonds', amort)]
    : [D('int_exp', expense), D('prem_bonds', amort), Cr('cash', paid)];
  const cv = (y: number) => round2(disc ? cash + amort * y : cash - amort * y);
  return {
    id: 'a2-bonds',
    seed,
    unit: 2,
    title: 'السندات: الإصدار بخصم أو علاوة',
    scenario: [
      `أصدرت الشركة سندات قيمتها الاسمية ${f(face)} لمدة ${n} سنوات، بفائدة اسمية ${rate}% تُدفع سنوياً، بسعر ${pct}% من القيمة الاسمية.`,
      'يُطفأ الخصم أو العلاوة بطريقة القسط الثابت على عمر السندات.',
    ],
    steps: [
      jr(
        'j1',
        1,
        `سجّل قيد إصدار السندات (النقد المقبوض ${f(cash)}).`,
        issue,
        disc
          ? 'سعر الإصدار أقل من الاسمية: الفرق خصم إصدار (حساب مقابل مدين) يُطفأ على عمر السندات.'
          : 'سعر الإصدار أعلى من الاسمية: الفرق علاوة إصدار (دائن) تُطفأ على عمر السندات.'
      ),
      jr(
        'j2',
        2,
        `سجّل قيد دفع الفائدة في نهاية السنة الأولى مع إطفاء ${disc ? 'الخصم' : 'العلاوة'}.`,
        interest,
        disc
          ? 'مصروف الفائدة = الفائدة المدفوعة + إطفاء الخصم.'
          : 'مصروف الفائدة = الفائدة المدفوعة − إطفاء العلاوة.'
      ),
      {
        kind: 'table',
        id: 'sched',
        title: 'جدول الإطفاء لثلاث سنوات',
        note: `الفائدة المدفوعة = ${f(face)} × ${rate}%. القيمة الدفترية في البداية ${f(cash)}.`,
        cols: ['الفائدة المدفوعة', disc ? 'إطفاء الخصم' : 'إطفاء العلاوة', 'مصروف الفائدة', 'القيمة الدفترية آخر السنة'],
        rows: [1, 2, 3].map((y) => ({
          label: `السنة ${y}`,
          cells: [inp(paid), inp(amort), inp(expense), inp(cv(y))],
        })),
        explain: disc
          ? 'القيمة الدفترية ترتفع سنوياً بمقدار الإطفاء حتى تصل للقيمة الاسمية عند الاستحقاق.'
          : 'القيمة الدفترية تنخفض سنوياً بمقدار الإطفاء حتى تصل للقيمة الاسمية عند الاستحقاق.',
      },
    ],
  };
}

export function buildCashflow(seed: number): PracticeCase {
  const r = createRng(seed);
  const ni = r.step(40000, 80000, 5000);
  const dep = r.step(10000, 20000, 1000);
  const dAr = r.step(5000, 15000, 1000);
  const dInv = r.step(3000, 8000, 1000);
  const dAp = r.step(4000, 9000, 1000);
  const capex = r.step(20000, 40000, 5000);
  const issue = r.step(10000, 30000, 5000);
  const divs = r.step(5000, 15000, 1000);
  const open = r.step(30000, 60000, 5000);
  const op = ni + dep - dAr + dInv + dAp;
  const inv = -capex;
  const fin = issue - divs;
  const net = op + inv + fin;
  return {
    id: 'a2-cashflow',
    seed,
    unit: 2,
    title: 'قائمة التدفقات النقدية (الطريقة غير المباشرة)',
    scenario: [
      `صافي الدخل ${f(ni)} · مصروف الإهلاك ${f(dep)} · زيادة المدينين ${f(dAr)} · نقص المخزون ${f(dInv)} · زيادة الدائنين ${f(dAp)}.`,
      `شراء معدات نقداً ${f(capex)} · إصدار أسهم نقداً ${f(issue)} · توزيعات أرباح مدفوعة ${f(divs)} · رصيد النقدية أول السنة ${f(open)}.`,
    ],
    steps: [
      {
        kind: 'table',
        id: 'cf',
        title: 'قائمة التدفقات النقدية',
        note: 'أدخل الزيادة في الأصول بإشارة سالبة (تخفض النقد)، كما يمكنك استخدام المعادلات.',
        cols: ['المبلغ'],
        rows: [
          { label: 'صافي الدخل', cells: [giv(ni)] },
          { label: '+ الإهلاك (بند غير نقدي)', cells: [giv(dep)] },
          { label: '− الزيادة في المدينين', cells: [giv(-dAr)] },
          { label: '+ النقص في المخزون', cells: [giv(dInv)] },
          { label: '+ الزيادة في الدائنين', cells: [giv(dAp)] },
          { label: 'صافي التدفق من الأنشطة التشغيلية', emphasis: true, cells: [inp(op)] },
          { label: 'شراء معدات', cells: [giv(-capex)] },
          { label: 'صافي التدفق من الأنشطة الاستثمارية', emphasis: true, cells: [inp(inv)] },
          { label: 'إصدار أسهم', cells: [giv(issue)] },
          { label: 'توزيعات أرباح مدفوعة', cells: [giv(-divs)] },
          { label: 'صافي التدفق من الأنشطة التمويلية', emphasis: true, cells: [inp(fin)] },
          { label: 'صافي التغير في النقدية', emphasis: true, cells: [inp(net)] },
          { label: 'النقدية أول السنة', cells: [giv(open)] },
          { label: 'النقدية آخر السنة', emphasis: true, cells: [inp(open + net)] },
        ],
        explain:
          'في الطريقة غير المباشرة يُعدَّل صافي الدخل بالبنود غير النقدية والتغيرات في رأس المال العامل (IAS 7).',
      },
    ],
  };
}

export function buildRatios(seed: number): PracticeCase {
  const r = createRng(seed);
  const cash = r.step(10000, 40000, 5000);
  const ar = r.step(20000, 60000, 5000);
  const inv = r.step(30000, 80000, 5000);
  const fa = r.step(200000, 400000, 10000);
  const cl = r.step(30000, 70000, 5000);
  const ltl = r.step(50000, 150000, 10000);
  const sales = r.step(300000, 700000, 50000);
  const cogs = round2(sales * r.pick([0.6, 0.65, 0.7]));
  const ni = round2(sales * r.pick([0.05, 0.08, 0.1]));
  const ca = cash + ar + inv;
  const ta = ca + fa;
  const eq = ta - cl - ltl;
  return {
    id: 'a2-ratios',
    seed,
    unit: 2,
    title: 'التحليل المالي بالنسب',
    scenario: [
      `النقدية ${f(cash)} · المدينون ${f(ar)} · المخزون ${f(inv)} · الأصول الثابتة ${f(fa)}.`,
      `الالتزامات المتداولة ${f(cl)} · الالتزامات طويلة الأجل ${f(ltl)} · حقوق الملكية ${f(eq)}.`,
      `المبيعات ${f(sales)} · تكلفة المبيعات ${f(cogs)} · صافي الدخل ${f(ni)}.`,
    ],
    steps: [
      {
        kind: 'table',
        id: 'ratios',
        title: 'احسب النسب المالية',
        note: 'قرّب النسب إلى منزلتين عشريتين، والنسب المئوية إلى منزلة عشرية واحدة (اكتب الرقم دون علامة %).',
        cols: ['النتيجة'],
        rows: [
          { label: 'نسبة التداول (أصول متداولة ÷ التزامات متداولة)', cells: [inp(round2(ca / cl), 0.01)] },
          { label: 'النسبة السريعة ((نقدية + مدينون) ÷ التزامات متداولة)', cells: [inp(round2((cash + ar) / cl), 0.01)] },
          { label: 'نسبة المديونية (إجمالي الالتزامات ÷ إجمالي الأصول) %', cells: [inp(round2(((cl + ltl) / ta) * 100), 0.1, '%')] },
          { label: 'هامش مجمل الربح %', cells: [inp(round2(((sales - cogs) / sales) * 100), 0.1, '%')] },
          { label: 'هامش صافي الربح %', cells: [inp(round2((ni / sales) * 100), 0.1, '%')] },
          { label: 'العائد على حقوق الملكية %', cells: [inp(round2((ni / eq) * 100), 0.1, '%')] },
          { label: 'معدل دوران المخزون (تكلفة المبيعات ÷ المخزون) مرة', cells: [inp(round2(cogs / inv), 0.01)] },
        ],
        explain:
          'نسب السيولة تقيس القدرة على السداد قصير الأجل، والمديونية تقيس الاعتماد على الدين، والهوامش والعائد تقيس الربحية، والدوران يقيس كفاءة الاستخدام.',
      },
    ],
  };
}
