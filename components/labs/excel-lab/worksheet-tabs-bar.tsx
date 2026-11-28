'use client';

import React, { useState } from 'react';
import {
  BookOpenCheck,
  Check,
  FileSpreadsheet,
  Landmark,
  Pencil,
  Plus,
  Scale,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { formatMoney } from '@/lib/labs/accounting1/engine';
import type {
  IntegratedStatementsSummary,
  SelectionStats,
  WorksheetData,
  WorksheetKind,
} from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface WorksheetTabsBarProps {
  sheets: WorksheetData[];
  activeSheetId: string;
  isEditing: boolean;
  stats: SelectionStats;
  zoom: number;
  unbalancedCount: number;
  lastAuditSummary: string | null;
  summary: IntegratedStatementsSummary;
  onSelectSheet: (sheetId: string) => void;
  onAddSheet: () => void;
  onRenameSheet: (sheetId: string, name: string) => void;
  onDeleteSheet: (sheetId: string) => void;
  onZoomChange: (zoom: number) => void;
}

function SheetIcon({ kind }: { kind: WorksheetKind }) {
  if (kind === 'journal') return <BookOpenCheck className="h-3.5 w-3.5" />;
  if (kind === 'ledger') return <FileSpreadsheet className="h-3.5 w-3.5" />;
  if (kind === 'trial-balance') return <Scale className="h-3.5 w-3.5" />;
  if (kind === 'income-statement') return <TrendingUp className="h-3.5 w-3.5" />;
  if (kind === 'balance-sheet') return <Landmark className="h-3.5 w-3.5" />;
  if (kind === 'equity-changes') return <Scale className="h-3.5 w-3.5" />;
  if (kind === 'cash-flows') return <Wallet className="h-3.5 w-3.5" />;
  return <FileSpreadsheet className="h-3.5 w-3.5" />;
}

export function WorksheetTabsBar({
  sheets,
  activeSheetId,
  isEditing,
  stats,
  zoom,
  unbalancedCount,
  lastAuditSummary,
  summary,
  onSelectSheet,
  onAddSheet,
  onRenameSheet,
  onDeleteSheet,
  onZoomChange,
}: WorksheetTabsBarProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');

  const beginRename = (sheet: WorksheetData) => {
    setRenamingId(sheet.id);
    setRenameText(sheet.name);
  };

  const commitRename = () => {
    if (renamingId && renameText.trim()) {
      onRenameSheet(renamingId, renameText.trim());
    }
    setRenamingId(null);
  };

  return (
    <footer className="select-none border-t border-[#cbd5e1] bg-[#f8fafc] dark:border-[#1e325c] dark:bg-[#0B1733]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e2e8f0] px-2.5 pt-1.5 dark:border-[#1e325c]">
        <div
          role="tablist"
          aria-label="أوراق العمل المحاسبية"
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
        >
          {sheets.map((sheet) => {
            const isActive = sheet.id === activeSheetId;
            const isCustom = sheet.kind === 'custom';

            if (renamingId === sheet.id) {
              return (
                <div
                  key={sheet.id}
                  className="flex items-center gap-1 rounded-t-[7px] border border-b-0 border-[#2563eb] bg-white px-2 py-1 dark:bg-[#070D1F]"
                >
                  <input
                    type="text"
                    autoFocus
                    value={renameText}
                    onChange={(e) => setRenameText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    className="h-5 w-28 bg-transparent text-xs font-bold text-[#0f172a] focus:outline-hidden dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={commitRename}
                    aria-label="حفظ اسم الورقة"
                    className="text-[#1e40af]"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            }

            return (
              <div
                key={sheet.id}
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectSheet(sheet.id)}
                onDoubleClick={() => {
                  if (isCustom) beginRename(sheet);
                }}
                className={cn(
                  'group flex shrink-0 cursor-pointer items-center gap-1.5 rounded-t-[8px] border border-b-0 px-3 py-1.5 text-xs transition-colors',
                  isActive
                    ? 'border-[#cbd5e1] border-t-2 border-t-[#1e40af] bg-white font-extrabold text-[#1e40af] shadow-xs dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-[#60a5fa]'
                    : 'border-transparent bg-transparent font-semibold text-[#475569] hover:bg-white/75 hover:text-[#1e40af] dark:text-[#94a3b8] dark:hover:bg-[#16274d]'
                )}
              >
                <SheetIcon kind={sheet.kind} />
                <span className="whitespace-nowrap">{sheet.name}</span>
                {isCustom && isActive && (
                  <span className="flex items-center gap-0.5">
                    <button
                      type="button"
                      title="إعادة تسمية"
                      aria-label="إعادة تسمية الورقة"
                      onClick={(e) => {
                        e.stopPropagation();
                        beginRename(sheet);
                      }}
                      className="rounded p-0.5 text-[#64748b] hover:text-[#1e40af]"
                    >
                      <Pencil className="h-2.5 w-2.5" />
                    </button>
                    {sheets.length > 1 && (
                      <button
                        type="button"
                        title="حذف الورقة"
                        aria-label="حذف الورقة"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteSheet(sheet.id);
                        }}
                        className="rounded p-0.5 text-[#64748b] hover:text-rose-600"
                      >
                        <Trash2 className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </span>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={onAddSheet}
            title="إضافة ورقة عمل فارغة جديدة"
            aria-label="إضافة ورقة عمل جديدة"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#475569] hover:bg-white hover:text-[#1e40af] dark:text-[#94a3b8] dark:hover:bg-[#16274d]"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* شريط الحالة السفلي */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-gradient-to-l from-[#0f172a] to-[#1e40af] px-3 py-1.5 text-[11px] font-medium text-white">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-bold">{isEditing ? 'تعديل' : 'جاهز'}</span>

          <span className="hidden rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-bold sm:inline-block">
            صافي الدخل: {formatMoney(summary.netIncome)}
          </span>

          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 text-[10.5px] font-bold',
              unbalancedCount > 0
                ? 'bg-amber-300 text-[#0f172a]'
                : summary.isBalanceSheetBalanced
                ? 'bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300/40'
                : 'bg-white/15 text-white'
            )}
          >
            {lastAuditSummary ||
              (summary.isBalanceSheetBalanced
                ? 'الميزانية متزنة 100%'
                : 'بانتظار قيود متزنة')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            aria-label="شريط إحصائيات الخلايا المحددة"
            className="font-tabular flex flex-wrap items-center gap-3 text-[11px]"
          >
            <span className="hidden sm:inline">
              المتوسط:{' '}
              <strong>
                {stats.numericCount > 0 ? formatMoney(stats.average) : '—'}
              </strong>
            </span>
            <span>
              العدد: <strong>{stats.count}</strong>
            </span>
            <span>
              المجموع:{' '}
              <strong>
                {stats.numericCount > 0 ? formatMoney(stats.sum) : '—'}
              </strong>
            </span>
          </div>

          <div className="hidden items-center gap-1 border-r border-white/25 pr-2.5 sm:flex">
            {[85, 100, 115].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => onZoomChange(z)}
                className={cn(
                  'font-tabular rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold',
                  zoom === z
                    ? 'bg-white text-[#1e40af]'
                    : 'text-white/85 hover:bg-white/15'
                )}
              >
                {z}%
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
