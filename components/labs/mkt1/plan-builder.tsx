'use client';

import React, { useState } from 'react';
import { CheckCircle2, Printer, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  CASE_INTRO,
  PLAN_BASELINE_ORDERS,
  PLAN_BUDGET,
  PLAN_CHANNELS,
  PLAN_KPIS,
  PLAN_METRICS,
  PLAN_SEGMENTS,
  type PlanChannelId,
  type PlanKpiId,
} from '@/lib/labs/mkt1/content';
import { checkPlan, parseNumber, type PlanCheck, type PlanDraft } from '@/lib/labs/mkt1/grading';
import { PLAN_KEY, useItem, useMkt1Store } from '@/lib/labs/mkt1/store';
import { Choice, GhostButton, Note, Panel, PrimaryButton, Right } from '@/components/labs/acc1/ui';

const inputCls =
  'font-tabular h-[44px] w-full rounded-[10px] border border-[#E2E8F0] bg-white px-3 text-center text-base text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none disabled:bg-[#F8FAFC] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white';

const CHECK_TITLE: Record<PlanCheck['id'], string> = {
  goal: 'الهدف (SMART)',
  segment: 'الشريحة المستهدفة',
  price: 'السعر والهامش',
  budget: 'توزيع الميزانية',
  kpis: 'مؤشرات الأداء',
  forecast: 'التوقع مقابل الهدف',
};

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[13px] font-bold text-[#0A1630] dark:text-white">{label}</p>
      {hint && <p className="mb-2 mt-0.5 text-[11px] leading-[1.8] text-[#64748B] dark:text-[#94A3B8]">{hint}</p>}
      {children}
    </div>
  );
}

export function PlanBuilder() {
  const plan = useMkt1Store((s) => s.plan);
  const setPlan = useMkt1Store((s) => s.setPlan);
  const attempt = useMkt1Store((s) => s.attempt);
  const item = useItem(PLAN_KEY);
  const [checked, setChecked] = useState(item.done);
  const result = checkPlan(plan);
  const locked = item.done;

  // always merge into the latest saved plan, so quick successive edits never overwrite each other
  const current = () => useMkt1Store.getState().plan;
  const update = (patch: Partial<PlanDraft>) => {
    setPlan({ ...current(), ...patch });
    setChecked(false);
  };
  const setBudget = (id: PlanChannelId, v: string) => update({ budget: { ...current().budget, [id]: v } });
  const toggleKpi = (id: PlanKpiId) => {
    const kpis = current().kpis;
    update({ kpis: kpis.includes(id) ? kpis.filter((k) => k !== id) : [...kpis, id] });
  };
  const spent = PLAN_CHANNELS.reduce((t, c) => t + (parseNumber(plan.budget[c.id]) ?? 0), 0);

  return (
    <div className="space-y-4">
      <Panel>
        <h3 className="text-sm font-extrabold text-[#0A1630] dark:text-white">المهمة</h3>
        <p className="mt-1 text-[13px] leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">
          اكتب خطة تسويق شهرية لـ «{CASE_INTRO.name}» بميزانية {PLAN_BUDGET} د.أ، مبنية على كل اللي حسبته بالمراحل السابقة. النظام بيراجع
          الخطة زي ما بيراجعها مدير تسويق: الهدف، الجمهور، السعر، الميزانية، المؤشرات، وهل الأرقام فعلاً بتوصلك للهدف.
        </p>
        <Note>
          معطيات القنوات (من حملات الشهر الماضي): تكلفة الطلب CPA لكل قناة: إنستغرام 5.56 · تيك توك 7.50 · بحث جوجل 4.76 · واتساب 2.50 د.أ.
          الطلبات الحالية بدون إعلانات: {PLAN_BASELINE_ORDERS} بالشهر.
        </Note>
      </Panel>

      <Panel className="space-y-5">
        <Field label="1. الهدف" hint="هدف SMART: محدد، قابل للقياس، واقعي، ومرتبط بموعد.">
          <Choice
            label="مقياس الهدف"
            value={plan.metric}
            disabled={locked}
            options={PLAN_METRICS.map((m) => ({ value: m.id, label: m.label }))}
            onChange={(v) => update({ metric: v })}
          />
          <div className="mt-2 grid grid-cols-2 gap-2 sm:max-w-sm">
            <label className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              الرقم المستهدف بالشهر
              <input className={inputCls} inputMode="numeric" dir="ltr" disabled={locked} value={plan.target} onChange={(e) => update({ target: e.target.value })} />
            </label>
            <label className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8]">
              خلال كم شهر
              <input className={inputCls} inputMode="numeric" dir="ltr" disabled={locked} value={plan.months} onChange={(e) => update({ months: e.target.value })} />
            </label>
          </div>
        </Field>

        <Field label="2. الشريحة المستهدفة">
          <Choice
            label="الشريحة"
            value={plan.segment}
            disabled={locked}
            options={PLAN_SEGMENTS.map((s) => ({ value: s.id, label: s.label }))}
            onChange={(v) => update({ segment: v })}
          />
        </Field>

        <Field label="3. سعر الكيس (د.أ)" hint="التكلفة المتغيرة 4 د.أ. أسعار المنافسين بين 6 و9 د.أ.">
          <input className={cn(inputCls, 'sm:max-w-[10rem]')} inputMode="decimal" dir="ltr" disabled={locked} value={plan.price} onChange={(e) => update({ price: e.target.value })} />
        </Field>

        <Field label={`4. توزيع الميزانية (${PLAN_BUDGET} د.أ)`}>
          <div className="grid gap-2 sm:grid-cols-2">
            {PLAN_CHANNELS.map((c) => (
              <label key={c.id} className="flex items-center gap-2 text-[13px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
                <span className="w-40 shrink-0">{c.label}</span>
                <input className={inputCls} inputMode="decimal" dir="ltr" disabled={locked} value={plan.budget[c.id]} onChange={(e) => setBudget(c.id, e.target.value)} />
              </label>
            ))}
          </div>
          <p className={cn('mt-2 text-xs font-bold', spent === PLAN_BUDGET ? 'text-[#047857]' : 'text-[#B45309]')}>
            الموزّع: <bdi className="font-tabular">{spent}</bdi> من <bdi className="font-tabular">{PLAN_BUDGET}</bdi> د.أ
          </p>
        </Field>

        <Field label="5. مؤشرات الأداء (KPIs)" hint="اختار المؤشرات اللي رح تتابع فيها نجاح الخطة كل أسبوع.">
          <div className="flex flex-wrap gap-1.5">
            {PLAN_KPIS.map((k) => (
              <button
                key={k.id}
                type="button"
                aria-pressed={plan.kpis.includes(k.id)}
                disabled={locked}
                onClick={() => toggleKpi(k.id)}
                className={cn(
                  'min-h-[40px] rounded-[10px] border px-3 text-xs font-bold',
                  plan.kpis.includes(k.id)
                    ? 'border-[#2F6BFF] bg-[#2F6BFF] text-white'
                    : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#CBD5E1]'
                )}
              >
                {k.label}
              </button>
            ))}
          </div>
        </Field>

        <div className="rounded-[14px] bg-[#F8FAFC] p-3 dark:bg-[#070D1F]">
          <p className="text-xs font-bold text-[#0A1630] dark:text-white">التوقع المباشر</p>
          <div className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
            {[
              { label: 'طلبات من الإعلانات', value: result.forecast.paidOrders },
              { label: 'مجموع الطلبات', value: result.forecast.totalOrders },
              { label: 'إيراد الإعلانات', value: `${result.forecast.revenue} د.أ` },
              { label: 'ROAS', value: result.forecast.roas },
            ].map((x) => (
              <div key={x.label} className="rounded-[10px] bg-white p-2 dark:bg-[#0A1630]">
                <p className="font-tabular text-lg font-extrabold text-[#2F6BFF]">{x.value}</p>
                <p className="text-[10px] font-semibold text-[#64748B]">{x.label}</p>
              </div>
            ))}
          </div>
        </div>

        {!locked && (
          <PrimaryButton
            onClick={() => {
              setChecked(true);
              attempt(PLAN_KEY, checkPlan(current()).passed);
            }}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            راجع خطتي
          </PrimaryButton>
        )}
      </Panel>

      {checked && (
        <Panel>
          <h3 className="text-sm font-extrabold text-[#0A1630] dark:text-white">مراجعة مدير التسويق</h3>
          <ul className="mt-2 space-y-2">
            {result.checks.map((c) => (
              <li key={c.id} className="flex items-start gap-2 text-[13px] leading-[1.8]">
                {c.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" aria-hidden="true" />
                )}
                <span>
                  <b className="text-[#0A1630] dark:text-white">{CHECK_TITLE[c.id]}: </b>
                  <span className="text-[#334155] dark:text-[#CBD5E1]">{c.message}</span>
                </span>
              </li>
            ))}
          </ul>
          {locked && (
            <Right title="الخطة معتمدة">
              هاي خطة بتقدر تحطها بملف أعمالك وتشرحها بمقابلة عمل: هدف واضح، جمهور مختار بالأرقام، سعر مربح، وميزانية موزعة على أساس العائد.
              <div className="mt-2">
                <GhostButton onClick={() => window.print()}>
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  اطبع الخطة أو احفظها PDF
                </GhostButton>
              </div>
            </Right>
          )}
        </Panel>
      )}
    </div>
  );
}
