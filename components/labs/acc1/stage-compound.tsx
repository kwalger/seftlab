'use client';

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { accName, fmt } from '@/lib/labs/acc1/accounts';
import { buildLedger, ledgerOf, trialByBalances, type LedgerAccount } from '@/lib/labs/acc1/books';
import { COMPOUND, type CompoundExercise } from '@/lib/labs/acc1/content';
import type { Field } from '@/lib/labs/acc1/grading';
import { countDone, key, useAcc1Store } from '@/lib/labs/acc1/store';
import { FieldsForm, Note, Panel, TAccount, TrialBalanceForm } from './ui';
import { JournalStep } from './stage-cycle';

function exKeys(ex: CompoundExercise) {
  return [
    ...ex.tasks.map((t) => key.compoundEntry(ex.id, t.id)),
    ...ex.ledgerAccounts.map((a) => key.compoundLedger(ex.id, a)),
    ...(ex.tbOrder ? [key.compoundTb(ex.id)] : []),
  ];
}

export function CompoundStage() {
  const items = useAcc1Store((s) => s.items);
  const [exId, setExId] = useState(COMPOUND[0].id);
  const ex = COMPOUND.find((x) => x.id === exId)!;
  return (
    <div className="space-y-4">
      <Panel>
        <h3 className="text-lg font-bold text-[#0A1630] dark:text-white">القيود المركبة: من مذكورين / إلى مذكورين</h3>
        <p className="mt-1 text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">
          القيد المركب فيه أكثر من حساب بجهة وحدة. مثلاً شراء سيارة بـ 8,000: دفعنا 6,000 نقداً و2,000 على الحساب، فبنكتب «من ح/
          السيارة 8,000 إلى مذكورين: ح/ الصندوق 6,000 وح/ الذمم الدائنة 2,000». المهم إنه مجموع المدين يساوي مجموع الدائن.
        </p>
      </Panel>
      <div role="tablist" aria-label="التمارين" className="grid grid-cols-2 gap-2">
        {COMPOUND.map((x) => {
          const keys = exKeys(x);
          const done = countDone(items, keys);
          return (
            <button
              key={x.id}
              type="button"
              role="tab"
              aria-selected={x.id === exId}
              onClick={() => setExId(x.id)}
              className={cn(
                'rounded-[16px] border p-3 text-start',
                x.id === exId ? 'border-[#2F6BFF] bg-[#EEF4FF] dark:bg-[#0F1E3E]' : 'border-[#E2E8F0] bg-white dark:border-[#1E325C] dark:bg-[#0A1630]'
              )}
            >
              <span className="flex items-center gap-1.5 text-sm font-bold text-[#0A1630] dark:text-white">
                {x.titleAr}
                {done === keys.length && <CheckCircle2 className="h-4 w-4 text-[#059669]" aria-label="مكتمل" />}
              </span>
              <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                <bdi className="font-tabular">
                  {done}/{keys.length}
                </bdi>{' '}
                · حل أسئلة الفصل الثالث
              </span>
            </button>
          );
        })}
      </div>
      <ExerciseView key={ex.id} ex={ex} />
    </div>
  );
}

type Part = 'journal' | 'ledger' | 'tb';

function ExerciseView({ ex }: { ex: CompoundExercise }) {
  const items = useAcc1Store((s) => s.items);
  const ledger = useMemo(() => buildLedger(ex.tasks), [ex]);
  const journalDone = ex.tasks.every((t) => items[key.compoundEntry(ex.id, t.id)]?.done);
  const ledgerDone = ex.ledgerAccounts.every((a) => items[key.compoundLedger(ex.id, a)]?.done);
  const parts: { id: Part; label: string; unlocked: boolean; done: boolean }[] = [
    { id: 'journal', label: 'دفتر اليومية', unlocked: true, done: journalDone },
    { id: 'ledger', label: ex.ledgerAccounts.length === 1 ? 'حساب الصندوق (T)' : 'الأستاذ (T)', unlocked: journalDone, done: ledgerDone },
    ...(ex.tbOrder
      ? [{ id: 'tb' as Part, label: 'ميزان بالأرصدة', unlocked: ledgerDone, done: !!items[key.compoundTb(ex.id)]?.done }]
      : []),
  ];
  const firstOpen = parts.find((p) => p.unlocked && !p.done)?.id ?? 'journal';
  const [part, setPart] = useState<Part>(firstOpen);

  return (
    <div className="space-y-4">
      <Panel>
        <p className="text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">{ex.introAr}</p>
        {ex.notesAr?.map((n) => (
          <div key={n} className="mt-2">
            <Note>{n}</Note>
          </div>
        ))}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {parts.map((p) => (
            <button
              key={p.id}
              type="button"
              disabled={!p.unlocked}
              onClick={() => setPart(p.id)}
              className={cn(
                'inline-flex min-h-[40px] items-center gap-1 rounded-full px-3.5 text-xs font-bold',
                part === p.id
                  ? 'bg-[#0A1630] text-white dark:bg-[#2F6BFF]'
                  : p.done
                    ? 'bg-[#F0FDF4] text-[#047857] dark:bg-[#071F18] dark:text-[#34D399]'
                    : 'bg-[#F1F5F9] text-[#475569] disabled:opacity-50 dark:bg-[#0F1E3E] dark:text-[#CBD5E1]'
              )}
            >
              {!p.unlocked && <Lock className="h-3 w-3" aria-hidden="true" />}
              {p.done && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />}
              {p.label}
            </button>
          ))}
        </div>
      </Panel>

      {part === 'journal' && (
        <JournalStep
          tasks={ex.tasks}
          keyOf={(id) => key.compoundEntry(ex.id, id)}
          onFinished={() => setPart('ledger')}
          finishLabel="على الترحيل"
        />
      )}
      {part === 'ledger' && journalDone && (
        <LedgerPart ex={ex} ledger={ledger} onFinished={ex.tbOrder ? () => setPart('tb') : undefined} />
      )}
      {part === 'tb' && ex.tbOrder && ledgerDone && (
        <Panel>
          <TrialBalanceForm itemKey={key.compoundTb(ex.id)} title="ميزان المراجعة بالأرصدة" {...trialByBalances(ledger, ex.tbOrder)} />
        </Panel>
      )}
    </div>
  );
}

/** Chapter-three balancing: the balance carried on the smaller side, then equal totals. */
function carriedFields(r: LedgerAccount): Field[] {
  return [
    { id: 'bal', labelAr: 'رصيد مدور', expected: r.balance, whyAr: 'الفرق بين الجانبين: الأكبر − الأصغر.' },
    { id: 'side', labelAr: 'طبيعة الرصيد', expected: r.balanceSide ?? 'debit', whyAr: 'الرصيد بطبيعة الجانب الأكبر، وبنكتبه بالجانب الأصغر عشان يتساووا.' },
    { id: 'tot', labelAr: 'المجموع (للجانبين)', expected: Math.max(r.totalDebit, r.totalCredit), whyAr: 'بعد الرصيد المدور الجانبين بيتساووا على مجموع الجانب الأكبر.' },
  ];
}

function LedgerPart({ ex, ledger, onFinished }: { ex: CompoundExercise; ledger: LedgerAccount[]; onFinished?: () => void }) {
  const items = useAcc1Store((s) => s.items);
  const accounts = ex.ledgerAccounts.map((id) => ledgerOf(ledger, id));
  const first = accounts.findIndex((r) => !items[key.compoundLedger(ex.id, r.accountId)]?.done);
  const [cursor, setCursor] = useState(first === -1 ? 0 : first);
  const r = accounts[cursor];
  const done = !!items[key.compoundLedger(ex.id, r.accountId)]?.done;
  const isLast = cursor === accounts.length - 1;
  const allDone = accounts.every((x) => items[key.compoundLedger(ex.id, x.accountId)]?.done);
  return (
    <Panel>
      {accounts.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1">
          {accounts.map((x, i) => (
            <button
              key={x.accountId}
              type="button"
              onClick={() => setCursor(i)}
              className={cn(
                'rounded-full px-2 py-1 text-[11px] font-semibold',
                i === cursor
                  ? 'bg-[#0A1630] text-white dark:bg-[#2F6BFF]'
                  : items[key.compoundLedger(ex.id, x.accountId)]?.done
                    ? 'bg-[#F0FDF4] text-[#047857] dark:bg-[#071F18] dark:text-[#34D399]'
                    : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#0F1E3E] dark:text-[#CBD5E1]'
              )}
            >
              {accName(x.accountId)}
            </button>
          ))}
        </div>
      )}
      <p className="text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
        القيود المركبة بتترحل «من مذكورين» أو «إلى مذكورين». رصّد الحساب: احسب الرصيد المدور وطبيعته، والمجموع بعد الترصيد.
      </p>
      <div className="mt-3">
        <TAccount account={r} showBalance={done} />
      </div>
      <div className="mt-4">
        <FieldsForm
          key={r.accountId}
          itemKey={key.compoundLedger(ex.id, r.accountId)}
          fields={carriedFields(r)}
          doneText={`رصيد مدور ${r.balanceSide === 'debit' ? 'مدين' : 'دائن'} ${fmt(r.balance)}`}
          onNext={isLast ? (allDone ? onFinished : undefined) : () => setCursor(cursor + 1)}
        />
      </div>
    </Panel>
  );
}
