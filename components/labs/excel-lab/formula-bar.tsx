'use client';

import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  formatRangeRef,
  parseCellKey,
} from '@/lib/labs/excel-lab/formula-engine';
import type { CellAddress, CellRange } from '@/lib/labs/excel-lab/types';

interface FormulaBarProps {
  activeCell: CellAddress;
  selection: CellRange;
  value: string;
  isEditing: boolean;
  onJumpToCell: (addr: CellAddress) => void;
  onStartFormulaBarEdit: () => void;
  onChangeFormulaInput: (val: string) => void;
  onCommitFormulaInput: () => void;
  onCancelFormulaInput: () => void;
  onInsertFxSnippet: (snippet: string) => void;
}

const FX_SNIPPETS = [
  { label: 'جمع عمود المدين =SUM(C3:C25)', formula: '=SUM(C3:C25)' },
  { label: 'جمع عمود الدائن =SUM(D3:D25)', formula: '=SUM(D3:D25)' },
  { label: 'طرح الفرق =C26-D26', formula: '=C26-D26' },
  {
    label: 'تحقق التوازن =IF(C26=D26,"متزن","غير متزن!")',
    formula: '=IF(C26=D26,"متزن","غير متزن!")',
  },
  { label: 'المتوسط الحسابي =AVERAGE(C3:C25)', formula: '=AVERAGE(C3:C25)' },
  { label: 'عدد القيود الرقمية =COUNT(C3:C25)', formula: '=COUNT(C3:C25)' },
];

export function FormulaBar({
  activeCell,
  selection,
  value,
  isEditing,
  onJumpToCell,
  onStartFormulaBarEdit,
  onChangeFormulaInput,
  onCommitFormulaInput,
  onCancelFormulaInput,
  onInsertFxSnippet,
}: FormulaBarProps) {
  const selectionLabel = formatRangeRef(selection);
  const [nameBoxOverride, setNameBoxOverride] = useState<{
    baseLabel: string;
    text: string;
  } | null>(null);
  const [fxMenuOpen, setFxMenuOpen] = useState(false);

  const nameBoxValue =
    nameBoxOverride && nameBoxOverride.baseLabel === selectionLabel
      ? nameBoxOverride.text
      : selectionLabel;

  const handleNameBoxKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const parsed = parseCellKey(nameBoxValue);
      if (parsed) {
        onJumpToCell(parsed);
      }
      setNameBoxOverride(null);
      (e.target as HTMLInputElement).blur();
    } else if (e.key === 'Escape') {
      setNameBoxOverride(null);
      (e.target as HTMLInputElement).blur();
    }
  };

  return (
    <div className="flex h-10 items-center gap-1.5 border-b border-[#cbd5e1] bg-white px-2 text-xs dark:border-[#1e325c] dark:bg-[#070D1F]">
      {/* مربع اسم الخلية النشطة */}
      <input
        type="text"
        dir="ltr"
        aria-label="مربع اسم الخلية"
        value={nameBoxValue}
        onChange={(e) =>
          setNameBoxOverride({
            baseLabel: selectionLabel,
            text: e.target.value,
          })
        }
        onBlur={() => setNameBoxOverride(null)}
        onKeyDown={handleNameBoxKeyDown}
        className="font-tabular h-7 w-16 shrink-0 rounded-[6px] border border-[#cbd5e1] bg-[#f8fafc] px-1.5 text-center text-xs font-extrabold text-[#1e3a8a] focus:border-[#2563eb] focus:bg-white focus:outline-hidden sm:w-24 dark:border-[#1e325c] dark:bg-[#0A1630] dark:text-[#93c5fd]"
      />

      {/* أزرار الإلغاء والتأكيد + fx */}
      <div className="relative flex shrink-0 items-center gap-0.5 border-x border-[#e2e8f0] px-1.5 dark:border-[#1e325c]">
        <button
          type="button"
          onClick={onCancelFormulaInput}
          disabled={!isEditing}
          title="إلغاء التعديل (Esc)"
          aria-label="إلغاء التعديل"
          className="flex h-6 w-6 items-center justify-center rounded-[5px] text-rose-600 hover:bg-rose-50 disabled:opacity-30 dark:hover:bg-rose-950/30"
        >
          <X className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onCommitFormulaInput}
          disabled={!isEditing}
          title="تأكيد الإدخال (Enter)"
          aria-label="تأكيد الإدخال"
          className="flex h-6 w-6 items-center justify-center rounded-[5px] text-[#1e40af] hover:bg-[#eff6ff] disabled:opacity-30 dark:text-[#60a5fa]"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setFxMenuOpen((prev) => !prev)}
          title="إدراج دالة رياضية أو محاسبية"
          aria-label="دوال fx"
          className="flex h-6 items-center justify-center rounded-[5px] px-1.5 font-serif text-sm font-bold italic text-[#1e40af] hover:bg-[#eff6ff] dark:text-[#60a5fa]"
        >
          fx
        </button>

        {fxMenuOpen && (
          <div className="absolute right-0 top-full z-50 mt-1 w-72 rounded-[10px] border border-[#cbd5e1] bg-white p-1.5 shadow-xl dark:border-[#1e325c] dark:bg-[#0A1630]">
            <p className="px-2 py-1 text-[10.5px] font-bold text-[#64748B]">
              أمثلة معادلات جاهزة (توضع في الخلية المحددة):
            </p>
            {FX_SNIPPETS.map((fx) => (
              <button
                key={fx.formula}
                type="button"
                onClick={() => {
                  onInsertFxSnippet(fx.formula);
                  setFxMenuOpen(false);
                }}
                className="flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-right text-xs font-medium text-[#0f172a] hover:bg-[#eff6ff] hover:text-[#1e40af] dark:text-white dark:hover:bg-[#16274d]"
              >
                <span className="truncate">{fx.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* حقل شريط الصيغة والنص */}
      <input
        type="text"
        dir="auto"
        aria-label={`شريط الصيغة للخلية ${selectionLabel} (${
          activeCell.row + 1
        })`}
        value={value}
        placeholder="أدخل اسم الحساب أو المبلغ أو معادلة تبدأ بـ = مثل =SUM(C3:C25)"
        onFocus={() => {
          if (!isEditing) {
            onStartFormulaBarEdit();
          }
        }}
        onChange={(e) => onChangeFormulaInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onCommitFormulaInput();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            onCancelFormulaInput();
          }
        }}
        className="h-7 min-w-0 flex-1 rounded-[5px] bg-transparent px-2 text-xs font-medium text-[#0f172a] placeholder:text-[#94a3b8] focus:bg-[#f8fafc] focus:outline-hidden dark:text-white dark:focus:bg-[#0A1630]"
      />
    </div>
  );
}
