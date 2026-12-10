import {
  PLAN_AVG_ORDER,
  PLAN_BASELINE_ORDERS,
  PLAN_BUDGET,
  PLAN_CHANNELS,
  PLAN_KPIS,
  PLAN_UNIT_COST,
  type ChoiceTask,
  type ClassifyTask,
  type NumericTask,
  type PlanChannelId,
  type PlanKpiId,
} from './content';

/** يقبل أرقام عربية، فواصل آلاف، علامة %، وفاصلة عشرية عربية */
export function parseNumber(raw: string): number | null {
  const s = raw
    .trim()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[٫]/g, '.')
    .replace(/[,،\s%]/g, '')
    .replace(/(د\.?أ|دينار|كيس)$/u, '');
  if (!s || !/^-?\d*\.?\d+$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function gradeChoice(task: ChoiceTask, picked: string): boolean {
  return picked === task.correct;
}

/** بيرجع البنود الغلط (أو اللي ما انصنفت) */
export function gradeClassify(task: ClassifyTask, picks: Record<string, string>): { correct: boolean; wrong: string[] } {
  const wrong = task.items.filter((it) => picks[it.id] !== it.bucket).map((it) => it.id);
  return { correct: wrong.length === 0, wrong };
}

export function gradeNumeric(task: NumericTask, raw: string): { correct: boolean; parsed: number | null } {
  const parsed = parseNumber(raw);
  if (parsed === null) return { correct: false, parsed };
  return { correct: Math.abs(parsed - task.answer) <= task.tolerance + 1e-9, parsed };
}

// ------------------------------------------------------------------ plan

export interface PlanDraft {
  metric: string;
  target: string;
  months: string;
  segment: string;
  price: string;
  budget: Record<PlanChannelId, string>;
  kpis: PlanKpiId[];
}

export const EMPTY_PLAN: PlanDraft = {
  metric: '',
  target: '',
  months: '',
  segment: '',
  price: '',
  budget: { instagram: '', tiktok: '', google: '', whatsapp: '' },
  kpis: [],
};

export const WHATSAPP_CAP = 100;
export const MIN_MARGIN = 0.35;
export const MAX_PRICE = 9;

export interface PlanCheck {
  id: 'goal' | 'segment' | 'price' | 'budget' | 'kpis' | 'forecast';
  ok: boolean;
  message: string;
}

export interface PlanForecast {
  paidOrders: number;
  totalOrders: number;
  revenue: number;
  roas: number;
  margin: number | null;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function forecastPlan(plan: PlanDraft): PlanForecast {
  let paidOrders = 0;
  let spend = 0;
  for (const ch of PLAN_CHANNELS) {
    const b = parseNumber(plan.budget[ch.id]) ?? 0;
    if (b <= 0) continue;
    spend += b;
    paidOrders += b / ch.cpa;
  }
  const price = parseNumber(plan.price);
  const revenue = paidOrders * PLAN_AVG_ORDER;
  return {
    paidOrders: r1(paidOrders),
    totalOrders: Math.floor(PLAN_BASELINE_ORDERS + paidOrders),
    revenue: Math.round(revenue),
    roas: spend > 0 ? Math.round((revenue / spend) * 100) / 100 : 0,
    margin: price && price > 0 ? Math.round(((price - PLAN_UNIT_COST) / price) * 1000) / 10 : null,
  };
}

export function checkPlan(plan: PlanDraft): { checks: PlanCheck[]; passed: boolean; forecast: PlanForecast } {
  const checks: PlanCheck[] = [];
  const fc = forecastPlan(plan);

  // 1) هدف SMART
  const target = parseNumber(plan.target);
  const months = parseNumber(plan.months);
  let goal: PlanCheck = { id: 'goal', ok: true, message: 'الهدف قابل للقياس، واقعي، وإله موعد.' };
  if (plan.metric !== 'orders') {
    goal = {
      id: 'goal',
      ok: false,
      message: plan.metric
        ? 'عدد المتابعين مقياس «شكلي». صاحب العمل طالب نمو بالمبيعات، فالهدف لازم يكون بعدد الطلبات.'
        : 'اختار مقياس الهدف.',
    };
  } else if (target === null || !Number.isInteger(target)) {
    goal = { id: 'goal', ok: false, message: 'اكتب الهدف كرقم طلبات صحيح.' };
  } else if (target <= PLAN_BASELINE_ORDERS) {
    goal = { id: 'goal', ok: false, message: `الهدف لازم يكون أكثر من الوضع الحالي (${PLAN_BASELINE_ORDERS} طلب).` };
  } else if (target > PLAN_BASELINE_ORDERS * 3) {
    goal = { id: 'goal', ok: false, message: 'هدف أكبر من 3 أضعاف الوضع الحالي بميزانية 600 د.أ مش واقعي.' };
  } else if (months === null || !Number.isInteger(months) || months < 1 || months > 12) {
    goal = { id: 'goal', ok: false, message: 'حدّد مدة الهدف بالأشهر (من 1 لـ 12). هدف بدون موعد مش SMART.' };
  }
  checks.push(goal);

  // 2) الشريحة
  checks.push(
    plan.segment === 'offices'
      ? { id: 'segment', ok: true, message: 'الشريحة مختارة على أساس المصفوفة الموزونة.' }
      : {
          id: 'segment',
          ok: false,
          message: plan.segment
            ? 'بيانات المرحلة 2 بتقول إنه موظفي المكاتب أعلى نتيجة موزونة (7.2). القرار لازم يتبع التحليل.'
            : 'اختار الشريحة المستهدفة.',
        }
  );

  // 3) السعر
  const price = parseNumber(plan.price);
  const minPrice = PLAN_UNIT_COST / (1 - MIN_MARGIN);
  checks.push(
    price === null
      ? { id: 'price', ok: false, message: 'اكتب سعر الكيس.' }
      : price < minPrice
        ? {
            id: 'price',
            ok: false,
            message: `على هاد السعر الهامش ${fc.margin}%، أقل من 35%. ما بيغطي المصاريف الثابتة. أقل سعر مقبول تقريباً ${minPrice.toFixed(2)} د.أ.`,
          }
        : price > MAX_PRICE
          ? { id: 'price', ok: false, message: `أغلى من سقف السوق (${MAX_PRICE} د.أ)، رح تخسر الزبائن للمنافسين.` }
          : { id: 'price', ok: true, message: `هامش ربح ${fc.margin}% ضمن المقبول، والسعر بنطاق السوق.` }
  );

  // 4) الميزانية
  const amounts = PLAN_CHANNELS.map((c) => ({ c, v: plan.budget[c.id].trim() === '' ? 0 : parseNumber(plan.budget[c.id]) }));
  let budget: PlanCheck = { id: 'budget', ok: true, message: 'الميزانية موزعة على أساس العائد وبدون مخاطرة بقناة وحدة.' };
  const bad = amounts.find((a) => a.v === null || (a.v as number) < 0);
  const sum = amounts.reduce((t, a) => t + (a.v ?? 0), 0);
  if (bad) budget = { id: 'budget', ok: false, message: `المبلغ لـ «${bad.c.label}» مش رقم صحيح.` };
  else if (Math.abs(sum - PLAN_BUDGET) > 0.001)
    budget = { id: 'budget', ok: false, message: `مجموع الميزانية ${sum} د.أ، لازم يكون ${PLAN_BUDGET} د.أ بالضبط.` };
  else {
    const over = amounts.find((a) => (a.v ?? 0) > PLAN_BUDGET * 0.6);
    const tiktok = amounts.find((a) => a.c.id === 'tiktok')?.v ?? 0;
    const wa = amounts.find((a) => a.c.id === 'whatsapp')?.v ?? 0;
    if (over) budget = { id: 'budget', ok: false, message: `«${over.c.label}» واخذة أكثر من 60%. لو القناة وقفت أو غليت، الخطة كلها بتوقع.` };
    else if (wa > WHATSAPP_CAP)
      budget = {
        id: 'budget',
        ok: false,
        message: `قائمة الزبائن اللي وافقوا على رسائل واتساب صغيرة، وما بتستوعب أكثر من ${WHATSAPP_CAP} د.أ بالشهر.`,
      };
    else if (tiktok > PLAN_BUDGET * 0.25)
      budget = { id: 'budget', ok: false, message: 'تيك توك ROAS تبعه 1.60، الأضعف. خليه تجربة لا تزيد عن 25% من الميزانية.' };
  }
  checks.push(budget);

  // 5) مؤشرات الأداء
  const business = plan.kpis.filter((k) => PLAN_KPIS.find((x) => x.id === k)?.business);
  const vanity = plan.kpis.filter((k) => !PLAN_KPIS.find((x) => x.id === k)?.business);
  checks.push(
    vanity.length
      ? { id: 'kpis', ok: false, message: 'اللايكات والمتابعين مقاييس شكلية. لهدف مبيعات اختار مؤشرات بتقيس الطلبات والعائد.' }
      : business.length < 3
        ? { id: 'kpis', ok: false, message: 'اختار 3 مؤشرات أداء على الأقل لتتابع فيها الخطة.' }
        : { id: 'kpis', ok: true, message: 'مؤشرات أداء بتقيس المبيعات والعائد الحقيقي.' }
  );

  // 6) التوقع مقابل الهدف
  const forecastOk = goal.ok && budget.ok && target !== null && fc.totalOrders >= target && fc.roas >= 2;
  checks.push({
    id: 'forecast',
    ok: forecastOk,
    message: !(goal.ok && budget.ok)
      ? 'صحّح الهدف والميزانية أولاً لنحسب التوقع.'
      : fc.roas < 2
        ? `ROAS المتوقع ${fc.roas}، أقل من 2. حوّل الميزانية للقنوات الأعلى عائد.`
        : fc.totalOrders < (target ?? 0)
          ? `التوقع ${fc.totalOrders} طلب بالشهر، أقل من هدفك ${target}. يا بتخفّض الهدف يا بتوزّع الميزانية أذكى.`
          : `التوقع ${fc.totalOrders} طلب بالشهر بـ ROAS ${fc.roas}: الخطة بتحقق الهدف.`,
  });

  return { checks, passed: checks.every((c) => c.ok), forecast: fc };
}
