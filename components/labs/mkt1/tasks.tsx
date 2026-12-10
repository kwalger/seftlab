'use client';

import React, { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChoiceTask, ClassifyTask, LessonCard, MktStageId, MktTask, NumericTask } from '@/lib/labs/mkt1/content';
import { gradeChoice, gradeClassify, gradeNumeric, parseNumber } from '@/lib/labs/mkt1/grading';
import { taskKey, useItem, useMkt1Store } from '@/lib/labs/mkt1/store';
import { CheckBar, Choice, Panel, Right, Wrong } from '@/components/labs/acc1/ui';

export function Lessons({ lessons }: { lessons: LessonCard[] }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {lessons.map((l) => (
        <Panel key={l.title}>
          <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#0A1630] dark:text-white">
            <Lightbulb className="h-4 w-4 text-[#F59E0B]" aria-hidden="true" />
            {l.title}
          </h3>
          <ul className="mt-2 list-disc space-y-1.5 ps-5 text-[13px] leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">
            {l.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}

export function DataTable({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="mt-3 divide-y divide-[#E2E8F0] overflow-hidden rounded-[12px] border border-[#E2E8F0] text-[13px] dark:divide-[#1E325C] dark:border-[#1E325C]">
      {rows.map((r) => (
        <div key={r.label} className="flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFC] px-3 py-2 dark:bg-[#070D1F]">
          <dt className="font-semibold text-[#475569] dark:text-[#94A3B8]">{r.label}</dt>
          <dd className="font-tabular font-bold text-[#0A1630] dark:text-white">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function TaskCard({ stage, task, index }: { stage: MktStageId; task: MktTask; index: number }) {
  const k = taskKey(stage, task.id);
  return (
    <Panel>
      <p className="text-[11px] font-bold text-[#2F6BFF]">سؤال {index + 1}</p>
      <h3 className="mt-1 text-[15px] font-bold leading-[1.9] text-[#0A1630] dark:text-white">{task.prompt}</h3>
      {task.data && <DataTable rows={task.data} />}
      {task.kind === 'choice' && <ChoiceView itemKey={k} task={task} />}
      {task.kind === 'classify' && <ClassifyView itemKey={k} task={task} />}
      {task.kind === 'numeric' && <NumericView itemKey={k} task={task} />}
    </Panel>
  );
}

function useGraded(itemKey: string) {
  const item = useItem(itemKey);
  const attempt = useMkt1Store((s) => s.attempt);
  const reveal = useMkt1Store((s) => s.reveal);
  return { item, attempt: (ok: boolean) => attempt(itemKey, ok), reveal: () => reveal(itemKey) };
}

function Solved({ revealed, children }: { revealed: boolean; children: React.ReactNode }) {
  return <Right title={revealed ? 'هاد هو الحل' : 'صح، برافو'}>{children}</Right>;
}

function ChoiceView({ itemKey, task }: { itemKey: string; task: ChoiceTask }) {
  const { item, attempt, reveal } = useGraded(itemKey);
  const [picked, setPicked] = useState(item.done ? task.correct : '');
  const [wrong, setWrong] = useState(false);
  return (
    <>
      <div role="radiogroup" aria-label={task.prompt} className="mt-3 grid gap-2">
        {task.options.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={picked === o.id}
            disabled={item.done}
            onClick={() => {
              setPicked(o.id);
              setWrong(false);
            }}
            className={cn(
              'min-h-[48px] rounded-[12px] border px-3 py-2 text-start text-[13px] font-semibold leading-[1.8] transition-colors',
              picked === o.id
                ? item.done
                  ? 'border-[#10B981] bg-[#F0FDF4] text-[#065F46] dark:bg-[#071F18] dark:text-[#A7F3D0]'
                  : 'border-[#2F6BFF] bg-[#2F6BFF]/10 text-[#1D4ED8] dark:text-[#93C5FD]'
                : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#2F6BFF] dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#CBD5E1]'
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
      {wrong && !item.done && <Wrong messages={['مش هاد. ارجع للفكرة بالدرس وجرّب كمان مرة.']} />}
      {item.done && <Solved revealed={item.revealed}>{task.explain}</Solved>}
      <CheckBar
        done={item.done}
        tries={item.tries}
        onCheck={() => {
          if (!picked) return setWrong(true);
          const ok = gradeChoice(task, picked);
          setWrong(!ok);
          attempt(ok);
        }}
        onReveal={() => {
          setPicked(task.correct);
          setWrong(false);
          reveal();
        }}
      />
    </>
  );
}

function ClassifyView({ itemKey, task }: { itemKey: string; task: ClassifyTask }) {
  const { item, attempt, reveal } = useGraded(itemKey);
  const solution = Object.fromEntries(task.items.map((i) => [i.id, i.bucket]));
  const [picks, setPicks] = useState<Record<string, string>>(item.done ? solution : {});
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const options = task.buckets.map((b) => ({ value: b.id, label: b.label }));
  return (
    <>
      <ul className="mt-3 space-y-2.5">
        {task.items.map((it) => (
          <li
            key={it.id}
            className={cn(
              'rounded-[12px] border p-2.5',
              wrongIds.includes(it.id)
                ? 'border-[#EF4444]/50 bg-[#FEF2F2] dark:bg-[#2A1215]'
                : 'border-[#E2E8F0] dark:border-[#1E325C]'
            )}
          >
            <p className="mb-2 text-[13px] font-semibold leading-[1.8] text-[#0A1630] dark:text-white">{it.label}</p>
            <Choice
              label={it.label}
              value={picks[it.id] ?? ''}
              options={options}
              disabled={item.done}
              onChange={(v) => {
                setPicks((p) => ({ ...p, [it.id]: v }));
                setWrongIds((w) => w.filter((x) => x !== it.id));
              }}
            />
          </li>
        ))}
      </ul>
      {wrongIds.length > 0 && !item.done && (
        <Wrong messages={[`في ${wrongIds.length} ${wrongIds.length === 1 ? 'بند' : 'بنود'} بالأحمر بدها مراجعة.`]} />
      )}
      {item.done && <Solved revealed={item.revealed}>{task.explain}</Solved>}
      <CheckBar
        done={item.done}
        tries={item.tries}
        onCheck={() => {
          const r = gradeClassify(task, picks);
          setWrongIds(r.wrong);
          attempt(r.correct);
        }}
        onReveal={() => {
          setPicks(solution);
          setWrongIds([]);
          reveal();
        }}
      />
    </>
  );
}

const fmtAnswer = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 });

function NumericView({ itemKey, task }: { itemKey: string; task: NumericTask }) {
  const { item, attempt, reveal } = useGraded(itemKey);
  const [raw, setRaw] = useState(item.done ? fmtAnswer(task.answer) : '');
  const [msg, setMsg] = useState<string | null>(null);
  const invalid = raw.trim() !== '' && parseNumber(raw) === null;
  return (
    <>
      <div className="mt-3 flex items-center gap-2">
        <input
          type="text"
          inputMode="decimal"
          dir="ltr"
          aria-label={task.prompt}
          aria-invalid={invalid || undefined}
          value={raw}
          disabled={item.done}
          onChange={(e) => {
            setRaw(e.target.value);
            setMsg(null);
          }}
          className={cn(
            'font-tabular h-[46px] w-44 rounded-[10px] border bg-white px-3 text-center text-base text-[#0A1630] focus:border-[#2F6BFF] focus:outline-none disabled:bg-[#F8FAFC] dark:bg-[#070D1F] dark:text-white dark:disabled:bg-[#0A1630]',
            invalid ? 'border-[#EF4444]' : 'border-[#E2E8F0] dark:border-[#1E325C]'
          )}
        />
        {task.unit && <span className="text-sm font-bold text-[#475569] dark:text-[#CBD5E1]">{task.unit}</span>}
      </div>
      {msg && !item.done && <Wrong messages={[msg]} />}
      {item.done && (
        <Solved revealed={item.revealed}>
          <p className="font-tabular font-bold" dir="rtl">
            {task.formula}
          </p>
          <p className="mt-1">{task.explain}</p>
        </Solved>
      )}
      <CheckBar
        done={item.done}
        tries={item.tries}
        onCheck={() => {
          const r = gradeNumeric(task, raw);
          if (r.parsed === null) return setMsg('اكتب رقم بس، بدون كلام.');
          setMsg(
            r.correct
              ? null
              : 'الرقم مش مزبوط. ارجع للقانون بالدرس وتأكد من الوحدة (نسبة مئوية ولا رقم عادي).'
          );
          attempt(r.correct);
        }}
        onReveal={() => {
          setRaw(fmtAnswer(task.answer));
          setMsg(null);
          reveal();
        }}
      />
    </>
  );
}
