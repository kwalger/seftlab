import { createRng } from '@/lib/labs/ifrs/rng';
import { accountName } from './accounts';
import { balancesOf, round2 } from './engine';
import { Cr, D, f, giv, inp, jr, trialBalanceStep } from './helpers';
import type { ExpLine, PracticeCase, TableStep } from './types';

/* ================= محاسبة 1 ================= */

export function buildCycle(seed: number): PracticeCase {
  const r = createRng(seed);
  const capital = r.step(50000, 100000, 10000);
  const eq = r.step(6000, 15000, 1000);
  const rent = r.step(800, 2000, 100);
  const s1 = r.step(6000, 12000, 500);
  const s2 = r.step(3000, 8000, 500);
  const sup = r.step(500, 1500, 100);
  const w = r.step(2000, 4000, 500);
  const dw = r.step(500, 1500, 500);
  const col = s1 / 2;

  const tx: { text: string; exp: ExpLine[]; why: string }[] = [
    {
      text: `ضخّ المالك مبلغ ${f(capital)} نقداً لبدء المنشأة.`,
      exp: [D('cash', capital), Cr('capital', capital)],
      why: 'الاستثمار النقدي يزيد النقدية (أصل = مدين) ويزيد رأس المال (حقوق ملكية = دائن).',
    },
    {
      text: `اشترت المنشأة معدات بمبلغ ${f(eq)} ودفعت الثمن نقداً.`,
      exp: [D('equipment', eq), Cr('cash', eq)],
      why: 'أصل ثابت جديد (مدين) مقابل نقص النقدية (دائن).',
    },
    {
      text: `دفعت المنشأة إيجار الشهر نقداً: ${f(rent)}.`,
      exp: [D('rent_exp', rent), Cr('cash', rent)],
      why: 'المصروف يزيد بالمدين، والنقدية تنقص بالدائن.',
    },
    {
      text: `قدّمت المنشأة خدمات للعملاء بالآجل بمبلغ ${f(s1)}.`,
      exp: [D('ar', s1), Cr('service_rev', s1)],
      why: 'الإيراد يُعترف به عند تقديم الخدمة ولو لم يُقبض النقد (أساس الاستحقاق).',
    },
    {
      text: `قدّمت المنشأة خدمات نقداً بمبلغ ${f(s2)}.`,
      exp: [D('cash', s2), Cr('service_rev', s2)],
      why: 'النقدية تزيد (مدين) والإيراد يزيد (دائن).',
    },
    {
      text: `اشترت المنشأة لوازم مكتبية بالآجل بمبلغ ${f(sup)}.`,
      exp: [D('supplies', sup), Cr('ap', sup)],
      why: 'اللوازم أصل متداول (مدين) والالتزام تجاه المورد يزيد (دائن).',
    },
    {
      text: `حصّلت المنشأة نقداً ${f(col)} من العملاء عن خدمات سابقة.`,
      exp: [D('cash', col), Cr('ar', col)],
      why: 'تحصيل الذمم لا يغيّر الإيراد؛ أصل يتحول إلى أصل (نقدية مقابل مدينين).',
    },
    {
      text: `دفعت المنشأة رواتب الموظفين نقداً: ${f(w)}.`,
      exp: [D('salaries_exp', w), Cr('cash', w)],
      why: 'مصروف رواتب (مدين) مقابل نقص النقدية (دائن).',
    },
    {
      text: `سحب المالك ${f(dw)} نقداً للاستخدام الشخصي.`,
      exp: [D('drawings', dw), Cr('cash', dw)],
      why: 'المسحوبات تخفض حقوق الملكية (حساب مقابل) وليست مصروفاً.',
    },
  ];
  const entries = tx.map((t) => t.exp);
  const steps: PracticeCase['steps'] = tx.map((t, i) => jr(`j${i + 1}`, i + 1, t.text, t.exp, t.why));
  steps.push(trialBalanceStep('tb', 'ميزان المراجعة بعد ترحيل المعاملات', entries));
  const rev = s1 + s2;
  const exp = rent + w;
  const ni = rev - exp;
  steps.push({
    kind: 'table',
    id: 'ni',
    title: 'قائمة الدخل المختصرة ورصيد رأس المال',
    cols: ['المبلغ'],
    rows: [
      { label: 'إجمالي الإيرادات', cells: [inp(rev)] },
      { label: 'إجمالي المصروفات (إيجار + رواتب)', cells: [inp(exp)] },
      { label: 'صافي الدخل', emphasis: true, cells: [inp(ni)] },
      { label: 'رأس المال آخر الفترة (رأس المال + الدخل − المسحوبات)', emphasis: true, cells: [inp(capital + ni - dw)] },
    ],
    explain: 'صافي الدخل = الإيرادات − المصروفات، ويُضاف إلى رأس المال وتُطرح منه المسحوبات.',
  });
  return {
    id: 'a1-cycle',
    seed,
    unit: 1,
    title: 'الدورة المحاسبية لمنشأة خدمية',
    scenario: [
      'بدأت منشأة خدمات صغيرة نشاطها هذا الشهر. سجّل كل معاملة في دفتر اليومية، ثم أنجز ميزان المراجعة وقائمة الدخل.',
    ],
    steps,
  };
}

export function buildAdjusting(seed: number): PracticeCase {
  const r = createRng(seed);
  const prem = r.step(1200, 3600, 1200);
  const months = r.int(3, 9);
  const sp = r.step(2000, 5000, 100);
  const se = r.step(300, 1500, 100);
  const ec = r.step(20000, 60000, 5000);
  const life = r.pick([5, 10]);
  const a0 = r.step(5000, 15000, 1000);
  const accSal = r.step(500, 2500, 100);
  const ur = r.step(3000, 9000, 1000);
  const pct = r.pick([25, 40, 50, 60, 75]);
  const accRev = r.step(500, 2000, 100);
  const sx = r.step(15000, 30000, 1000);
  const sr = r.step(40000, 90000, 5000);

  const insExp = (prem * months) / 12;
  const supUsed = sp - se;
  const dep = ec / life;
  const earned = (ur * pct) / 100;

  const adj: { text: string; exp: ExpLine[]; why: string }[] = [
    {
      text: `رصيد «تأمين مدفوع مقدماً» ${f(prem)} يمثل قسط 12 شهراً دُفع في بداية الفترة، وقد مضى ${months} أشهر.`,
      exp: [D('ins_exp', insExp), Cr('prepaid_ins', insExp)],
      why: `المنقضي = ${f(prem)} × ${months} ÷ 12 = ${f(insExp)} يتحول من أصل إلى مصروف.`,
    },
    {
      text: `رصيد «لوازم مكتبية» ${f(sp)}، وبالجرد تبيّن أن اللوازم الباقية ${f(se)}.`,
      exp: [D('supplies_exp', supUsed), Cr('supplies', supUsed)],
      why: `المستهلك = ${f(sp)} − ${f(se)} = ${f(supUsed)}.`,
    },
    {
      text: `المعدات بتكلفة ${f(ec)} وعمرها ${life} سنوات بدون قيمة خردة (قسط ثابت). احسب إهلاك السنة كاملة.`,
      exp: [D('dep_exp', dep), Cr('acc_dep', dep)],
      why: `الإهلاك = ${f(ec)} ÷ ${life} = ${f(dep)}، والدائن لمجمع الإهلاك لا للمعدات.`,
    },
    {
      text: `رواتب ${f(accSal)} تخص الفترة ولم تُدفع بعد.`,
      exp: [D('salaries_exp', accSal), Cr('salaries_pay', accSal)],
      why: 'مبدأ الاستحقاق: المصروف يُسجَّل في فترته ولو لم يُدفع، فينشأ التزام.',
    },
    {
      text: `قبضت المنشأة مقدماً ${f(ur)} عن خدمات وسُجّلت في «إيرادات مقبوضة مقدماً»، وأنجزت ${pct}% من الخدمة.`,
      exp: [D('unearned_rev', earned), Cr('service_rev', earned)],
      why: `المكتسب = ${f(ur)} × ${pct}% = ${f(earned)} ينتقل من التزام إلى إيراد.`,
    },
    {
      text: `أنجزت المنشأة خدمات بقيمة ${f(accRev)} لم تُفوتر ولم تُقبض بعد.`,
      exp: [D('accrued_rev', accRev), Cr('service_rev', accRev)],
      why: 'إيراد مكتسب غير مقبوض: يُعترف به ويُسجَّل أصل (إيراد مستحق).',
    },
  ];

  const pre = new Map<string, number>([
    ['prepaid_ins', prem],
    ['supplies', sp],
    ['equipment', ec],
    ['acc_dep', -a0],
    ['salaries_exp', sx],
    ['service_rev', -sr],
    ['unearned_rev', -ur],
  ]);
  const post = balancesOf(
    adj.map((a) => a.exp),
    pre
  );
  const rowsAcc = [
    'prepaid_ins',
    'ins_exp',
    'supplies',
    'supplies_exp',
    'acc_dep',
    'dep_exp',
    'salaries_exp',
    'salaries_pay',
    'unearned_rev',
    'accrued_rev',
    'service_rev',
  ];
  const table: TableStep = {
    kind: 'table',
    id: 'adj-tb',
    title: 'الأرصدة قبل التسوية وبعدها',
    note: `رصيد مجمع الإهلاك قبل التسوية ${f(a0)}، ورصيد الرواتب ${f(sx)}، والإيرادات ${f(sr)}. اكتب الرصيد الجديد كقيمة موجبة في جانب الحساب الطبيعي.`,
    cols: ['قبل التسوية', 'بعد التسوية'],
    rows: rowsAcc.map((a) => ({
      label: accountName(a),
      cells: [giv(Math.abs(pre.get(a) ?? 0)), inp(Math.abs(post.get(a) ?? 0))],
    })),
    explain: 'قيود التسوية تُنقل إلى ميزان المراجعة المعدّل؛ كل حساب يتغير بمقدار قيد التسوية الخاص به فقط.',
  };
  return {
    id: 'a1-adjusting',
    seed,
    unit: 1,
    title: 'قيود التسوية في نهاية الفترة',
    scenario: ['في نهاية الفترة المالية جمعت المنشأة المعلومات التالية. سجّل قيد التسوية لكل بند، ثم أكمل جدول الأرصدة.'],
    steps: [...adj.map((a, i) => jr(`j${i + 1}`, i + 1, a.text, a.exp, a.why)), table],
  };
}

export function buildMerch(seed: number): PracticeCase {
  const r = createRng(seed);
  const opening = r.step(12000, 20000, 1000);
  const x1 = r.step(8000, 20000, 1000);
  const ret1 = x1 / 10;
  const net1 = x1 - ret1;
  const disc1 = round2(net1 * 0.02);
  const s = r.step(12000, 30000, 1000);
  const cost = round2(s * 0.6);
  const rs = s / 10;
  const rcost = round2(cost / 10);
  const net2 = s - rs;
  const sdisc = round2(net2 * 0.02);

  const tx: { text: string; exp: ExpLine[]; why: string }[] = [
    {
      text: `اشترت المنشأة بضاعة بالآجل بمبلغ ${f(x1)} بشروط 2/10، صافي 30.`,
      exp: [D('inventory', x1), Cr('ap', x1)],
      why: 'في نظام الجرد المستمر تُسجَّل المشتريات مباشرة في المخزون.',
    },
    {
      text: `أعادت المنشأة للمورد بضاعة قيمتها ${f(ret1)}.`,
      exp: [D('ap', ret1), Cr('inventory', ret1)],
      why: 'مردودات المشتريات تخفض الذمم والمخزون معاً.',
    },
    {
      text: `سدّدت المنشأة المورد خلال فترة الخصم (2%) عن الرصيد المتبقي.`,
      exp: [D('ap', net1), Cr('cash', net1 - disc1), Cr('inventory', disc1)],
      why: `الخصم = ${f(net1)} × 2% = ${f(disc1)} يخفض تكلفة المخزون (طريقة الصافي بالجرد المستمر).`,
    },
    {
      text: `باعت المنشأة بضاعة بالآجل بمبلغ ${f(s)} بشروط 2/10، صافي 30، وتكلفتها ${f(cost)}.`,
      exp: [D('ar', s), Cr('sales', s), D('cogs', cost), Cr('inventory', cost)],
      why: 'البيع يحتاج قيدين في الجرد المستمر: الإيراد، ثم تكلفة البضاعة المباعة من المخزون.',
    },
    {
      text: `أعاد العميل بضاعة بسعر بيع ${f(rs)} (تكلفتها ${f(rcost)}).`,
      exp: [D('sales_ret', rs), Cr('ar', rs), D('inventory', rcost), Cr('cogs', rcost)],
      why: 'المردود يعكس الإيراد، وتعود البضاعة إلى المخزون بتكلفتها.',
    },
    {
      text: `سدّد العميل الرصيد المتبقي خلال فترة الخصم (2%).`,
      exp: [D('cash', net2 - sdisc), D('sales_disc', sdisc), Cr('ar', net2)],
      why: `الخصم المسموح به = ${f(net2)} × 2% = ${f(sdisc)} ويُسجَّل في حساب مقابل للمبيعات.`,
    },
  ];
  const netSales = s - rs - sdisc;
  const netCogs = cost - rcost;
  const steps: PracticeCase['steps'] = tx.map((t, i) => jr(`j${i + 1}`, i + 1, t.text, t.exp, t.why));
  steps.push({
    kind: 'table',
    id: 'gp',
    title: 'مجمل الربح من عملية البيع',
    cols: ['المبلغ'],
    rows: [
      { label: 'صافي المبيعات (بعد المردودات والخصم)', cells: [inp(netSales)] },
      { label: 'تكلفة البضاعة المباعة بعد المردود', cells: [inp(netCogs)] },
      { label: 'مجمل الربح', emphasis: true, cells: [inp(netSales - netCogs)] },
    ],
    explain: 'مجمل الربح = صافي المبيعات − تكلفة البضاعة المباعة.',
  });
  return {
    id: 'a1-merch',
    seed,
    unit: 1,
    title: 'المشتريات والمبيعات (الجرد المستمر)',
    scenario: [
      `منشأة تجارية تستخدم نظام الجرد المستمر، ومخزون أول المدة ${f(opening)}. سجّل العمليات الآتية ثم احسب مجمل الربح.`,
    ],
    steps,
  };
}

export function buildClosing(seed: number): PracticeCase {
  const r = createRng(seed);
  const cap0 = r.step(60000, 120000, 10000);
  const dw = r.step(2000, 8000, 1000);
  const r1 = r.step(60000, 100000, 5000);
  const r2 = r.step(1000, 3000, 500);
  const sal = r.step(20000, 30000, 1000);
  const rent = r.step(6000, 12000, 1000);
  const dep = r.step(3000, 6000, 500);
  const util = r.step(1500, 3500, 500);
  const ins = r.step(1000, 3000, 500);
  const totExp = sal + rent + dep + util + ins;
  const ni = r1 + r2 - totExp;

  const e1: ExpLine[] = [D('service_rev', r1), D('int_rev', r2), Cr('income_summary', r1 + r2)];
  const e2: ExpLine[] = [
    D('income_summary', totExp),
    Cr('salaries_exp', sal),
    Cr('rent_exp', rent),
    Cr('dep_exp', dep),
    Cr('utilities_exp', util),
    Cr('ins_exp', ins),
  ];
  const e3: ExpLine[] = [D('income_summary', ni), Cr('capital', ni)];
  const e4: ExpLine[] = [D('capital', dw), Cr('drawings', dw)];
  return {
    id: 'a1-closing',
    seed,
    unit: 1,
    title: 'قيود الإقفال',
    scenario: [
      'أرصدة الحسابات المؤقتة بعد التسوية:',
      `إيرادات الخدمات ${f(r1)} · إيراد فوائد ${f(r2)}`,
      `رواتب ${f(sal)} · إيجار ${f(rent)} · إهلاك ${f(dep)} · مرافق ${f(util)} · تأمين ${f(ins)}`,
      `المسحوبات ${f(dw)} · رأس المال أول الفترة ${f(cap0)}`,
    ],
    steps: [
      jr('j1', 1, 'أقفل حسابات الإيرادات في ملخص الدخل.', e1, 'الإيرادات رصيدها دائن، فتُقفل بالمدين لتصفيرها.'),
      jr('j2', 2, 'أقفل حسابات المصروفات في ملخص الدخل.', e2, 'المصروفات رصيدها مدين، فتُقفل بالدائن (قيد مركب بإجمالي المدين).'),
      jr('j3', 3, 'أقفل ملخص الدخل في رأس المال.', e3, 'رصيد ملخص الدخل الدائن (ربح) يُنقل إلى رأس المال.'),
      jr('j4', 4, 'أقفل حساب المسحوبات في رأس المال.', e4, 'المسحوبات تُقفل مباشرة في رأس المال، لا في ملخص الدخل.'),
      {
        kind: 'table',
        id: 'cap',
        title: 'رصيد رأس المال بعد الإقفال',
        cols: ['المبلغ'],
        rows: [
          { label: 'رأس المال أول الفترة', cells: [giv(cap0)] },
          { label: 'صافي الدخل', cells: [inp(ni)] },
          { label: 'المسحوبات', cells: [giv(dw)] },
          { label: 'رأس المال آخر الفترة', emphasis: true, cells: [inp(cap0 + ni - dw)] },
        ],
        explain: 'رأس المال الختامي = الافتتاحي + صافي الدخل − المسحوبات.',
      },
    ],
  };
}

export function buildBank(seed: number): PracticeCase {
  const r = createRng(seed);
  const cb = r.step(20000, 60000, 1000);
  const dt = r.step(2000, 6000, 500);
  const oc = r.step(1000, 4000, 500);
  const sc = r.step(50, 150, 10);
  const nsf = r.step(500, 2000, 100);
  const ie = r.step(30, 120, 10);
  const nc = r.step(2000, 5000, 500);
  const adj = cb + ie + nc - sc - nsf;
  const bs = adj - dt + oc;
  return {
    id: 'a1-bank',
    seed,
    unit: 1,
    title: 'مذكرة تسوية البنك',
    scenario: [
      `رصيد كشف البنك ${f(bs)} ورصيد حساب البنك في الدفاتر ${f(cb)}.`,
      `إيداعات في الطريق ${f(dt)} · شيكات معلقة (لم تُصرف) ${f(oc)}.`,
      `رسوم خدمات بنكية ${f(sc)} · شيك عميل مرتجع (NSF) ${f(nsf)} · فوائد دائنة من البنك ${f(ie)} · ورقة قبض حصّلها البنك لحساب المنشأة ${f(nc)}.`,
    ],
    steps: [
      {
        kind: 'table',
        id: 'bank-side',
        title: 'جانب كشف البنك',
        cols: ['المبلغ'],
        rows: [
          { label: 'رصيد كشف البنك', cells: [giv(bs)] },
          { label: '+ إيداعات في الطريق', cells: [giv(dt)] },
          { label: '− شيكات معلقة', cells: [giv(oc)] },
          { label: 'الرصيد الصحيح حسب البنك', emphasis: true, cells: [inp(adj)] },
        ],
        explain: 'بنود التوقيت (إيداعات في الطريق وشيكات معلقة) تعدّل رصيد البنك فقط ولا تحتاج قيوداً.',
      },
      {
        kind: 'table',
        id: 'book-side',
        title: 'جانب دفاتر المنشأة',
        cols: ['المبلغ'],
        rows: [
          { label: 'رصيد الدفاتر', cells: [giv(cb)] },
          { label: '+ فوائد دائنة', cells: [giv(ie)] },
          { label: '+ ورقة قبض حصّلها البنك', cells: [giv(nc)] },
          { label: '− رسوم خدمات بنكية', cells: [giv(sc)] },
          { label: '− شيك مرتجع NSF', cells: [giv(nsf)] },
          { label: 'الرصيد الصحيح حسب الدفاتر', emphasis: true, cells: [inp(adj)] },
        ],
        explain: 'الرصيدان الصحيحان يجب أن يتطابقا؛ وبنود الدفاتر هي التي تحتاج قيود تسوية.',
      },
      jr('j1', 1, 'سجّل قيد الرسوم البنكية.', [D('bank_charges', sc), Cr('bank', sc)], 'الرسوم مصروف ينقص رصيد البنك.'),
      jr('j2', 2, 'سجّل قيد الشيك المرتجع (NSF).', [D('ar', nsf), Cr('bank', nsf)], 'الشيك المرتجع يعيد الذمة على العميل وينقص البنك.'),
      jr(
        'j3',
        3,
        'سجّل قيد الفوائد وتحصيل ورقة القبض.',
        [D('bank', ie + nc), Cr('int_rev', ie), Cr('notes_rec', nc)],
        'يزيد البنك بمجموع المبلغين: إيراد فوائد، وتنخفض أوراق القبض.'
      ),
    ],
  };
}

export function buildReceivables(seed: number): PracticeCase {
  const r = createRng(seed);
  const ao = r.step(1000, 3000, 500);
  const w = r.step(1000, 2500, 500);
  const rec = r.step(200, 800, 100);
  const arEnd = r.step(120000, 200000, 10000);
  const p = r.pick([3, 4, 5]);
  const pre = ao - w + rec;
  const need = (arEnd * p) / 100;
  const bad = need - pre;
  return {
    id: 'a1-receivables',
    seed,
    unit: 1,
    title: 'المدينون ومخصص الديون المشكوك فيها',
    scenario: [
      `رصيد «مخصص الديون المشكوك فيها» أول السنة ${f(ao)} (دائن). رصيد المدينين في نهاية السنة ${f(arEnd)}.`,
      `قررت المنشأة تقدير المخصص بنسبة ${p}% من رصيد المدينين (طريقة الميزانية).`,
    ],
    steps: [
      jr('j1', 1, `شُطب عميل معدوم بمبلغ ${f(w)} (طريقة المخصص).`, [D('allowance', w), Cr('ar', w)], 'الشطب يُسجَّل على المخصص لا على المصروف، والأثر على صافي المدينين صفر.'),
      jr('j2', 2, `استردّت المنشأة عميلاً شُطب سابقاً: أعيدت ذمته بمبلغ ${f(rec)}.`, [D('ar', rec), Cr('allowance', rec)], 'الاسترداد خطوتان: عكس الشطب أولاً.'),
      jr('j3', 3, `ثم حصّلت المنشأة المبلغ ${f(rec)} نقداً من العميل نفسه.`, [D('cash', rec), Cr('ar', rec)], 'الخطوة الثانية: التحصيل الاعتيادي.'),
      {
        kind: 'table',
        id: 'allow',
        title: 'احتساب مصروف الديون',
        cols: ['المبلغ'],
        rows: [
          { label: 'رصيد المخصص أول السنة (دائن)', cells: [giv(ao)] },
          { label: '− ديون شُطبت', cells: [giv(w)] },
          { label: '+ مبالغ أُعيدت للمخصص (استرداد)', cells: [giv(rec)] },
          { label: 'رصيد المخصص قبل التسوية', cells: [inp(pre)] },
          { label: `المخصص المطلوب (${p}% × ${f(arEnd)})`, cells: [inp(need)] },
          { label: 'مصروف الديون المشكوك فيها للسنة', emphasis: true, cells: [inp(bad)] },
        ],
        explain: 'المصروف = المخصص المطلوب − الرصيد الحالي للمخصص (إذا كان الرصيد دائناً).',
      },
      jr('j4', 4, 'سجّل قيد التسوية لمصروف الديون المشكوك فيها.', [D('bad_debt_exp', bad), Cr('allowance', bad)], 'يزيد المخصص ليبلغ الرصيد المطلوب.'),
    ],
  };
}

export function buildDepreciation(seed: number): PracticeCase {
  const r = createRng(seed);
  const c = r.step(50000, 120000, 10000);
  const sv = round2(c * 0.1);
  const sl = round2((c - sv) / 5);
  const rate = r.pick([0.5, 0.9, 1.2, 1.5, 1.8, 2]);
  const hours = Math.round((c - sv) / rate);
  const u1 = r.step(3000, 9000, 1000);
  const d1 = round2(c * 0.4);
  const bv1 = round2(c - d1);
  const d2 = round2(bv1 * 0.4);
  const bv2 = round2(bv1 - d2);
  const d3 = round2(bv2 * 0.4);
  const bv3 = round2(bv2 - d3);
  return {
    id: 'a1-depreciation',
    seed,
    unit: 1,
    title: 'إهلاك الأصول الثابتة (3 طرق)',
    scenario: [
      `آلة تكلفتها ${f(c)} وقيمتها التخريدية ${f(sv)} وعمرها الإنتاجي 5 سنوات أو ${f(hours)} ساعة تشغيل.`,
      `ساعات التشغيل الفعلية في السنة الأولى ${f(u1)} ساعة.`,
    ],
    steps: [
      {
        kind: 'table',
        id: 'dep-1',
        title: 'القسط الثابت وساعات التشغيل',
        cols: ['المبلغ'],
        rows: [
          { label: 'القسط الثابت: إهلاك السنة', cells: [inp(sl)] },
          { label: 'ساعات التشغيل: معدل الإهلاك للساعة', cells: [inp(round2(rate), 0.005)] },
          { label: 'ساعات التشغيل: إهلاك السنة الأولى', emphasis: true, cells: [inp(round2(rate * u1))] },
        ],
        explain: 'القسط الثابت = (التكلفة − الخردة) ÷ العمر؛ معدل الساعة = (التكلفة − الخردة) ÷ مجموع الساعات.',
      },
      {
        kind: 'table',
        id: 'dep-2',
        title: 'القسط المتناقص المضاعف (معدل 40%)',
        note: 'يُطبّق المعدل 40% على القيمة الدفترية أول كل سنة، دون طرح الخردة في الحساب.',
        cols: ['مصروف الإهلاك', 'مجمع الإهلاك', 'القيمة الدفترية'],
        rows: [
          { label: 'السنة 1', cells: [inp(d1), inp(d1), inp(bv1)] },
          { label: 'السنة 2', cells: [inp(d2), inp(d1 + d2), inp(bv2)] },
          { label: 'السنة 3', cells: [inp(d3), inp(d1 + d2 + d3), inp(bv3)] },
        ],
        explain: 'معدل القسط المتناقص المضاعف = 2 ÷ العمر = 40%، ويُطبق على القيمة الدفترية المتبقية.',
      },
      jr('j1', 1, 'سجّل قيد إهلاك السنة الأولى بطريقة القسط الثابت.', [D('dep_exp', sl), Cr('acc_dep', sl)], 'مصروف إهلاك مدين، ومجمع إهلاك دائن (حساب مقابل للأصل).'),
    ],
  };
}

type Layer = { u: number; p: number };

function takeLatest(layers: Layer[], units: number): number {
  let left = units;
  let v = 0;
  for (let i = layers.length - 1; i >= 0 && left > 0; i--) {
    const t = Math.min(left, layers[i].u);
    v += t * layers[i].p;
    left -= t;
  }
  return v;
}
function takeEarliest(layers: Layer[], units: number): number {
  let left = units;
  let v = 0;
  for (let i = 0; i < layers.length && left > 0; i++) {
    const t = Math.min(left, layers[i].u);
    v += t * layers[i].p;
    left -= t;
  }
  return v;
}

export function buildInventory(seed: number): PracticeCase {
  const r = createRng(seed);
  const u0 = r.step(100, 200, 50);
  const u1 = r.step(200, 400, 50);
  const u2 = r.step(100, 300, 50);
  const p0 = r.step(10, 20, 1);
  const p1 = p0 + r.step(1, 3, 1);
  const p2 = p1 + r.step(1, 3, 1);
  const layers: Layer[] = [
    { u: u0, p: p0 },
    { u: u1, p: p1 },
    { u: u2, p: p2 },
  ];
  const total = u0 + u1 + u2;
  const sold = r.step(300, total - 100, 50);
  const end = total - sold;
  const totalCost = u0 * p0 + u1 * p1 + u2 * p2;
  const sp = p2 + r.step(6, 10, 1);
  const rev = sold * sp;

  const fifoEnd = takeLatest(layers, end);
  const lifoEnd = takeEarliest(layers, end);
  const avg = round2(totalCost / total);
  const avgEnd = round2(end * avg);
  const cell = (endV: number) => [inp(endV, 1), inp(totalCost - endV, 1), inp(rev - (totalCost - endV), 1)];
  return {
    id: 'a1-inventory',
    seed,
    unit: 1,
    title: 'تسعير المخزون: FIFO والمتوسط وLIFO',
    scenario: [
      `مخزون أول المدة ${f(u0)} وحدة بسعر ${f(p0)}، ومشتريات أولى ${f(u1)} وحدة بسعر ${f(p1)}، ومشتريات ثانية ${f(u2)} وحدة بسعر ${f(p2)}.`,
      `بيعت ${f(sold)} وحدة بسعر ${f(sp)} للوحدة (المخزون الدوري). المخزون الباقي ${f(end)} وحدة.`,
    ],
    steps: [
      {
        kind: 'table',
        id: 'inv',
        title: 'قارن الطرق الثلاث',
        note: 'قرّب متوسط التكلفة إلى منزلتين عشريتين. المخزون في FIFO من أحدث الدفعات، وفي LIFO من أقدمها.',
        cols: ['FIFO', 'المتوسط المرجح', 'LIFO'],
        rows: [
          { label: 'متوسط تكلفة الوحدة', cells: [giv('—'), inp(avg, 0.01), giv('—')] },
          {
            label: 'مخزون آخر المدة',
            cells: [cell(fifoEnd)[0], cell(avgEnd)[0], cell(lifoEnd)[0]],
          },
          {
            label: 'تكلفة البضاعة المباعة',
            cells: [cell(fifoEnd)[1], cell(avgEnd)[1], cell(lifoEnd)[1]],
          },
          {
            label: 'مجمل الربح',
            emphasis: true,
            cells: [cell(fifoEnd)[2], cell(avgEnd)[2], cell(lifoEnd)[2]],
          },
        ],
        explain:
          'مع ارتفاع الأسعار: FIFO يعطي أعلى مخزون وأعلى ربح، وLIFO العكس، والمتوسط بينهما. ملاحظة: IAS 2 لا يجيز LIFO.',
      },
    ],
  };
}

export function buildPetty(seed: number): PracticeCase {
  const r = createRng(seed);
  const fund = r.step(500, 1500, 100);
  const a = r.step(30, 120, 10);
  const b = r.step(40, 150, 10);
  const c = r.step(50, 200, 10);
  const sh = r.pick([0, 10, 20]);
  const vouchers = a + b + c;
  const hand = fund - vouchers - sh;
  const rep: ExpLine[] = [D('postage_exp', a), D('transport_exp', b), D('supplies_exp', c)];
  if (sh > 0) rep.push(D('cash_short', sh));
  rep.push(Cr('cash', vouchers + sh));
  return {
    id: 'a1-petty',
    seed,
    unit: 1,
    title: 'صندوق المصاريف النثرية (العهدة الثابتة)',
    scenario: [
      `أُنشئ صندوق مصاريف نثرية بمبلغ ${f(fund)}. عند الجرد: النقد الموجود ${f(hand)}، وسندات الصرف: بريد ${f(a)}، مواصلات ${f(b)}، لوازم ${f(c)}.`,
    ],
    steps: [
      jr('j1', 1, `سجّل قيد إنشاء الصندوق بمبلغ ${f(fund)} بشيك من النقدية.`, [D('petty_cash', fund), Cr('cash', fund)], 'يُسجَّل الصندوق أصلاً بمبلغ العهدة ويبقى ثابتاً.'),
      {
        kind: 'table',
        id: 'count',
        title: 'حصر الصندوق',
        cols: ['المبلغ'],
        rows: [
          { label: 'مجموع سندات الصرف', cells: [inp(vouchers)] },
          { label: 'النقد الموجود', cells: [giv(hand)] },
          { label: 'مجموع (سندات + نقد)', cells: [inp(vouchers + hand)] },
          { label: 'العجز (العهدة − المجموع)', emphasis: true, cells: [inp(fund - vouchers - hand)] },
        ],
        explain: 'إذا قلّ المجموع عن مبلغ العهدة فالفرق عجز يُحمَّل لحساب عجز وزيادة النقدية.',
      },
      jr('j2', 2, 'سجّل قيد تغذية الصندوق لإعادته إلى مبلغ العهدة.', rep, 'التغذية تُحمّل المصروفات (وأي عجز) وتُخفض النقدية؛ حساب الصندوق نفسه لا يتحرك.'),
    ],
  };
}
