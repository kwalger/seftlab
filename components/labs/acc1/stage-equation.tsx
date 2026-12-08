'use client';

import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { fmt, fmtSigned, parseAmount } from '@/lib/labs/acc1/accounts';
import { EQ_CASES, KEYWORDS, type EqCase, type EqRow } from '@/lib/labs/acc1/content';
import { gradeEquationRow, isMinusColumn, normalizeCell, rowSides, SRC_KEYS, type EqBlock } from '@/lib/labs/acc1/grading';
import { countDone, key, useAcc1Store, useItem } from '@/lib/labs/acc1/store';
import { AmountInput, CheckBar, FieldsForm, Note, Panel, Right, SourceTag, Wrong } from './ui';

const BLOCK_TITLE: Record<'asset' | 'liability' | 'equity', string> = {
  asset: 'الأصول',
  liability: 'الالتزامات',
  equity: 'حقوق الملكية',
};
const blockOf = (b: EqBlock): 'asset' | 'liability' | 'equity' =>
  b === 'asset' ? 'asset' : b === 'liability' ? 'liability' : 'equity';

export function KeywordsPanel() {
  return (
    <Panel className="bg-[#FFFBEB] dark:bg-[#1E1607]">
      <h4 className="flex items-center gap-1.5 text-sm font-bold text-[#92400E] dark:text-[#FBBF24]">
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        مفاتيح الكلمات
      </h4>
      <ul className="mt-2 space-y-1.5 text-xs leading-relaxed">
        {KEYWORDS.map((k) => (
          <li key={k.wordAr} className="flex gap-2">
            <span className="shrink-0 font-bold text-[#0A1630] dark:text-white">{k.wordAr}</span>
            <span className="text-[#78350F] dark:text-[#FDE68A]">= {k.accountAr}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] leading-relaxed text-[#92400E] dark:text-[#FBBF24]">
        المصروفات والإيرادات والمسحوبات بتأثر على رأس المال: الإيرادات بتزيده، والمصروفات والمسحوبات بتنقصه.
      </p>
      <div className="mt-2">
        <SourceTag>{SRC_KEYS}</SourceTag>
      </div>
    </Panel>
  );
}

function caseKeys(c: EqCase) {
  return [...c.rows.map((r) => key.eqRow(c.id, r.id)), ...c.statements.map((s) => key.eqStatement(c.id, s.id))];
}

export function EquationStage() {
  const items = useAcc1Store((s) => s.items);
  const [caseId, setCaseId] = useState(EQ_CASES[0].id);
  const c = EQ_CASES.find((x) => x.id === caseId)!;
  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="التطبيقات" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {EQ_CASES.map((x, i) => {
          const keys = caseKeys(x);
          const done = countDone(items, keys);
          return (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={x.id === caseId}
              onClick={() => setCaseId(x.id)}
              className={cn(
                'rounded-[16px] border p-3 text-start transition-colors',
                x.id === caseId
                  ? 'border-[#2F6BFF] bg-[#EEF4FF] dark:bg-[#0F1E3E]'
                  : 'border-[#E2E8F0] bg-white hover:border-[#2F6BFF]/50 dark:border-[#1E325C] dark:bg-[#0A1630]'
              )}
            >
              <span className="text-[11px] font-bold text-[#2F6BFF]">التطبيق {i + 1}</span>
              <span className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-[#0A1630] dark:text-white">
                {x.titleAr}
                {done === keys.length && <CheckCircle2 className="h-4 w-4 text-[#059669]" aria-label="مكتمل" />}
              </span>
              <span className="mt-0.5 block text-[11px] text-[#64748B] dark:text-[#94A3B8]">{x.subtitleAr}</span>
            </button>
          );
        })}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <CaseView key={c.id} c={c} />
        <div className="lg:sticky lg:top-24 lg:self-start">
          <KeywordsPanel />
        </div>
      </div>
    </div>
  );
}

function CaseView({ c }: { c: EqCase }) {
  const items = useAcc1Store((s) => s.items);
  const rowsDone = c.rows.filter((r) => items[key.eqRow(c.id, r.id)]?.done);
  const nextRow = c.rows.find((r) => !items[key.eqRow(c.id, r.id)]?.done);
  const nextStatement = c.statements.find((s) => !items[key.eqStatement(c.id, s.id)]?.done);
  const [viewStatement, setViewStatement] = useState<string | null>(null);
  // a solved row stays on screen with its explanation until the student moves on
  const [pinnedRow, setPinnedRow] = useState<string | null>(null);
  const shownRow = (pinnedRow && c.rows.find((r) => r.id === pinnedRow)) || nextRow;
  const allRows = !nextRow;
  const shownStatement = viewStatement ?? nextStatement?.id ?? c.statements[c.statements.length - 1].id;

  return (
    <div className="min-w-0 space-y-4">
      <Panel>
        <h3 className="text-lg font-bold text-[#0A1630] dark:text-white">{c.titleAr}</h3>
        <p className="mt-1 text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">{c.introAr}</p>
        <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
          المطلوب: 1) تحليل العمليات وفق معادلة الميزانية 2) إعداد القوائم المالية الثلاث.
        </p>
      </Panel>

      <EquationTable c={c} rows={rowsDone} showBalances={allRows} />

      {shownRow && (
        <RowWorksheet
          key={shownRow.id}
          c={c}
          row={shownRow}
          index={c.rows.indexOf(shownRow)}
          onSolved={() => setPinnedRow(shownRow.id)}
          onNext={() => setPinnedRow(null)}
          isLast={!nextRow}
        />
      )}

      {allRows && (
        <Panel>
          <div role="tablist" aria-label="القوائم المالية" className="mb-4 flex flex-wrap gap-2">
            {c.statements.map((s, i) => {
              const done = !!items[key.eqStatement(c.id, s.id)]?.done;
              const prevDone = i === 0 || !!items[key.eqStatement(c.id, c.statements[i - 1].id)]?.done;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={shownStatement === s.id}
                  disabled={!prevDone}
                  onClick={() => setViewStatement(s.id)}
                  className={cn(
                    'inline-flex min-h-[40px] items-center gap-1 rounded-full px-3.5 text-xs font-bold',
                    shownStatement === s.id
                      ? 'bg-[#0A1630] text-white dark:bg-[#2F6BFF]'
                      : 'bg-[#F1F5F9] text-[#475569] disabled:opacity-50 dark:bg-[#0F1E3E] dark:text-[#CBD5E1]'
                  )}
                >
                  {!prevDone && <Lock className="h-3 w-3" aria-hidden="true" />}
                  {done && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
                  {['قائمة الدخل', 'حقوق الملكية', 'المركز المالي'][i]}
                </button>
              );
            })}
          </div>
          {c.statements
            .filter((s) => s.id === shownStatement)
            .map((s, _i, arr) => {
              const idx = c.statements.indexOf(arr[0]);
              const next = c.statements[idx + 1];
              return (
                <FieldsForm
                  key={s.id}
                  itemKey={key.eqStatement(c.id, s.id)}
                  title={s.titleAr}
                  fields={s.fields}
                  intro={
                    s.id === 'is' ? (
                      <div className="mt-2">
                        <Note>ملاحظة الدكتور: المصاريف بتتفصّل بالقائمة، ممنوع نكتب مجموعها كامل برقم واحد.</Note>
                      </div>
                    ) : undefined
                  }
                  onNext={next ? () => setViewStatement(next.id) : undefined}
                />
              );
            })}
          {c.notesAr?.map((n) => (
            <div key={n} className="mt-3">
              <Note>{n}</Note>
            </div>
          ))}
        </Panel>
      )}
    </div>
  );
}

function EquationTable({ c, rows, showBalances }: { c: EqCase; rows: EqRow[]; showBalances: boolean }) {
  const totals: Record<string, number> = {};
  for (const r of rows) for (const col of c.columns) totals[col.id] = (totals[col.id] ?? 0) + normalizeCell(col, r.changes[col.id] ?? 0);
  const { assets, claims } = rowSides(c.columns, totals);
  const blocks = (['asset', 'liability', 'equity'] as const).map((b) => ({
    b,
    span: c.columns.filter((x) => blockOf(x.block) === b).length,
  }));
  return (
    <Panel className="p-0 sm:p-0">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-center text-xs">
          <thead>
            <tr className="bg-[#F8FAFC] text-[#0A1630] dark:bg-[#070D1F] dark:text-white">
              <th className="border-b border-[#E2E8F0] p-2 dark:border-[#1E325C]" rowSpan={2}>
                الرقم
              </th>
              {blocks.map((x, i) => (
                <th key={x.b} colSpan={x.span} className="border-b border-s border-[#E2E8F0] p-2 font-bold dark:border-[#1E325C]">
                  {BLOCK_TITLE[x.b]} {i === 0 && <span className="text-[#2F6BFF]">=</span>}
                </th>
              ))}
            </tr>
            <tr className="text-[#475569] dark:text-[#CBD5E1]">
              {c.columns.map((col) => (
                <th key={col.id} className="border-b border-s border-[#E2E8F0] p-1.5 font-semibold dark:border-[#1E325C]">
                  {col.labelAr}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={c.columns.length + 1} className="p-4 text-[#94A3B8]">
                  كل عملية بتحللها صح بتنضاف هون.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-[#F1F5F9] dark:border-[#13254A]">
                <td className="p-1.5 font-bold text-[#0A1630] dark:text-white">{r.labelAr}</td>
                {c.columns.map((col) => {
                  const v = r.changes[col.id];
                  return (
                    <td key={col.id} className="font-tabular border-s border-[#F1F5F9] p-1.5 dark:border-[#13254A]">
                      {v ? <bdi dir="ltr">{fmtSigned(normalizeCell(col, v))}</bdi> : ''}
                    </td>
                  );
                })}
              </tr>
            ))}
            {showBalances && (
              <>
                <tr className="bg-[#EEF4FF] font-bold dark:bg-[#0F1E3E]">
                  <td className="p-1.5">الأرصدة</td>
                  {c.columns.map((col) => (
                    <td key={col.id} className="font-tabular border-s border-[#E2E8F0] p-1.5 dark:border-[#1E325C]">
                      <bdi dir="ltr">{totals[col.id] ? (isMinusColumn(col) ? fmtSigned(totals[col.id]) : fmt(totals[col.id])) : 'صفر'}</bdi>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td colSpan={c.columns.length + 1} className="p-2.5">
                    <span className={cn('font-bold', assets === claims ? 'text-[#047857] dark:text-[#34D399]' : 'text-[#B91C1C]')}>
                      مجموع الأصول <bdi className="font-tabular">{fmt(assets)}</bdi> = مجموع الالتزامات وحقوق الملكية{' '}
                      <bdi className="font-tabular">{fmt(claims)}</bdi> {assets === claims ? '✓' : '✗'}
                    </span>
                  </td>
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

function RowWorksheet({
  c,
  row,
  index,
  onSolved,
  onNext,
  isLast,
}: {
  c: EqCase;
  row: EqRow;
  index: number;
  onSolved: () => void;
  onNext: () => void;
  isLast: boolean;
}) {
  const itemKey = key.eqRow(c.id, row.id);
  const item = useItem(itemKey);
  const attempt = useAcc1Store((s) => s.attempt);
  const revealItem = useAcc1Store((s) => s.reveal);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [wrongCols, setWrongCols] = useState<string[]>([]);
  const [messages, setMessages] = useState<string[]>([]);

  const parsed: Record<string, number | null> = {};
  for (const col of c.columns) {
    const raw = (draft[col.id] ?? '').trim();
    parsed[col.id] = raw === '' ? 0 : parseAmount(raw);
  }
  const live = rowSides(
    c.columns,
    Object.fromEntries(c.columns.map((col) => [col.id, normalizeCell(col, parsed[col.id] ?? 0)]))
  );

  const check = () => {
    const fb = gradeEquationRow(c.columns, parsed, row.changes, item.tries >= 1);
    setWrongCols(fb.wrongCols);
    setMessages(fb.messages);
    attempt(itemKey, fb.correct);
    if (fb.correct) onSolved();
  };
  const reveal = () => {
    revealItem(itemKey);
    onSolved();
  };

  return (
    <Panel>
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-bold text-[#2F6BFF]">
          {row.labelAr === 'الاستثمار' ? 'الاستثمار' : `العملية ${row.labelAr}`} · <bdi className="font-tabular">{index + 1}</bdi> من{' '}
          <bdi className="font-tabular">{c.rows.length}</bdi>
        </span>
      </div>
      <p className="mt-3 text-base font-semibold leading-[1.9] text-[#0A1630] dark:text-white">{row.textAr}</p>
      <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
        اكتب التغير بكل عمود متأثر مع الإشارة (مثل 600+ أو 200-)، والأعمدة اللي ما تأثرت اتركها فاضية.
      </p>
      <div className="mt-3 space-y-3">
        {(['asset', 'liability', 'equity'] as const).map((b) => (
          <fieldset key={b} className="rounded-[14px] border border-[#E2E8F0] p-2.5 dark:border-[#1E325C]">
            <legend className="px-1 text-xs font-bold text-[#0A1630] dark:text-white">{BLOCK_TITLE[b]}</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {c.columns
                .filter((col) => blockOf(col.block) === b)
                .map((col) => (
                  <label key={col.id} className="block">
                    <span className="mb-1 block truncate text-[11px] font-semibold text-[#475569] dark:text-[#CBD5E1]">{col.labelAr}</span>
                    <AmountInput
                      label={col.labelAr}
                      value={draft[col.id] ?? ''}
                      disabled={item.done}
                      invalid={wrongCols.includes(col.id)}
                      onChange={(v) => {
                        setDraft((d) => ({ ...d, [col.id]: v }));
                        setWrongCols((w) => w.filter((x) => x !== col.id));
                        setMessages([]);
                      }}
                    />
                  </label>
                ))}
            </div>
          </fieldset>
        ))}
      </div>
      <p
        className={cn(
          'mt-3 rounded-[12px] px-3 py-2 text-center text-xs font-bold',
          live.assets === live.claims && live.assets !== 0
            ? 'bg-[#F0FDF4] text-[#047857] dark:bg-[#071F18] dark:text-[#34D399]'
            : 'bg-[#F8FAFC] text-[#475569] dark:bg-[#070D1F] dark:text-[#CBD5E1]'
        )}
      >
        تغير الأصول <bdi dir="ltr" className="font-tabular">{fmtSigned(live.assets)}</bdi> · تغير الالتزامات وحقوق الملكية{' '}
        <bdi dir="ltr" className="font-tabular">{fmtSigned(live.claims)}</bdi>
      </p>
      {!item.done && <Wrong messages={messages} />}
      {item.done && <Right title={item.revealed ? 'هذا هو الحل، وانضاف للجدول' : 'صح، وانضاف للجدول'}>{row.explainAr}</Right>}
      <CheckBar
        done={item.done}
        tries={item.tries}
        onCheck={check}
        onReveal={reveal}
        onNext={onNext}
        nextLabel={isLast ? 'على القوائم المالية' : 'العملية التالية'}
      />
    </Panel>
  );
}
