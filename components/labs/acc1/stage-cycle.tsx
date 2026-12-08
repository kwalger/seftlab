'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GROUP_ORDER, GROUP_SINGULAR, acc, accName, type Group, type Side } from '@/lib/labs/acc1/accounts';
import { buildLedger, trialByBalances, trialByTotals, type JournalTask, type LedgerAccount } from '@/lib/labs/acc1/books';
import { UFUQ, type AnalysisRow } from '@/lib/labs/acc1/content';
import { gradeAnalysis, SRC_NATURE, type AnalysisDraft, type Field } from '@/lib/labs/acc1/grading';
import { key, useAcc1Store, useItem, type ItemProgress } from '@/lib/labs/acc1/store';
import {
  AccountSelect,
  CheckBar,
  Choice,
  FieldsForm,
  JournalEntry,
  Note,
  Panel,
  Right,
  SIDE_OPTIONS,
  SourceTag,
  TAccount,
  TrialBalanceForm,
  Wrong,
} from './ui';

const LEDGER = buildLedger(UFUQ.journal);
const LEDGER_ORDERED = UFUQ.tbOrder.map((id) => LEDGER.find((r) => r.accountId === id)!);

type StepId = 'analysis' | 'journal' | 'ledger' | 'tbt' | 'tbb' | 'is' | 'eq' | 'sfp';

const STEPS: { id: StepId; label: string; keys: string[] }[] = [
  { id: 'analysis', label: 'تحليل العمليات', keys: UFUQ.analysis.map((r) => key.analysis(r.id)) },
  { id: 'journal', label: 'دفتر اليومية', keys: UFUQ.journal.map((t) => key.journal(t.id)) },
  { id: 'ledger', label: 'الترحيل والترصيد', keys: LEDGER_ORDERED.map((r) => key.ledger(r.accountId)) },
  { id: 'tbt', label: 'ميزان بالمجاميع', keys: [key.ufuqForm('tbt')] },
  { id: 'tbb', label: 'ميزان بالأرصدة', keys: [key.ufuqForm('tbb')] },
  { id: 'is', label: 'قائمة الدخل', keys: [key.ufuqForm('is')] },
  { id: 'eq', label: 'حقوق الملكية', keys: [key.ufuqForm('eq')] },
  { id: 'sfp', label: 'المركز المالي', keys: [key.ufuqForm('sfp')] },
];

const stepDone = (items: Record<string, ItemProgress>, i: number) => STEPS[i].keys.every((k) => items[k]?.done);

export function CycleStage() {
  const items = useAcc1Store((s) => s.items);
  const firstOpen = STEPS.findIndex((_, i) => !stepDone(items, i));
  const [step, setStep] = useState(firstOpen === -1 ? 0 : firstOpen);
  const go = (i: number) => {
    setStep(i);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const next = step < STEPS.length - 1 ? () => go(step + 1) : undefined;

  return (
    <div className="space-y-4">
      <Panel>
        <h3 className="text-lg font-bold text-[#0A1630] dark:text-white">{UFUQ.titleAr}</h3>
        <p className="mt-1 text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">{UFUQ.introAr}</p>
        <p className="mt-2 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
          المطلوب: تحليل العمليات، تسجيل ما يستوجب التسجيل في دفتر اليومية، الترحيل إلى الأستاذ العام، إعداد ميزان المراجعة
          بالمجاميع وبالأرصدة، ثم القوائم المالية الثلاث.
        </p>
      </Panel>

      <nav aria-label="خطوات الدورة المحاسبية" className="-mx-1 overflow-x-auto px-1 pb-1">
        <ol className="flex min-w-max gap-1.5">
          {STEPS.map((s, i) => {
            const unlocked = i === 0 || stepDone(items, i - 1);
            const done = stepDone(items, i);
            return (
              <li key={s.id}>
                <button
                  type="button"
                  disabled={!unlocked}
                  aria-current={i === step ? 'step' : undefined}
                  onClick={() => go(i)}
                  className={cn(
                    'inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-colors',
                    i === step
                      ? 'bg-[#0A1630] text-white dark:bg-[#2F6BFF]'
                      : done
                        ? 'bg-[#F0FDF4] text-[#047857] dark:bg-[#071F18] dark:text-[#34D399]'
                        : 'bg-[#F1F5F9] text-[#475569] disabled:opacity-50 dark:bg-[#0F1E3E] dark:text-[#CBD5E1]'
                  )}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> : !unlocked ? <Lock className="h-3 w-3" aria-hidden="true" /> : <bdi className="font-tabular">{i + 1}</bdi>}
                  {s.label}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {STEPS[step].id === 'analysis' && <AnalysisStep onFinished={next!} />}
      {STEPS[step].id === 'journal' && <JournalStep tasks={UFUQ.journal} keyOf={key.journal} onFinished={next!} />}
      {STEPS[step].id === 'ledger' && <LedgerStep onFinished={next!} />}
      {STEPS[step].id === 'tbt' && (
        <Panel>
          <TrialBalanceForm
            itemKey={key.ufuqForm('tbt')}
            title="ميزان المراجعة بالمجاميع"
            {...trialByTotals(LEDGER, UFUQ.tbOrder)}
            intro={<p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">لكل حساب: مجموع جانبه المدين ومجموع جانبه الدائن من الأستاذ.</p>}
            onNext={next}
          />
        </Panel>
      )}
      {STEPS[step].id === 'tbb' && (
        <Panel>
          <TrialBalanceForm
            itemKey={key.ufuqForm('tbb')}
            title="ميزان المراجعة بالأرصدة"
            {...trialByBalances(LEDGER, UFUQ.tbOrder)}
            intro={<p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">لكل حساب رصيده بس، بجانب طبيعة الرصيد.</p>}
            onNext={next}
          />
        </Panel>
      )}
      {STEPS[step].id === 'is' && (
        <Panel>
          <FieldsForm
            itemKey={key.ufuqForm('is')}
            title="قائمة الدخل عن الشهر المنتهي في 31/1/2026"
            fields={UFUQ.incomeStatement}
            intro={
              <div className="mt-2">
                <Note>المصروفات بتتفصّل كل واحد بسطر، ومجموعها بنطرحه من الإيرادات.</Note>
              </div>
            }
            onNext={next}
          />
        </Panel>
      )}
      {STEPS[step].id === 'eq' && (
        <Panel>
          <FieldsForm itemKey={key.ufuqForm('eq')} title="قائمة التغيرات في حقوق الملكية عن الشهر المنتهي في 31/1/2026" fields={UFUQ.equityStatement} onNext={next} />
        </Panel>
      )}
      {STEPS[step].id === 'sfp' && (
        <Panel>
          <FieldsForm
            itemKey={key.ufuqForm('sfp')}
            title="قائمة المركز المالي كما هي في 31/1/2026"
            fields={UFUQ.positionStatement}
            doneText="المركز المالي متوازن: الأصول 39,000 = الالتزامات وحقوق الملكية 39,000"
          />
          {UFUQ.notesAr.map((n) => (
            <div key={n} className="mt-3">
              <Note>{n}</Note>
            </div>
          ))}
        </Panel>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- step 1

function AnalysisStep({ onFinished }: { onFinished: () => void }) {
  const items = useAcc1Store((s) => s.items);
  const first = UFUQ.analysis.findIndex((r) => !items[key.analysis(r.id)]?.done);
  const [cursor, setCursor] = useState(first === -1 ? 0 : first);
  const row = UFUQ.analysis[cursor];
  const solved = UFUQ.analysis.filter((r) => items[key.analysis(r.id)]?.done);
  return (
    <div className="space-y-4">
      <AnalysisCard
        key={row.id}
        row={row}
        index={cursor}
        onNext={cursor < UFUQ.analysis.length - 1 ? () => setCursor(cursor + 1) : onFinished}
        isLast={cursor === UFUQ.analysis.length - 1}
      />
      {solved.length > 0 && (
        <Panel className="p-0 sm:p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-center text-xs">
              <thead>
                <tr className="bg-[#F8FAFC] text-[#475569] dark:bg-[#070D1F] dark:text-[#CBD5E1]">
                  {['رقم', 'الحساب الأول', 'نوعه', 'التغير', 'طبيعته', 'الحساب الثاني', 'نوعه/التغير', 'طرفه'].map((h) => (
                    <th key={h} className="p-2 font-semibold">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {solved.map((r) => {
                  if (!r.sides) {
                    return (
                      <tr key={r.id} className="border-t border-[#F1F5F9] dark:border-[#13254A]">
                        <td className="p-1.5 font-bold">{r.id}</td>
                        <td colSpan={7} className="p-1.5 font-semibold text-[#B45309]">
                          لا يوجد (ليست عملية مالية)
                        </td>
                      </tr>
                    );
                  }
                  const [x, y] = r.sides;
                  const g = (id: string) => GROUP_SINGULAR[groupOf(id)];
                  const ch = (c: 'inc' | 'dec') => (c === 'inc' ? 'زيادة' : 'نقصان');
                  return (
                    <tr key={r.id} className="border-t border-[#F1F5F9] dark:border-[#13254A]">
                      <td className="p-1.5 font-bold">{r.id}</td>
                      <td className="p-1.5">{accName(x.accountId)}</td>
                      <td className="p-1.5">{g(x.accountId)}</td>
                      <td className="p-1.5">{ch(x.change)}</td>
                      <td className="p-1.5 font-semibold text-[#2F6BFF]">{x.side === 'debit' ? 'مدين' : 'دائن'}</td>
                      <td className="p-1.5">{accName(y.accountId)}</td>
                      <td className="p-1.5">{ch(y.change)}</td>
                      <td className="p-1.5 font-semibold text-[#059669]">{y.side === 'debit' ? 'مدين' : 'دائن'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </div>
  );
}

const groupOf = (id: string): Group => acc(id).group;

const emptySide = () => ({ accountId: '', group: '' as Group | '', change: '' as 'inc' | 'dec' | '', side: '' as Side | '' });

function AnalysisCard({ row, index, onNext, isLast }: { row: AnalysisRow; index: number; onNext: () => void; isLast: boolean }) {
  const itemKey = key.analysis(row.id);
  const item = useItem(itemKey);
  const attempt = useAcc1Store((s) => s.attempt);
  const revealItem = useAcc1Store((s) => s.reveal);
  const solvedDraft = (): AnalysisDraft => ({
    isTransaction: row.sides !== null,
    sides: (row.sides ?? []).map((s) => ({ accountId: s.accountId, group: groupOf(s.accountId), change: s.change, side: s.side })),
  });
  const [draft, setDraft] = useState<AnalysisDraft>(() =>
    item.done ? solvedDraft() : { isTransaction: null, sides: [emptySide(), emptySide()] }
  );
  const [messages, setMessages] = useState<string[]>([]);

  const setSide = (i: number, patch: Partial<AnalysisDraft['sides'][number]>) => {
    setMessages([]);
    setDraft((d) => ({ ...d, sides: d.sides.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  };
  const check = () => {
    const fb = gradeAnalysis(draft, row.sides, item.tries >= 1);
    setMessages(fb.messages);
    attempt(itemKey, fb.correct);
  };
  const reveal = () => {
    setDraft(solvedDraft());
    setMessages([]);
    revealItem(itemKey);
  };

  return (
    <Panel>
      <div className="flex items-center justify-between gap-2">
        <span className="rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-bold text-[#2F6BFF]">
          العملية <bdi className="font-tabular">{index + 1}</bdi> من <bdi className="font-tabular">{UFUQ.analysis.length}</bdi>
        </span>
        <bdi className="font-tabular text-xs text-[#64748B]">{row.date}</bdi>
      </div>
      <p className="mt-3 text-base font-semibold leading-[1.9] text-[#0A1630] dark:text-white">{row.textAr}</p>

      <div className="mt-3">
        <p className="mb-1.5 text-xs font-bold text-[#0A1630] dark:text-white">هل هي عملية مالية؟</p>
        <Choice
          label="هل هي عملية مالية"
          value={draft.isTransaction === null ? '' : draft.isTransaction ? 'yes' : 'no'}
          options={[
            { value: 'yes', label: 'نعم، بتأثر على الحسابات' },
            { value: 'no', label: 'لا، ما في قيد' },
          ]}
          disabled={item.done}
          onChange={(v) => {
            setMessages([]);
            setDraft((d) => ({ ...d, isTransaction: v === 'yes' }));
          }}
        />
      </div>

      {draft.isTransaction && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {draft.sides.map((s, i) => (
            <fieldset key={i} className="space-y-2 rounded-[14px] border border-[#E2E8F0] p-3 dark:border-[#1E325C]">
              <legend className="px-1 text-xs font-bold text-[#0A1630] dark:text-white">{i === 0 ? 'الحساب الأول' : 'الحساب الثاني'}</legend>
              <AccountSelect value={s.accountId} disabled={item.done} onChange={(v) => setSide(i, { accountId: v })} />
              <Choice
                label="نوعه"
                value={s.group}
                options={GROUP_ORDER.map((g) => ({ value: g, label: GROUP_SINGULAR[g] }))}
                disabled={item.done}
                onChange={(v) => setSide(i, { group: v })}
              />
              <div className="flex flex-wrap gap-3">
                <Choice
                  label="التغير"
                  value={s.change}
                  options={[
                    { value: 'inc', label: 'زيادة' },
                    { value: 'dec', label: 'نقصان' },
                  ]}
                  disabled={item.done}
                  onChange={(v) => setSide(i, { change: v })}
                />
                <Choice label="طبيعته" value={s.side} options={SIDE_OPTIONS} disabled={item.done} onChange={(v) => setSide(i, { side: v })} />
              </div>
            </fieldset>
          ))}
        </div>
      )}

      {!item.done && <Wrong messages={messages} />}
      {!item.done && messages.length > 0 && (
        <div className="mt-2">
          <SourceTag>{SRC_NATURE}</SourceTag>
        </div>
      )}
      {item.done && (
        <Right title={item.revealed ? 'هذا هو التحليل الصحيح' : 'تحليل صحيح'}>
          {row.sides === null
            ? 'العقد لحاله مش عملية مالية: ما قدّمنا خدمة وما قبضنا ولا دفعنا، فما تغير أي حساب. الإيراد بنسجله الشهر الجاي لما نقدّم الخدمة.'
            : row.sides.map((s) => `${accName(s.accountId)}: ${s.change === 'inc' ? 'زاد' : 'نقص'} → ${s.side === 'debit' ? 'مدين' : 'دائن'}`).join(' · ')}
        </Right>
      )}
      <CheckBar done={item.done} tries={item.tries} onCheck={check} onReveal={reveal} onNext={onNext} nextLabel={isLast ? 'على دفتر اليومية' : 'العملية التالية'} />
    </Panel>
  );
}

// ---------------------------------------------------------------- step 2

export function JournalStep({
  tasks,
  keyOf,
  onFinished,
  finishLabel = 'على الترحيل',
}: {
  tasks: JournalTask[];
  keyOf: (id: string) => string;
  onFinished: () => void;
  finishLabel?: string;
}) {
  const items = useAcc1Store((s) => s.items);
  const first = tasks.findIndex((t) => !items[keyOf(t.id)]?.done);
  const [cursor, setCursor] = useState(first === -1 ? 0 : first);
  const t = tasks[cursor];
  const solved = tasks.filter((x) => items[keyOf(x.id)]?.done);
  const isLast = cursor === tasks.length - 1;
  return (
    <div className="space-y-4">
      <Panel>
        <span className="mb-3 inline-block rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-bold text-[#2F6BFF]">
          القيد <bdi className="font-tabular">{cursor + 1}</bdi> من <bdi className="font-tabular">{tasks.length}</bdi>
        </span>
        <JournalEntry
          key={t.id}
          itemKey={keyOf(t.id)}
          task={t}
          onNext={isLast ? (tasks.every((x) => items[keyOf(x.id)]?.done) ? onFinished : undefined) : () => setCursor(cursor + 1)}
        />
        {isLast && items[keyOf(t.id)]?.done && !tasks.every((x) => items[keyOf(x.id)]?.done) && (
          <p className="mt-2 text-xs text-[#B45309]">ضايل قيود ما خلصتها، ارجعلها من الجدول تحت.</p>
        )}
        {isLast && tasks.every((x) => items[keyOf(x.id)]?.done) && (
          <p className="mt-2 text-xs text-[#64748B]">«التالي» بيوديك على {finishLabel.replace('على ', '')}.</p>
        )}
      </Panel>
      <JournalBook tasks={tasks} solved={solved} onPick={(id) => setCursor(tasks.findIndex((x) => x.id === id))} keyOf={keyOf} />
    </div>
  );
}

function JournalBook({
  tasks,
  solved,
  onPick,
  keyOf,
}: {
  tasks: JournalTask[];
  solved: JournalTask[];
  onPick: (id: string) => void;
  keyOf: (id: string) => string;
}) {
  const items = useAcc1Store((s) => s.items);
  return (
    <Panel className="p-0 sm:p-0">
      <div className="flex items-center justify-between gap-2 px-4 pt-3">
        <h4 className="text-sm font-bold text-[#0A1630] dark:text-white">دفتر اليومية العامة</h4>
        <div className="flex flex-wrap gap-1">
          {tasks.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onPick(t.id)}
              aria-label={`القيد ${t.id}`}
              className={cn(
                'font-tabular h-7 min-w-7 rounded-full px-2 text-[11px] font-bold',
                items[keyOf(t.id)]?.done ? 'bg-[#F0FDF4] text-[#047857] dark:bg-[#071F18] dark:text-[#34D399]' : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]'
              )}
            >
              {t.id}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[420px] border-collapse text-xs">
          <thead>
            <tr className="bg-[#F8FAFC] text-[#475569] dark:bg-[#070D1F] dark:text-[#CBD5E1]">
              <th className="p-2 text-start font-semibold">التاريخ</th>
              <th className="p-2 text-start font-semibold">الحساب والبيان</th>
              <th className="p-2 font-semibold">مدين</th>
              <th className="p-2 font-semibold">دائن</th>
            </tr>
          </thead>
          <tbody>
            {solved.length === 0 && (
              <tr>
                <td colSpan={4} className="p-4 text-center text-[#94A3B8]">
                  كل قيد صحيح بنكتب هون.
                </td>
              </tr>
            )}
            {solved.map((t) => {
              const lines = [...t.lines].sort((a, b) => (a.side === b.side ? 0 : a.side === 'debit' ? -1 : 1));
              const multiDr = lines.filter((l) => l.side === 'debit').length > 1;
              const multiCr = lines.filter((l) => l.side === 'credit').length > 1;
              return (
                <React.Fragment key={t.id}>
                  {multiDr && (
                    <tr className="border-t border-[#E2E8F0] dark:border-[#1E325C]">
                      <td className="p-1.5 font-tabular">{t.date}</td>
                      <td className="p-1.5 font-semibold">من مذكورين</td>
                      <td />
                      <td />
                    </tr>
                  )}
                  {lines.map((l, i) => {
                    const firstCredit = l.side === 'credit' && (i === 0 || lines[i - 1].side === 'debit');
                    return (
                      <React.Fragment key={i}>
                        {firstCredit && multiCr && (
                          <tr>
                            <td />
                            <td className="p-1.5 ps-6 font-semibold">إلى مذكورين</td>
                            <td />
                            <td />
                          </tr>
                        )}
                        <tr className={cn(i === 0 && !multiDr && 'border-t border-[#E2E8F0] dark:border-[#1E325C]')}>
                          <td className="p-1.5 font-tabular">{i === 0 && !multiDr ? t.date : ''}</td>
                          <td className={cn('p-1.5', l.side === 'credit' && 'ps-6')}>
                            {multiDr && l.side === 'debit' ? 'ح/ ' : multiCr && l.side === 'credit' ? 'ح/ ' : l.side === 'debit' ? 'من ح/ ' : 'إلى ح/ '}
                            {accName(l.accountId)}
                          </td>
                          <td className="font-tabular p-1.5 text-center">{l.side === 'debit' ? l.amount.toLocaleString('en-US') : ''}</td>
                          <td className="font-tabular p-1.5 text-center">{l.side === 'credit' ? l.amount.toLocaleString('en-US') : ''}</td>
                        </tr>
                      </React.Fragment>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------- step 3

export function ledgerFieldsTotals(r: LedgerAccount): Field[] {
  return [
    { id: 'dr', labelAr: 'مجموع الجانب المدين', expected: r.totalDebit, whyAr: 'اجمع كل المبالغ اللي بجهة «منه».' },
    { id: 'cr', labelAr: 'مجموع الجانب الدائن', expected: r.totalCredit, whyAr: 'اجمع كل المبالغ اللي بجهة «له». إذا ما في، اتركها فاضية.' },
    { id: 'bal', labelAr: 'الرصيد', expected: r.balance, whyAr: 'الرصيد = الجانب الأكبر − الجانب الأصغر.' },
    { id: 'side', labelAr: 'طبيعة الرصيد', expected: r.balanceSide ?? 'debit', whyAr: 'الرصيد بيكون بطبيعة الجانب الأكبر.' },
  ];
}

function LedgerStep({ onFinished }: { onFinished: () => void }) {
  const items = useAcc1Store((s) => s.items);
  const first = LEDGER_ORDERED.findIndex((r) => !items[key.ledger(r.accountId)]?.done);
  const [cursor, setCursor] = useState(first === -1 ? 0 : first);
  const r = LEDGER_ORDERED[cursor];
  const fields = useMemo(() => ledgerFieldsTotals(r), [r]);
  const isLast = cursor === LEDGER_ORDERED.length - 1;
  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-xs font-bold text-[#2F6BFF]">
          حساب <bdi className="font-tabular">{cursor + 1}</bdi> من <bdi className="font-tabular">{LEDGER_ORDERED.length}</bdi>
        </span>
        <div className="flex flex-wrap gap-1">
          {LEDGER_ORDERED.map((x, i) => (
            <button
              key={x.accountId}
              type="button"
              onClick={() => setCursor(i)}
              className={cn(
                'rounded-full px-2 py-1 text-[11px] font-semibold',
                i === cursor
                  ? 'bg-[#0A1630] text-white dark:bg-[#2F6BFF]'
                  : items[key.ledger(x.accountId)]?.done
                    ? 'bg-[#F0FDF4] text-[#047857] dark:bg-[#071F18] dark:text-[#34D399]'
                    : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]'
              )}
            >
              {accName(x.accountId)}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
        رحّلنا القيود من اليومية لحساب «{accName(r.accountId)}». اجمع كل جانب، واحسب الرصيد وحدد طبيعته.
      </p>
      <div className="mt-3">
        <TAccount account={r} />
      </div>
      <div className="mt-4">
        <FieldsForm
          key={r.accountId}
          itemKey={key.ledger(r.accountId)}
          fields={fields}
          doneText={`رصيد ${accName(r.accountId)}: ${r.balance.toLocaleString('en-US')} ${r.balanceSide === 'debit' ? 'مدين' : 'دائن'}`}
          onNext={isLast ? (LEDGER_ORDERED.every((x) => items[key.ledger(x.accountId)]?.done) ? onFinished : undefined) : () => setCursor(cursor + 1)}
        />
      </div>
    </Panel>
  );
}
