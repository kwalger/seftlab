'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import {
  acc,
  GROUP_LABEL,
  GROUP_NATURE,
  GROUP_ORDER,
  GROUP_SINGULAR,
  SIDE_LABEL,
  natureSentence,
  type Group,
  type Side,
} from '@/lib/labs/acc1/accounts';
import { NATURE_DECK } from '@/lib/labs/acc1/content';
import { SRC_NATURE } from '@/lib/labs/acc1/grading';
import { key, useAcc1Store } from '@/lib/labs/acc1/store';
import { CheckBar, Choice, Panel, Right, SIDE_OPTIONS, SourceTag, Wrong } from './ui';

export function NatureRules() {
  return (
    <Panel>
      <h3 className="text-lg font-bold text-[#0A1630] dark:text-white">القاعدة الذهبية: طبيعة المجموعات الخمس</h3>
      <p className="mt-1.5 text-sm leading-[1.9] text-[#334155] dark:text-[#CBD5E1]">
        كل عملية مالية بتأثر على حسابين على الأقل، ومجموع المدين لازم يساوي مجموع الدائن. قبل ما تكتب أي قيد، اعرف نوع
        الحساب وهل زاد ولا نقص.
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[320px] border-collapse text-sm">
          <thead>
            <tr className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              <th className="py-2 text-start font-semibold">المجموعة</th>
              <th className="py-2 font-semibold">الطبيعة</th>
              <th className="py-2 font-semibold">عند الزيادة</th>
              <th className="py-2 font-semibold">عند النقصان</th>
            </tr>
          </thead>
          <tbody>
            {GROUP_ORDER.map((g) => {
              const n = GROUP_NATURE[g];
              return (
                <tr key={g} className="border-t border-[#F1F5F9] text-center dark:border-[#13254A]">
                  <td className="py-2 text-start font-semibold text-[#0A1630] dark:text-white">{GROUP_LABEL[g]}</td>
                  <td className={cn('py-2 font-bold', n === 'debit' ? 'text-[#2F6BFF]' : 'text-[#059669]')}>
                    {n === 'debit' ? 'مدينة' : 'دائنة'}
                  </td>
                  <td className="py-2">{SIDE_LABEL[n]}</td>
                  <td className="py-2">{SIDE_LABEL[n === 'debit' ? 'credit' : 'debit']}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 rounded-[12px] bg-[#EEF4FF] px-3 py-2 text-sm font-semibold leading-[1.9] text-[#1E3A8A] dark:bg-[#0F1E3E] dark:text-[#BFDBFE]">
        طريقة سهلة عشان تتذكر: الأصول والمصروفات تزيد في المدين، أما الالتزامات وحقوق الملكية والإيرادات فتزيد في الدائن.
        والنقصان بكون بالجانب المقابل.
      </p>
      <p className="mt-2 text-xs leading-[1.9] text-[#64748B] dark:text-[#94A3B8]">
        المسحوبات الشخصية استثناء مهم: هي من حقوق الملكية بس بتخفضها، فطبيعتها مدينة وبتزيد بالمدين.
      </p>
      <div className="mt-3">
        <SourceTag>{SRC_NATURE}</SourceTag>
      </div>
    </Panel>
  );
}

export function NatureDrill({ onFinished }: { onFinished: () => void }) {
  const items = useAcc1Store((s) => s.items);
  const attempt = useAcc1Store((s) => s.attempt);
  const revealItem = useAcc1Store((s) => s.reveal);
  const undone = NATURE_DECK.filter((id) => !items[key.nature(id)]?.done);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const id = currentId && NATURE_DECK.includes(currentId) ? currentId : (undone[0] ?? null);

  const [group, setGroup] = useState<Group | ''>('');
  const [inc, setInc] = useState<Side | ''>('');
  const [dec, setDec] = useState<Side | ''>('');
  const [messages, setMessages] = useState<string[]>([]);

  const doneCount = NATURE_DECK.length - undone.length;

  if (!id) {
    return (
      <Panel>
        <Right title={`خلّصت كل الحسابات (${NATURE_DECK.length} من ${NATURE_DECK.length})`}>
          هلّق صرت جاهز لتحليل العمليات المالية بمعادلة الميزانية.
        </Right>
        <div className="mt-4">
          <button
            type="button"
            onClick={onFinished}
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[#2F6BFF] px-6 text-sm font-bold text-white hover:bg-[#1D4ED8]"
          >
            على المرحلة 2
          </button>
        </div>
      </Panel>
    );
  }

  const a = acc(id);
  const itemKey = key.nature(id);
  const item = items[itemKey] ?? { tries: 0, done: false, revealed: false };
  const expectedGroup = a.group;
  const expectedInc = a.normal;
  const expectedDec: Side = a.normal === 'debit' ? 'credit' : 'debit';

  const check = () => {
    // keep this card on screen while its feedback shows
    setCurrentId(id);
    if (!group || !inc || !dec) {
      setMessages(['اختار المجموعة، وطرف الزيادة، وطرف النقصان.']);
      return;
    }
    const m: string[] = [];
    if (group !== expectedGroup) m.push(`«${a.nameAr}» ${GROUP_SINGULAR[expectedGroup]}، مش ${GROUP_SINGULAR[group]}. معناه: ${a.meaningAr}`);
    if (inc !== expectedInc || dec !== expectedDec) m.push(natureSentence(id));
    setMessages(m);
    attempt(itemKey, m.length === 0);
  };

  const next = () => {
    // move on round the deck; a card answered wrong comes back after the others
    const i = NATURE_DECK.indexOf(id);
    const after = [...NATURE_DECK.slice(i + 1), ...NATURE_DECK.slice(0, i)].filter((x) => undone.includes(x));
    setCurrentId(after[0] ?? null);
    setGroup('');
    setInc('');
    setDec('');
    setMessages([]);
  };

  const reveal = () => {
    setCurrentId(id);
    setGroup(expectedGroup);
    setInc(expectedInc);
    setDec(expectedDec);
    setMessages([]);
    revealItem(itemKey);
  };

  return (
    <Panel>
      <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
        <span className="font-bold text-[#2F6BFF]">تدريب طبيعة الحسابات</span>
        <bdi className="font-tabular">
          {doneCount} / {NATURE_DECK.length}
        </bdi>
      </div>
      <div className="mt-3 rounded-[16px] border border-[#2F6BFF]/25 bg-[#EEF4FF]/60 p-4 text-center dark:bg-[#0F1E3E]">
        <p className="text-2xl font-extrabold text-[#0A1630] dark:text-white">{a.nameAr}</p>
        <p className="mt-1 text-xs leading-relaxed text-[#526077] dark:text-[#94A3B8]">{a.meaningAr}</p>
      </div>

      <div className="mt-4 space-y-3">
        <div>
          <p className="mb-1.5 text-xs font-bold text-[#0A1630] dark:text-white">مجموعته</p>
          <Choice
            label="المجموعة"
            value={group}
            options={GROUP_ORDER.map((g) => ({ value: g, label: GROUP_SINGULAR[g] }))}
            onChange={(v) => {
              setGroup(v);
              setMessages([]);
            }}
            disabled={item.done}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="mb-1.5 text-xs font-bold text-[#0A1630] dark:text-white">عند الزيادة</p>
            <Choice label="عند الزيادة" value={inc} options={SIDE_OPTIONS} onChange={(v) => { setInc(v); setMessages([]); }} disabled={item.done} />
          </div>
          <div>
            <p className="mb-1.5 text-xs font-bold text-[#0A1630] dark:text-white">عند النقصان</p>
            <Choice label="عند النقصان" value={dec} options={SIDE_OPTIONS} onChange={(v) => { setDec(v); setMessages([]); }} disabled={item.done} />
          </div>
        </div>
      </div>

      {!item.done && <Wrong messages={messages} />}
      {!item.done && messages.length > 0 && (
        <div className="mt-2">
          <SourceTag>{SRC_NATURE}</SourceTag>
        </div>
      )}
      {item.done && (
        <Right title={item.revealed ? 'هذا هو الجواب' : 'صح'}>
          <p>{natureSentence(id)}</p>
          <p className="mt-1">
            يزيد لما: {a.incAr} · ينقص لما: {a.decAr}
          </p>
        </Right>
      )}
      <CheckBar
        done={item.done}
        tries={item.tries}
        onCheck={check}
        onReveal={reveal}
        onNext={next}
        nextLabel={undone.length > 1 ? 'الحساب التالي' : 'إنهاء'}
      />
      {!item.done && messages.length > 0 && (
        <button type="button" onClick={next} className="mt-2 text-xs font-semibold text-[#64748B] hover:text-[#2F6BFF]">
          ارجعلو بعدين ←
        </button>
      )}
    </Panel>
  );
}
