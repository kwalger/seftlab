'use client';

import React, { useState } from 'react';
import {
  BookOpen,
  ListChecks,
  Paintbrush,
  PlusCircle,
  Send,
  X,
} from 'lucide-react';
import { ACCOUNTING1_CHART_OF_ACCOUNTS } from '@/lib/labs/accounting1/chart-of-accounts';
import type {
  CellStylePresetId,
  StyleApplyScope,
} from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface MobileAccountingDockProps {
  onQuickDebit: () => void;
  onQuickCredit: () => void;
  onAddJournalEntry: () => void;
  onPostStatements: () => void;
  onApplySmartStyle: (preset: CellStylePresetId, scope: StyleApplyScope) => void;
  onInsertAccount: (text: string) => void;
  onOpenKnowledgeHub: () => void;
}

const MOBILE_COLOR_PRESETS: Array<{
  id: CellStylePresetId;
  label: string;
  dotClass: string;
}> = [
  { id: 'balanced', label: 'متزن', dotClass: 'bg-emerald-500' },
  { id: 'warning', label: 'تنبيه', dotClass: 'bg-amber-400' },
  { id: 'error', label: 'خلل', dotClass: 'bg-rose-500' },
  { id: 'header', label: 'أزرق', dotClass: 'bg-[#1e40af]' },
  { id: 'accent', label: 'سماوي', dotClass: 'bg-sky-400' },
  { id: 'clear', label: 'مسح', dotClass: 'bg-white border border-slate-300' },
];

export function MobileAccountingDock({
  onQuickDebit,
  onQuickCredit,
  onAddJournalEntry,
  onPostStatements,
  onApplySmartStyle,
  onInsertAccount,
  onOpenKnowledgeHub,
}: MobileAccountingDockProps) {
  const [tray, setTray] = useState<'color' | 'accounts' | null>(null);
  const [scope, setScope] = useState<StyleApplyScope>('selection');

  return (
    <div
      data-mobile-accounting-dock="true"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#cbd5e1] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-10px_30px_rgba(15,23,42,0.12)] backdrop-blur-xl lg:hidden dark:border-[#1e325c] dark:bg-[#0A1630]/95"
    >
      {/* لوحة تلوين سريعة منبثقة فوق الشريط السفلي */}
      {tray === 'color' && (
        <div className="border-b border-[#e2e8f0] bg-[#f8fafc] px-3 py-2.5 dark:border-[#1e325c] dark:bg-[#070D1F]">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]">
              تلوين سريع بنقرة واحدة
            </span>
            <div className="flex items-center gap-1 rounded-full bg-white p-0.5 ring-1 ring-slate-200 dark:bg-[#0A1630] dark:ring-[#1e325c]">
              <button
                type="button"
                onClick={() => setScope('selection')}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[10px] font-bold',
                  scope === 'selection'
                    ? 'bg-[#1e40af] text-white'
                    : 'text-slate-600 dark:text-slate-300'
                )}
              >
                الخلية
              </button>
              <button
                type="button"
                onClick={() => setScope('row')}
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-[10px] font-bold',
                  scope === 'row'
                    ? 'bg-[#1e40af] text-white'
                    : 'text-slate-600 dark:text-slate-300'
                )}
              >
                الصف كاملاً
              </button>
            </div>
            <button
              type="button"
              aria-label="إغلاق لوحة الألوان"
              onClick={() => setTray(null)}
              className="rounded p-1 text-slate-500"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {MOBILE_COLOR_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onApplySmartStyle(p.id, scope);
                  setTray(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#cbd5e1] bg-white px-2.5 py-1 text-[11px] font-bold text-[#0f172a] dark:border-[#1e325c] dark:bg-[#0A1630] dark:text-white"
              >
                <span className={cn('h-3 w-3 rounded-full', p.dotClass)} />
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* لوحة اختيار الحسابات السريعة للجوال */}
      {tray === 'accounts' && (
        <div className="max-h-56 overflow-y-auto border-b border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 dark:border-[#1e325c] dark:bg-[#070D1F]">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]">
              شجرة الحسابات السريعة (اضغط من حـ/ أو إلى حـ/)
            </span>
            <button
              type="button"
              aria-label="إغلاق شجرة الحسابات"
              onClick={() => setTray(null)}
              className="rounded p-1 text-slate-500"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="space-y-1">
            {ACCOUNTING1_CHART_OF_ACCOUNTS.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between rounded-[8px] bg-white px-2.5 py-1.5 text-xs dark:bg-[#0A1630]"
              >
                <span className="font-bold">
                  {acc.code} · {acc.nameAr}
                </span>
                <span className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onInsertAccount(`من حـ/ ${acc.nameAr}`);
                      setTray(null);
                    }}
                    className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700"
                  >
                    من حـ/
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onInsertAccount(`إلى حـ/ ${acc.nameAr}`);
                      setTray(null);
                    }}
                    className="rounded bg-[#2563eb]/15 px-2 py-0.5 text-[10.5px] font-bold text-[#1e40af]"
                  >
                    إلى حـ/
                  </button>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* أزرار لوحة المفاتيح المحاسبية السريعة للجوال */}
      <div className="grid grid-cols-7 items-center gap-1 px-1.5 py-1.5">
        <button
          type="button"
          onClick={onQuickDebit}
          className="flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[10px] bg-emerald-50 px-0.5 py-1.5 text-[10px] font-extrabold text-emerald-700 active:scale-95 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <span className="truncate">من حـ/</span>
          <span className="text-[8.5px] font-semibold opacity-80">مدين</span>
        </button>

        <button
          type="button"
          onClick={onQuickCredit}
          className="flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[10px] bg-blue-50 px-0.5 py-1.5 text-[10px] font-extrabold text-[#1e40af] active:scale-95 dark:bg-blue-950/40 dark:text-blue-300"
        >
          <span className="truncate">إلى حـ/</span>
          <span className="text-[8.5px] font-semibold opacity-80">دائن</span>
        </button>

        <button
          type="button"
          onClick={onAddJournalEntry}
          className="flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[10px] bg-[#1e40af] px-0.5 py-1.5 text-[10px] font-extrabold text-white shadow-xs active:scale-95"
        >
          <PlusCircle className="h-3.5 w-3.5" />
          <span className="truncate">+ قيد</span>
        </button>

        <button
          type="button"
          onClick={onPostStatements}
          className="flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[10px] bg-[#eff6ff] px-0.5 py-1.5 text-[10px] font-extrabold text-[#1e3a8a] active:scale-95 dark:bg-[#0f1f42] dark:text-[#93c5fd]"
        >
          <Send className="h-3.5 w-3.5" />
          <span className="truncate">ترحيل</span>
        </button>

        <button
          type="button"
          onClick={() => setTray((prev) => (prev === 'color' ? null : 'color'))}
          className={cn(
            'flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[10px] px-0.5 py-1.5 text-[10px] font-extrabold active:scale-95',
            tray === 'color'
              ? 'bg-[#2563eb] text-white'
              : 'bg-slate-100 text-slate-700 dark:bg-[#0f1f42] dark:text-slate-200'
          )}
        >
          <Paintbrush className="h-3.5 w-3.5" />
          <span className="truncate">تلوين</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setTray((prev) => (prev === 'accounts' ? null : 'accounts'))
          }
          className={cn(
            'flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[10px] px-0.5 py-1.5 text-[10px] font-extrabold active:scale-95',
            tray === 'accounts'
              ? 'bg-[#2563eb] text-white'
              : 'bg-slate-100 text-slate-700 dark:bg-[#0f1f42] dark:text-slate-200'
          )}
        >
          <ListChecks className="h-3.5 w-3.5" />
          <span className="truncate">الحسابات</span>
        </button>

        <button
          type="button"
          onClick={onOpenKnowledgeHub}
          className="flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-[10px] bg-slate-100 px-0.5 py-1.5 text-[10px] font-extrabold text-[#1e40af] active:scale-95 dark:bg-[#0f1f42] dark:text-[#93c5fd]"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span className="truncate">الموسوعة</span>
        </button>
      </div>
    </div>
  );
}
