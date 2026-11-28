'use client';

import React from 'react';
import {
  BookOpenCheck,
  FileSpreadsheet,
  LayoutGrid,
  PieChart,
  Scale,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import type { MobilePrimaryTab } from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface MobileBottomNav5Props {
  activeTab: MobilePrimaryTab;
  onSelectTab: (tab: MobilePrimaryTab) => void;
}

export function MobileBottomNav5({
  activeTab,
  onSelectTab,
}: MobileBottomNav5Props) {
  const { pick } = useI18n();

  const tabs: Array<{
    id: MobilePrimaryTab;
    label: string;
    icon: typeof BookOpenCheck;
  }> = [
    { id: 'journal', label: pick('اليومية', 'Journal'), icon: BookOpenCheck },
    { id: 'ledger', label: pick('الأستاذ', 'Ledger'), icon: FileSpreadsheet },
    { id: 'trial-balance', label: pick('الميزان', 'Trial Bal.'), icon: Scale },
    { id: 'statements', label: pick('القوائم', 'Reports'), icon: PieChart },
    { id: 'more', label: pick('المزيد', 'More'), icon: LayoutGrid },
  ];

  return (
    <nav
      aria-label={pick('التنقل السفلي للمختبر', 'Lab bottom navigation')}
      data-mobile-accounting-dock="true"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#cbd5e1] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_28px_rgba(15,23,42,0.12)] backdrop-blur-xl lg:hidden dark:border-[#1e325c] dark:bg-[#0A1630]/95"
    >
      <div className="grid grid-cols-5 items-center gap-1 px-1.5 py-1.5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-[12px] px-1 text-xs font-bold transition-colors',
                isActive
                  ? 'bg-[#1e40af] text-white shadow-xs'
                  : 'text-[#475569] hover:bg-[#eff6ff] hover:text-[#1e40af] dark:text-[#cbd5e1] dark:hover:bg-[#0f1f42]'
              )}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="truncate text-[11px]">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
