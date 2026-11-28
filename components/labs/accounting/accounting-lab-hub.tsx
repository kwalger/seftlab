'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { BookOpenCheck, FileSpreadsheet, Scale, Table2 } from 'lucide-react';
import { CycleSimLab } from '@/components/labs/cycle-sim/cycle-sim-lab';
import { useI18n } from '@/lib/i18n';
import { Unit1GuidedLab } from '@/components/labs/accounting/guided-lab/unit1-guided-lab';
import { PracticeLab } from '@/components/labs/practice/practice-lab';
import { cn } from '@/lib/utils';

const ExcelAccountingLab = dynamic(
  () =>
    import('@/components/labs/excel-lab/excel-accounting-lab').then(
      (m) => m.ExcelAccountingLab
    ),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-[24px] border border-[#E2E8F0] bg-white p-10 text-center text-sm font-semibold text-[#64748B] dark:border-[#1E325C] dark:bg-[#0A1630] dark:text-[#94A3B8]">
        جاري تحميل مختبر الدفاتر الحر (Excel)...
      </div>
    ),
  }
);

type HubMode = 'cycle' | 'guided' | 'practice' | 'sandbox';

export function AccountingLabHub() {
  const { pick } = useI18n();
  const [hubMode, setHubMode] = useState<HubMode>('cycle');

  return (
    <div className="space-y-4">
      {/* Top Mode Switcher Strip */}
      <div
        role="tablist"
        aria-label={pick('أوضاع مختبر المحاسبة', 'Accounting Lab Modes')}
        data-testid="accounting-lab-hub-tabs"
        className="flex flex-wrap items-center gap-2 rounded-[20px] border border-[#E2E8F0] bg-white p-2 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={hubMode === 'cycle'}
          onClick={() => setHubMode('cycle')}
          data-testid="accounting-lab-cycle-tab"
          className={cn(
            'flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[14px] px-4 py-2 text-xs font-bold transition-all sm:flex-none sm:text-sm',
            hubMode === 'cycle'
              ? 'bg-[#2F6BFF] text-white shadow-xs'
              : 'text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#070D1F]'
          )}
        >
          <Scale className="h-4 w-4 shrink-0" />
          <span className="sm:hidden">{pick('محاكاة الدورة', 'Cycle Sim')}</span>
          <span className="hidden sm:inline">
            {pick('محاكاة الدورة المحاسبية الكاملة', 'Full Accounting Cycle Simulation')}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={hubMode === 'guided'}
          onClick={() => setHubMode('guided')}
          className={cn(
            'flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[14px] px-4 py-2 text-xs font-bold transition-all sm:flex-none sm:text-sm',
            hubMode === 'guided'
              ? 'bg-[#2F6BFF] text-white shadow-xs'
              : 'text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#070D1F]'
          )}
        >
          <BookOpenCheck className="h-4 w-4 shrink-0" />
          <span className="sm:hidden">{pick('الشرح', 'Guided')}</span>
          <span className="hidden sm:inline">
            {pick(
              'الشرح المبسط والمختبر التطبيقي (الوحدة 1)',
              'Guided Learn & Practice Lab (Unit 1)'
            )}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={hubMode === 'practice'}
          onClick={() => setHubMode('practice')}
          data-testid="accounting-lab-practice-tab"
          className={cn(
            'flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[14px] px-4 py-2 text-xs font-bold transition-all sm:flex-none sm:text-sm',
            hubMode === 'practice'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#070D1F]'
          )}
        >
          <Table2 className="h-4 w-4 shrink-0" />
          <span className="sm:hidden">{pick('التطبيق العملي', 'Practice')}</span>
          <span className="hidden sm:inline">
            {pick('مختبر التطبيق العملي (محاسبة 1 و2)', 'Hands-on Practice Lab (Acc 1 & 2)')}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={hubMode === 'sandbox'}
          onClick={() => setHubMode('sandbox')}
          className={cn(
            'flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-[14px] px-4 py-2 text-xs font-bold transition-all sm:flex-none sm:text-sm',
            hubMode === 'sandbox'
              ? 'bg-[#0A1630] text-white shadow-xs dark:bg-[#1E3A8A]'
              : 'text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#070D1F]'
          )}
        >
          <FileSpreadsheet className="h-4 w-4 shrink-0" />
          <span className="sm:hidden">{pick('Excel', 'Excel')}</span>
          <span className="hidden sm:inline">
            {pick('مختبر الدفاتر الحر (Excel)', 'Free Ledger Workspace (Excel)')}
          </span>
        </button>
      </div>

      {hubMode === 'cycle' && <CycleSimLab />}
      {hubMode === 'guided' && <Unit1GuidedLab onOpenExcelSandbox={() => setHubMode('sandbox')} />}
      {hubMode === 'practice' && <PracticeLab />}
      {hubMode === 'sandbox' && <ExcelAccountingLab />}
    </div>
  );
}
