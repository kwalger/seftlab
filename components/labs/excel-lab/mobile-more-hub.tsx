'use client';

import React from 'react';
import {
  BookMarked,
  Compass,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  History,
  Layers,
  Lightbulb,
  ListChecks,
  Share2,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import type {
  IncomeStatementStandard,
  LabViewMode,
} from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface MobileMoreHubProps {
  viewMode: LabViewMode;
  incomeStandard: IncomeStatementStandard;
  isSubmittingReport: boolean;
  onChangeViewMode: (mode: LabViewMode) => void;
  onChangeIncomeStandard: (standard: IncomeStatementStandard) => void;
  onOpenModules: () => void;
  onOpenStandards: (
    section: 'standards' | 'coa' | 'changelog' | 'tests'
  ) => void;
  onOpenKnowledgeHub: () => void;
  onStartWalkthrough: () => void;
  onOpenConcepts: () => void;
  onExportXlsx: () => void;
  onExportPdf: () => void;
  onExportCsv: () => void;
  onShareReportLink: () => void;
  onSubmitReport: () => void;
}

export function MobileMoreHub({
  viewMode,
  incomeStandard,
  isSubmittingReport,
  onChangeViewMode,
  onChangeIncomeStandard,
  onOpenModules,
  onOpenStandards,
  onOpenKnowledgeHub,
  onStartWalkthrough,
  onOpenConcepts,
  onExportXlsx,
  onExportPdf,
  onExportCsv,
  onShareReportLink,
  onSubmitReport,
}: MobileMoreHubProps) {
  return (
    <div className="space-y-4 pb-24">
      {/* تبديل الوضع وقالب القوائم */}
      <section className="space-y-3 rounded-[18px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]">
        <h2 className="text-sm font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
          تخصيص بيئة العمل والقوائم
        </h2>

        <div>
          <p className="mb-1.5 text-xs font-bold text-[#475569] dark:text-[#cbd5e1]">
            وضع العرض:
          </p>
          <div className="grid grid-cols-2 gap-1.5 rounded-[12px] bg-[#f1f5f9] p-1 dark:bg-[#070D1F]">
            <button
              type="button"
              onClick={() => onChangeViewMode('simplified')}
              className={cn(
                'min-h-[44px] rounded-[9px] text-xs font-bold transition-colors',
                viewMode === 'simplified'
                  ? 'bg-[#1e40af] text-white'
                  : 'text-[#334155] dark:text-[#cbd5e1]'
              )}
            >
              الوضع المبسط (بطاقات)
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('advanced')}
              className={cn(
                'min-h-[44px] rounded-[9px] text-xs font-bold transition-colors',
                viewMode === 'advanced'
                  ? 'bg-[#1e40af] text-white'
                  : 'text-[#334155] dark:text-[#cbd5e1]'
              )}
            >
              الوضع المتقدم (جدول Excel)
            </button>
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-bold text-[#475569] dark:text-[#cbd5e1]">
            قالب قائمة الدخل:
          </p>
          <div className="grid grid-cols-2 gap-1.5 rounded-[12px] bg-[#f1f5f9] p-1 dark:bg-[#070D1F]">
            <button
              type="button"
              onClick={() => onChangeIncomeStandard('IAS1')}
              className={cn(
                'min-h-[44px] rounded-[9px] text-xs font-bold transition-colors',
                incomeStandard === 'IAS1'
                  ? 'bg-[#1e40af] text-white'
                  : 'text-[#334155] dark:text-[#cbd5e1]'
              )}
            >
              الحالي (IAS 1)
            </button>
            <button
              type="button"
              onClick={() => onChangeIncomeStandard('IFRS18')}
              className={cn(
                'min-h-[44px] rounded-[9px] text-xs font-bold transition-colors',
                incomeStandard === 'IFRS18'
                  ? 'bg-[#1e40af] text-white'
                  : 'text-[#334155] dark:text-[#cbd5e1]'
              )}
            >
              الجديد (IFRS 18 · 2027)
            </button>
          </div>
        </div>
      </section>

      {/* التعلم والمعايير والتدقيق */}
      <section className="space-y-2 rounded-[18px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]">
        <h2 className="mb-1 text-sm font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
          المناهج، المعايير، وأدوات التحقق
        </h2>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onOpenModules}
            className="flex min-h-[48px] items-center justify-between rounded-[12px] border border-[#bfdbfe] bg-[#eff6ff] px-3.5 text-right text-sm font-bold text-[#1e3a8a] hover:bg-[#dbeafe]"
          >
            <span className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-[#1e40af]" />
              <span>نظام الوحدات التعليمية (1 – 16)</span>
            </span>
            <span className="rounded-full bg-[#1e40af] px-2 py-0.5 text-[10.5px] text-white">
              3 مفعلة
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenStandards('standards')}
            className="flex min-h-[48px] items-center justify-between rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-3.5 text-right text-sm font-bold text-[#0f172a] hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#2563eb]" />
              <span>قسم جديد المعايير (2026 / 2027)</span>
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenKnowledgeHub}
            className="flex min-h-[48px] items-center gap-2 rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-3.5 text-right text-sm font-bold text-[#0f172a] hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
          >
            <BookMarked className="h-5 w-5 text-[#1e40af]" />
            <span>الموسوعة المحاسبية وبنك القوالب</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenStandards('coa')}
            className="flex min-h-[48px] items-center gap-2 rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-3.5 text-right text-sm font-bold text-[#0f172a] hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
          >
            <ListChecks className="h-5 w-5 text-[#1e40af]" />
            <span>دليل الحسابات (20 حساباً)</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenStandards('changelog')}
            className="flex min-h-[48px] items-center gap-2 rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-3.5 text-right text-sm font-bold text-[#0f172a] hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
          >
            <History className="h-5 w-5 text-[#1e40af]" />
            <span>سجل التغييرات بالجلسة</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenStandards('tests')}
            className="flex min-h-[48px] items-center gap-2 rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-3.5 text-right text-sm font-bold text-[#0f172a] hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
          >
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <span>اختبارات التوازن الآلية</span>
          </button>

          <button
            type="button"
            onClick={onStartWalkthrough}
            className="flex min-h-[48px] items-center gap-2 rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-3.5 text-right text-sm font-bold text-[#0f172a] hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
          >
            <Compass className="h-5 w-5 text-[#2563eb]" />
            <span>تشغيل الجولة التعريفية التلقائية</span>
          </button>

          <button
            type="button"
            onClick={onOpenConcepts}
            className="flex min-h-[48px] items-center gap-2 rounded-[12px] border border-[#cbd5e1] bg-[#f8fafc] px-3.5 text-right text-sm font-bold text-[#0f172a] hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
          >
            <Lightbulb className="h-5 w-5 text-amber-500" />
            <span>مفاهيم سريعة للمبتدئين</span>
          </button>
        </div>
      </section>

      {/* التصدير والمشاركة والتسليم */}
      <section className="space-y-2.5 rounded-[18px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]">
        <h2 className="text-sm font-bold text-[#1e3a8a] dark:text-[#93c5fd]">
          تصدير التقارير والمشاركة والتسليم
        </h2>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportXlsx}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[11px] bg-[#1e40af] px-3 text-xs font-bold text-white"
          >
            <Download className="h-4 w-4" />
            <span>تصدير XLSX</span>
          </button>

          <button
            type="button"
            onClick={onExportPdf}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[11px] bg-[#0f172a] px-3 text-xs font-bold text-white"
          >
            <FileText className="h-4 w-4" />
            <span>تقرير PDF رسمي</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[11px] border border-[#cbd5e1] bg-[#f8fafc] px-3 text-xs font-bold text-[#0f172a] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#1e40af]" />
            <span>تصدير CSV</span>
          </button>

          <button
            type="button"
            onClick={onShareReportLink}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-[11px] border border-[#2563eb]/40 bg-[#eff6ff] px-3 text-xs font-bold text-[#1e40af]"
          >
            <Share2 className="h-4 w-4" />
            <span>مشاركة برابط</span>
          </button>
        </div>

        <button
          type="button"
          disabled={isSubmittingReport}
          onClick={onSubmitReport}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-emerald-600 px-4 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          <UploadCloud className="h-4 w-4" />
          <span>
            {isSubmittingReport
              ? 'جارٍ تسليم التقرير...'
              : 'تسليم التقرير النهائي للمحاضر'}
          </span>
        </button>

        <p className="flex items-center gap-1.5 text-[11px] text-[#64748b]">
          <Layers className="h-3.5 w-3.5 shrink-0 text-[#2563eb]" />
          <span>
            يُحفظ عملك تلقائياً في قاعدة IndexedDB المحلية ويعمل بالكامل بدون إنترنت.
          </span>
        </p>
      </section>
    </div>
  );
}
