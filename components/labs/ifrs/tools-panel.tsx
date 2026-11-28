'use client';

import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import * as eng from '@/lib/labs/ifrs/engine';
import { parseNumber } from '@/lib/labs/ifrs/grading';

export type ToolId = 'depreciation' | 'inventory' | 'lease' | 'cvp' | 'ecl';

export const TOOLS: { id: ToolId; title: string; standard: string }[] = [
  { id: 'depreciation', title: 'جدول الإهلاك', standard: 'IAS 16' },
  { id: 'inventory', title: 'تكلفة المخزون FIFO / متوسط', standard: 'IAS 2' },
  { id: 'lease', title: 'جدول التزام الإيجار', standard: 'IFRS 16' },
  { id: 'ecl', title: 'مصفوفة الخسائر الائتمانية', standard: 'IFRS 9' },
  { id: 'cvp', title: 'نقطة التعادل', standard: 'CVP' },
];

const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });

function Num({
  label,
  value,
  onChange,
  suffix,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-[#526077] dark:text-[#94A3B8]">{label}</span>
      <div className="flex items-center gap-2">
        <Input
          inputMode="decimal"
          dir="ltr"
          className="text-left font-tabular"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {suffix && <span className="shrink-0 text-xs text-[#526077] dark:text-[#94A3B8]">{suffix}</span>}
      </div>
    </label>
  );
}

function ResultTable({ headers, rows }: { headers: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-[12px] border border-[#E3E8F0] dark:border-[#1E325C]">
      <table className="w-full min-w-[360px] border-collapse text-sm">
        <thead className="bg-[#F1F4F9] dark:bg-[#0A1630]">
          <tr>
            {headers.map((h) => (
              <th key={h} className="px-3 py-2 text-start font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-[#E3E8F0] dark:border-[#1E325C]">
              {r.map((c, j) => (
                <td key={j} className="font-tabular px-3 py-2">
                  {typeof c === 'number' ? fmt(c) : c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[12px] border border-[#E3E8F0] bg-[#F1F4F9] p-3 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <p className="text-xs text-[#526077] dark:text-[#94A3B8]">{label}</p>
      <p className="font-tabular mt-1 text-lg font-bold">{value}</p>
    </div>
  );
}

const n = (s: string, fallback = 0) => parseNumber(s) ?? fallback;

/* ---------- الإهلاك ---------- */
function DepreciationTool() {
  const [cost, setCost] = useState('50000');
  const [residual, setResidual] = useState('5000');
  const [life, setLife] = useState('5');
  const [method, setMethod] = useState<'sl' | 'ddb'>('sl');

  const rows = useMemo(() => {
    const c = n(cost);
    const r = n(residual);
    const l = Math.round(n(life));
    if (c <= 0 || l < 1 || l > 50 || r < 0 || r >= c) return null;
    return method === 'sl'
      ? eng.straightLineSchedule(c, r, l)
      : eng.decliningBalanceSchedule(c, r, l, 2 / l);
  }, [cost, residual, life, method]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Num label="التكلفة" value={cost} onChange={setCost} />
        <Num label="القيمة التخريدية" value={residual} onChange={setResidual} />
        <Num label="العمر الإنتاجي" value={life} onChange={setLife} suffix="سنة" />
      </div>
      <div role="radiogroup" className="flex gap-2">
        {(
          [
            ['sl', 'القسط الثابت'],
            ['ddb', 'القسط المتناقص (ضعف المعدل)'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={method === id}
            onClick={() => setMethod(id)}
            className={cn(
              'min-h-[44px] rounded-full border px-4 text-sm',
              method === id
                ? 'border-[#2F6BFF] bg-[#2F6BFF]/10 font-semibold'
                : 'border-[#E3E8F0] dark:border-[#1E325C]'
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {rows ? (
        <ResultTable
          headers={['السنة', 'الإهلاك', 'مجمع الإهلاك', 'القيمة الدفترية']}
          rows={rows.map((r) => [r.year, r.depreciation, r.accumulated, r.carrying])}
        />
      ) : (
        <p className="text-sm text-amber-600">أدخل قيماً صحيحة (التخريدية أقل من التكلفة، والعمر بين 1 و50).</p>
      )}
    </div>
  );
}

/* ---------- المخزون ---------- */
function InventoryTool() {
  const [layers, setLayers] = useState([
    { units: '100', cost: '10' },
    { units: '200', cost: '12' },
    { units: '100', cost: '14' },
  ]);
  const [sold, setSold] = useState('250');

  const out = useMemo(() => {
    const parsed = layers.map((l) => ({ units: n(l.units), unitCost: n(l.cost) }));
    const total = parsed.reduce((s, l) => s + l.units, 0);
    const s = n(sold);
    if (s < 0 || s > total || parsed.some((p) => p.units < 0 || p.unitCost < 0)) return null;
    return { f: eng.fifo(parsed, s), wa: eng.weightedAverage(parsed, s) };
  }, [layers, sold]);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {layers.map((l, i) => (
          <div key={i} className="grid grid-cols-2 gap-3">
            <Num
              label={`الدفعة ${i + 1}: الوحدات`}
              value={l.units}
              onChange={(v) => setLayers(layers.map((x, k) => (k === i ? { ...x, units: v } : x)))}
            />
            <Num
              label="تكلفة الوحدة"
              value={l.cost}
              onChange={(v) => setLayers(layers.map((x, k) => (k === i ? { ...x, cost: v } : x)))}
            />
          </div>
        ))}
      </div>
      <Num label="الوحدات المباعة" value={sold} onChange={setSold} />
      {out ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="تكلفة المبيعات FIFO" value={fmt(out.f.cogs)} />
          <Stat label="مخزون آخر المدة FIFO" value={fmt(out.f.endingValue)} />
          <Stat label="تكلفة المبيعات (متوسط)" value={fmt(out.wa.cogs)} />
          <Stat label="تكلفة الوحدة (متوسط)" value={fmt(out.wa.unitCost)} />
        </div>
      ) : (
        <p className="text-sm text-amber-600">الوحدات المباعة يجب ألا تتجاوز الوحدات المتاحة.</p>
      )}
    </div>
  );
}

/* ---------- الإيجار ---------- */
function LeaseTool() {
  const [payment, setPayment] = useState('10000');
  const [rate, setRate] = useState('8');
  const [years, setYears] = useState('3');

  const data = useMemo(() => {
    const p = n(payment);
    const r = n(rate);
    const y = Math.round(n(years));
    if (p <= 0 || r < 0 || r > 100 || y < 1 || y > 30) return null;
    const sched = eng.leaseSchedule(p, r, y);
    const pv = eng.presentValueAnnuity(p, r, y);
    return { sched, pv, dep: eng.round2(pv / y) };
  }, [payment, rate, years]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <Num label="الدفعة السنوية (نهاية السنة)" value={payment} onChange={setPayment} />
        <Num label="معدل الخصم" value={rate} onChange={setRate} suffix="%" />
        <Num label="مدة العقد" value={years} onChange={setYears} suffix="سنة" />
      </div>
      {data ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="التزام الإيجار / أصل حق الاستخدام عند البدء" value={fmt(data.pv)} />
            <Stat label="إهلاك الأصل السنوي (قسط ثابت)" value={fmt(data.dep)} />
          </div>
          <ResultTable
            headers={['السنة', 'رصيد أول', 'الفائدة', 'الدفعة', 'رصيد آخر']}
            rows={data.sched.map((r) => [r.year, r.opening, r.interest, r.payment, r.closing])}
          />
        </>
      ) : (
        <p className="text-sm text-amber-600">أدخل قيماً صحيحة.</p>
      )}
    </div>
  );
}

/* ---------- ECL ---------- */
function EclTool() {
  const [rows, setRows] = useState([
    { label: '0–30 يوماً', balance: '80000', rate: '1' },
    { label: '31–60 يوماً', balance: '20000', rate: '4' },
    { label: '61–90 يوماً', balance: '10000', rate: '10' },
    { label: 'أكثر من 90 يوماً', balance: '5000', rate: '40' },
  ]);
  const [existing, setExisting] = useState('1000');

  const total = useMemo(
    () =>
      eng.eclAllowance(rows.map((r) => ({ label: r.label, balance: n(r.balance), ratePct: n(r.rate) }))),
    [rows]
  );
  const gross = rows.reduce((s, r) => s + n(r.balance), 0);
  const expense = eng.round2(total - n(existing));

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {rows.map((r, i) => (
          <div key={r.label} className="grid grid-cols-2 gap-3">
            <Num
              label={`${r.label}: الرصيد`}
              value={r.balance}
              onChange={(v) => setRows(rows.map((x, k) => (k === i ? { ...x, balance: v } : x)))}
            />
            <Num
              label="نسبة الخسارة"
              suffix="%"
              value={r.rate}
              onChange={(v) => setRows(rows.map((x, k) => (k === i ? { ...x, rate: v } : x)))}
            />
          </div>
        ))}
      </div>
      <Num label="رصيد المخصص القائم (دائن)" value={existing} onChange={setExisting} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="إجمالي الذمم" value={fmt(gross)} />
        <Stat label="المخصص المطلوب" value={fmt(total)} />
        <Stat label="صافي الذمم" value={fmt(gross - total)} />
        <Stat label={expense >= 0 ? 'مصروف الفترة' : 'عكس مخصص (إيراد)'} value={fmt(Math.abs(expense))} />
      </div>
    </div>
  );
}

/* ---------- CVP ---------- */
function CvpTool() {
  const [price, setPrice] = useState('100');
  const [vc, setVc] = useState('60');
  const [fixed, setFixed] = useState('20000');
  const [target, setTarget] = useState('8000');
  const [actual, setActual] = useState('800');

  const out = useMemo(() => {
    const p = n(price);
    const v = n(vc);
    const f = n(fixed);
    if (p <= 0 || v < 0 || v >= p || f < 0) return null;
    const base = eng.cvp(p, v, f);
    const a = n(actual);
    return {
      ...base,
      targetUnits: eng.unitsForTargetProfit(f, base.cmPerUnit, n(target)),
      mos: a > 0 ? eng.marginOfSafetyPct(a, base.breakEvenUnits) : null,
    };
  }, [price, vc, fixed, target, actual]);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Num label="سعر البيع للوحدة" value={price} onChange={setPrice} />
        <Num label="التكلفة المتغيرة للوحدة" value={vc} onChange={setVc} />
        <Num label="التكاليف الثابتة" value={fixed} onChange={setFixed} />
        <Num label="الربح المستهدف" value={target} onChange={setTarget} />
        <Num label="المبيعات الفعلية (وحدات)" value={actual} onChange={setActual} />
      </div>
      {out ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Stat label="هامش المساهمة للوحدة" value={fmt(out.cmPerUnit)} />
          <Stat label="نسبة هامش المساهمة" value={`${fmt(out.cmRatioPct)}%`} />
          <Stat label="التعادل (وحدات)" value={fmt(out.breakEvenUnits)} />
          <Stat label="التعادل (قيمة)" value={fmt(out.breakEvenRevenue)} />
          <Stat label="وحدات الربح المستهدف" value={fmt(out.targetUnits)} />
          <Stat label="هامش الأمان" value={out.mos === null ? '—' : `${fmt(out.mos)}%`} />
        </div>
      ) : (
        <p className="text-sm text-amber-600">يجب أن يكون السعر أكبر من التكلفة المتغيرة.</p>
      )}
    </div>
  );
}

export function ToolView({ id }: { id: ToolId }) {
  switch (id) {
    case 'depreciation':
      return <DepreciationTool />;
    case 'inventory':
      return <InventoryTool />;
    case 'lease':
      return <LeaseTool />;
    case 'ecl':
      return <EclTool />;
    case 'cvp':
      return <CvpTool />;
  }
}

export function ToolsPanel({ only }: { only?: ToolId[] }) {
  const list = only ? TOOLS.filter((t) => only.includes(t.id)) : TOOLS;
  const [active, setActive] = useState<ToolId>(list[0]?.id ?? 'depreciation');
  const current = list.find((t) => t.id === active) ?? list[0];
  if (!current) return null;

  return (
    <div className="space-y-4">
      {list.length > 1 && (
        <div role="tablist" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {list.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={t.id === current.id}
              onClick={() => setActive(t.id)}
              className={cn(
                'min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-sm',
                t.id === current.id
                  ? 'border-[#2F6BFF] bg-[#2F6BFF]/10 font-semibold'
                  : 'border-[#E3E8F0] dark:border-[#1E325C]'
              )}
            >
              {t.title}
            </button>
          ))}
        </div>
      )}
      <ToolView id={current.id} />
    </div>
  );
}
