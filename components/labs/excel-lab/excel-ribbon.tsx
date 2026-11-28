'use client';

import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowLeftRight,
  Bold,
  BookMarked,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Columns3,
  Compass,
  Download,
  Eraser,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Grid2x2,
  History,
  Italic,
  Layers,
  Lightbulb,
  Maximize2,
  Minimize2,
  Paintbrush,
  Plus,
  Redo2,
  RefreshCw,
  RotateCcw,
  Rows3,
  Send,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Table2,
  Underline,
  Undo2,
  UploadCloud,
} from 'lucide-react';
import { ACCOUNTING1_CHART_OF_ACCOUNTS } from '@/lib/labs/accounting1/chart-of-accounts';
import { useI18n } from '@/lib/i18n';
import type {
  CellAlign,
  CellBorderPreset,
  CellNumberFormat,
  CellStyle,
  CellStylePresetId,
  IncomeStatementStandard,
  LabViewMode,
  RibbonTabId,
  StyleApplyScope,
  TemplatePresetId,
} from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface ExcelRibbonProps {
  viewMode: LabViewMode;
  incomeStandard: IncomeStatementStandard;
  ribbonTab: RibbonTabId;
  activeStyle: CellStyle;
  canUndo: boolean;
  canRedo: boolean;
  isFullscreen: boolean;
  isMergedSelection: boolean;
  autoSyncEnabled: boolean;
  lastSavedAt: string | null;
  unbalancedCount: number;
  isSubmittingReport: boolean;
  activeTourTarget: string | null;
  onChangeViewMode: (mode: LabViewMode) => void;
  onChangeIncomeStandard: (standard: IncomeStatementStandard) => void;
  onSelectTab: (tab: RibbonTabId) => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleFullscreen: () => void;
  onToggleAutoSync: () => void;
  onApplyStyle: (patch: Partial<CellStyle>) => void;
  onApplySmartStylePreset: (
    preset: CellStylePresetId,
    scope: StyleApplyScope
  ) => void;
  onApplyBorder: (preset: CellBorderPreset) => void;
  onToggleMerge: () => void;
  onPostToLedger: () => void;
  onRunBalanceAudit: () => void;
  onClearAuditHighlights: () => void;
  onExportXlsx: () => void;
  onExportPdf: () => void;
  onExportCsv: () => void;
  onShareReportLink: () => void;
  onSubmitReport: () => void;
  onInsertRow: () => void;
  onInsertCol: () => void;
  onInsertJournalTemplate: (kind: 'simple' | 'compound') => void;
  onAddNewSheet: () => void;
  onInsertFormulaSnippet: (formula: string) => void;
  onInsertAccountText: (text: string) => void;
  onLoadPreset: (preset: TemplatePresetId) => void;
  onOpenKnowledgeHub: () => void;
  onOpenModules: () => void;
  onOpenStandards: (
    section: 'standards' | 'coa' | 'changelog' | 'tests'
  ) => void;
  onStartWalkthrough: () => void;
  onOpenBeginnerConcepts: () => void;
}

const RIBBON_TABS: Array<{ id: RibbonTabId; label: string }> = [
  { id: 'file', label: 'ملف وتصدير' },
  { id: 'home', label: 'الشريط الرئيسي' },
  { id: 'insert', label: 'إدراج' },
  { id: 'formulas', label: 'صيغ' },
  { id: 'data', label: 'التكامل والتدقيق' },
];

const SMART_STYLE_PRESETS: Array<{
  id: CellStylePresetId;
  label: string;
  hint: string;
  swatchBg: string;
  swatchBorder: string;
}> = [
  {
    id: 'balanced',
    label: 'أخضر هادئ — متزن / صحيح',
    hint: 'للقيم المطابقة والمتزنة',
    swatchBg: '#ecfdf5',
    swatchBorder: '#10b981',
  },
  {
    id: 'warning',
    label: 'أصفر هادئ — تنبيه / مراجعة',
    hint: 'للملاحظات وبنود قيد التدقيق',
    swatchBg: '#fffbeb',
    swatchBorder: '#f59e0b',
  },
  {
    id: 'error',
    label: 'أحمر هادئ — خلل / غير متزن',
    hint: 'للأخطاء والقيود غير المتزنة',
    swatchBg: '#fff1f2',
    swatchBorder: '#f43f5e',
  },
  {
    id: 'header',
    label: 'أزرق ملكي — عنوان / ترويسة',
    hint: 'لترويسات الجداول والأقسام',
    swatchBg: '#1e40af',
    swatchBorder: '#1e3a8a',
  },
  {
    id: 'accent',
    label: 'أزرق سماوي — تمييز أكاديمي',
    hint: 'لإبراز المجاميع والنتائج',
    swatchBg: '#eff6ff',
    swatchBorder: '#3b82f6',
  },
  {
    id: 'clear',
    label: 'إعادة التعيين (تنظيف التلوين)',
    hint: 'إرجاع الخلفية البيضاء النظيفة',
    swatchBg: '#ffffff',
    swatchBorder: '#cbd5e1',
  },
];

export function ExcelRibbon({
  viewMode,
  incomeStandard,
  ribbonTab,
  activeStyle,
  canUndo,
  canRedo,
  isFullscreen,
  isMergedSelection,
  autoSyncEnabled,
  lastSavedAt,
  unbalancedCount,
  isSubmittingReport,
  activeTourTarget,
  onChangeViewMode,
  onChangeIncomeStandard,
  onSelectTab,
  onUndo,
  onRedo,
  onToggleFullscreen,
  onToggleAutoSync,
  onApplyStyle,
  onApplySmartStylePreset,
  onApplyBorder,
  onToggleMerge,
  onPostToLedger,
  onRunBalanceAudit,
  onClearAuditHighlights,
  onExportXlsx,
  onExportPdf,
  onExportCsv,
  onShareReportLink,
  onSubmitReport,
  onInsertRow,
  onInsertCol,
  onInsertJournalTemplate,
  onAddNewSheet,
  onInsertFormulaSnippet,
  onInsertAccountText,
  onLoadPreset,
  onOpenKnowledgeHub,
  onOpenModules,
  onOpenStandards,
  onStartWalkthrough,
  onOpenBeginnerConcepts,
}: ExcelRibbonProps) {
  const { pick } = useI18n();
  const [openMenu, setOpenMenu] = useState<'styler' | 'border' | 'coa' | null>(
    null
  );
  const [styleScope, setStyleScope] = useState<StyleApplyScope>('selection');
  const isAdvanced = viewMode === 'advanced';
  const showAdvancedLg = isAdvanced ? 'lg:inline-flex' : '';

  const toggleMenu = (m: 'styler' | 'border' | 'coa') => {
    setOpenMenu((prev) => (prev === m ? null : m));
  };

  return (
    <header className="select-none border-b border-[#cbd5e1] bg-[#f8fafc] dark:border-[#1e325c] dark:bg-[#0B1733]">
      {/* شريط العنوان الأسود العلوي بنص أبيض متناسق ومنظم دون تكدس */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#090B10] px-3 py-2 text-white">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-white/12 text-xs font-extrabold text-white ring-1 ring-white/25">
              SL
            </span>
            <div className="flex min-w-0 items-center gap-2">
              <span className="truncate text-xs font-extrabold tracking-wide text-white sm:text-sm">
                {pick('مختبر المحاسبة', 'Accounting Lab')}
              </span>
              <span className="hidden rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-bold text-white md:inline-block">
                {autoSyncEnabled
                  ? pick('ترحيل لحظي', 'Live Sync')
                  : pick('ترحيل يدوي', 'Manual')}
              </span>
            </div>
          </div>

          <span className="hidden items-center gap-1 rounded-full bg-white/12 px-2 py-0.5 text-[10.5px] font-medium text-white xl:inline-flex">
            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
            <span>
              {lastSavedAt
                ? pick('محفوظ محلياً (IndexedDB)', 'Saved Locally (IndexedDB)')
                : pick('جاهز دون إنترنت', 'Offline Ready')}
            </span>
          </span>

          <div className="flex shrink-0 items-center gap-0.5 border-s border-white/20 ps-2">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title={pick('تراجع', 'Undo')}
              aria-label={pick('تراجع', 'Undo')}
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[8px] text-white hover:bg-white/15 disabled:opacity-40 sm:min-h-[34px] sm:min-w-[34px]"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title={pick('إعادة', 'Redo')}
              aria-label={pick('إعادة', 'Redo')}
              className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-[8px] text-white hover:bg-white/15 disabled:opacity-40 sm:min-h-[34px] sm:min-w-[34px]"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* أدوات سريعة على الهيدر */}
        <div className="flex shrink-0 items-center gap-1.5">
          {/* تبديل الوضع المبسط / المتقدم */}
          <button
            type="button"
            onClick={() =>
              onChangeViewMode(
                viewMode === 'simplified' ? 'advanced' : 'simplified'
              )
            }
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-[9px] bg-[#2563eb] px-3 text-xs font-bold text-white hover:bg-[#1d4ed8] sm:min-h-[32px] sm:px-2.5"
          >
            <Layers className="h-3.5 w-3.5 shrink-0 text-white" />
            <span className="whitespace-nowrap">
              {viewMode === 'simplified'
                ? pick('الوضع المتقدم', 'Advanced')
                : pick('الوضع المبسط', 'Simple Mode')}
            </span>
          </button>

          {/* تبديل قالب IAS 1 / IFRS 18 */}
          <button
            type="button"
            onClick={() =>
              onChangeIncomeStandard(
                incomeStandard === 'IAS1' ? 'IFRS18' : 'IAS1'
              )
            }
            title={pick(
              'تبديل قالب قائمة الدخل بين IAS 1 و IFRS 18',
              'Switch Income Statement template between IAS 1 & IFRS 18'
            )}
            className="hidden min-h-[32px] items-center gap-1 rounded-[8px] bg-white/12 px-2.5 text-[11px] font-bold text-white hover:bg-white/22 xl:inline-flex"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-white" />
            <span>
              {incomeStandard === 'IAS1'
                ? pick('IAS 1 الحالي', 'IAS 1')
                : 'IFRS 18 (2027)'}
            </span>
          </button>

          {/* الوحدات (1-16) */}
          <button
            type="button"
            onClick={onOpenModules}
            className={cn(
              'hidden min-h-[32px] items-center gap-1 rounded-[8px] bg-white/12 px-2.5 text-[11px] font-bold text-white hover:bg-white/22 xl:inline-flex',
              showAdvancedLg
            )}
          >
            <GraduationCap className="h-3.5 w-3.5 text-white" />
            <span>{pick('الوحدات (1-16)', 'Units (1-16)')}</span>
          </button>

          {/* جديد المعايير 2026/2027 */}
          <button
            type="button"
            onClick={() => onOpenStandards('standards')}
            className="hidden min-h-[32px] items-center gap-1 rounded-[8px] bg-white/12 px-2.5 text-[11px] font-bold text-white hover:bg-white/22 xl:inline-flex"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>{pick('جديد 2026/27', '2026/27 Updates')}</span>
          </button>

          <button
            type="button"
            data-lab-tour="knowledge-hub"
            onClick={onOpenKnowledgeHub}
            className={cn(
              'hidden min-h-[32px] items-center gap-1 rounded-[8px] bg-white/12 px-2.5 text-[11px] font-bold text-white hover:bg-white/22 xl:inline-flex',
              activeTourTarget === 'knowledge-hub' &&
                'ring-2 ring-amber-300 ring-offset-1 ring-offset-[#090B10]'
            )}
          >
            <BookMarked className="h-3.5 w-3.5 text-white" />
            <span>{pick('الموسوعة', 'Encyclopedia')}</span>
          </button>

          <button
            type="button"
            onClick={onStartWalkthrough}
            className="hidden min-h-[32px] items-center gap-1 rounded-[8px] bg-white/12 px-2.5 text-[11px] font-bold text-white hover:bg-white/22 xl:inline-flex"
          >
            <Compass className="h-3.5 w-3.5 text-white" />
            <span>{pick('الدليل', 'Guide')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenBeginnerConcepts}
            className="hidden min-h-[32px] items-center gap-1 rounded-[8px] bg-white/12 px-2.5 text-[11px] font-bold text-white hover:bg-white/22 xl:inline-flex"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-300" />
            <span>{pick('مفاهيم', 'Concepts')}</span>
          </button>

          <button
            type="button"
            data-lab-tour="balance-bar"
            onClick={onRunBalanceAudit}
            className={cn(
              'hidden min-h-[32px] items-center gap-1 rounded-[8px] px-2.5 text-[11px] font-bold transition-colors md:inline-flex',
              unbalancedCount > 0
                ? 'bg-amber-400 text-[#0f172a] hover:bg-amber-300'
                : 'bg-white/12 text-white hover:bg-white/22',
              activeTourTarget === 'balance-bar' &&
                'ring-2 ring-amber-300 ring-offset-1 ring-offset-[#090B10]'
            )}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>
              {pick('فحص التوازن', 'Balance')}
              {unbalancedCount > 0 ? ` (${unbalancedCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            data-lab-tour="auto-integration"
            onClick={onPostToLedger}
            className={cn(
              'hidden min-h-[32px] items-center gap-1 rounded-[8px] bg-[#2563eb] px-2.5 text-[11px] font-extrabold text-white shadow-xs hover:bg-[#1d4ed8] xl:inline-flex',
              showAdvancedLg,
              activeTourTarget === 'auto-integration' &&
                'ring-2 ring-amber-300 ring-offset-1 ring-offset-[#090B10]'
            )}
          >
            <Send className="h-3.5 w-3.5" />
            <span>{pick('ترحيل', 'Post')}</span>
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            title={
              isFullscreen
                ? pick('إغلاق ملء الشاشة', 'Exit Fullscreen')
                : pick('تمديد ملء الشاشة', 'Fullscreen')
            }
            aria-label={
              isFullscreen
                ? pick('إغلاق ملء الشاشة', 'Exit Fullscreen')
                : pick('ملء الشاشة', 'Fullscreen')
            }
            className={cn(
              'hidden h-8 w-8 items-center justify-center rounded-[8px] bg-white/12 text-white hover:bg-white/25 xl:flex',
              isAdvanced ? 'lg:flex' : ''
            )}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* شريط أدوات الـ Ribbon المتقدم (يظهر في الوضع المتقدم فقط ليبقى الوضع المبسط نظيفاً وهادئاً) */}
      {viewMode === 'advanced' && (
        <>
          <nav
            aria-label="تبويبات شريط المختبر"
            className="no-scrollbar flex flex-nowrap items-center gap-1 overflow-x-auto bg-[#1e3a8a] px-3 pt-0.5 text-xs"
          >
            {RIBBON_TABS.map((tab) => {
              const active = ribbonTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(tab.id);
                    setOpenMenu(null);
                  }}
                  className={cn(
                    'min-h-[40px] shrink-0 whitespace-nowrap rounded-t-[8px] px-3 py-1.5 text-xs font-bold transition-colors',
                    active
                      ? 'bg-[#f8fafc] text-[#1e40af] shadow-xs dark:bg-[#0B1733] dark:text-[#60a5fa]'
                      : 'text-blue-100/90 hover:bg-white/15 hover:text-white'
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="relative flex min-h-[54px] flex-wrap items-center gap-2 px-3 py-2 text-xs text-[#1e293b] dark:text-[#e2e8f0]">
            {ribbonTab === 'home' && (
              <>
                <div className="flex items-center gap-1 border-l border-[#cbd5e1] pl-2 dark:border-[#1e325c]">
                  <button
                    type="button"
                    onClick={() => onApplyStyle({ bold: !activeStyle.bold })}
                    title="غامق"
                    aria-label="غامق"
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-[7px] border border-transparent hover:bg-white dark:hover:bg-[#16274d]',
                      activeStyle.bold &&
                        'border-[#2563eb]/40 bg-[#dbeafe] text-[#1e40af]'
                    )}
                  >
                    <Bold className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onApplyStyle({ italic: !activeStyle.italic })}
                    title="مائل"
                    aria-label="مائل"
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-[7px] border border-transparent hover:bg-white dark:hover:bg-[#16274d]',
                      activeStyle.italic &&
                        'border-[#2563eb]/40 bg-[#dbeafe] text-[#1e40af]'
                    )}
                  >
                    <Italic className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onApplyStyle({ underline: !activeStyle.underline })
                    }
                    title="تسطير"
                    aria-label="تسطير"
                    className={cn(
                      'flex h-9 w-9 items-center justify-center rounded-[7px] border border-transparent hover:bg-white dark:hover:bg-[#16274d]',
                      activeStyle.underline &&
                        'border-[#2563eb]/40 bg-[#dbeafe] text-[#1e40af]'
                    )}
                  >
                    <Underline className="h-3.5 w-3.5" />
                  </button>

                  <select
                    aria-label="حجم الخط"
                    value={activeStyle.fontSize || 12}
                    onChange={(e) =>
                      onApplyStyle({
                        fontSize: Number(e.target.value) as 11 | 12 | 14 | 16,
                      })
                    }
                    className="font-tabular h-9 rounded-[7px] border border-[#cbd5e1] bg-white px-1.5 text-xs font-bold text-[#0f172a] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-white"
                  >
                    <option value={11}>11</option>
                    <option value={12}>12</option>
                    <option value={14}>14</option>
                    <option value={16}>16</option>
                  </select>

                  <div className="relative" data-lab-tour="cell-styler">
                    <button
                      type="button"
                      onClick={() => toggleMenu('styler')}
                      className={cn(
                        'inline-flex h-9 items-center gap-1.5 rounded-[7px] border px-2.5 text-[11px] font-extrabold transition-all',
                        openMenu === 'styler'
                          ? 'border-[#1e40af] bg-[#eff6ff] text-[#1e40af]'
                          : 'border-[#cbd5e1] bg-white text-[#1e3a8a] hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-[#93c5fd]',
                        activeTourTarget === 'cell-styler' &&
                          'ring-2 ring-[#2563eb]'
                      )}
                    >
                      <Paintbrush className="h-3.5 w-3.5 text-[#2563eb]" />
                      <span>تلوين سريع</span>
                    </button>

                    {openMenu === 'styler' && (
                      <div className="absolute right-0 top-full z-50 mt-1.5 w-72 rounded-[12px] border border-[#cbd5e1] bg-white p-2.5 shadow-2xl dark:border-[#1e325c] dark:bg-[#0A1630]">
                        <div className="mb-2 flex items-center justify-between gap-2 border-b border-[#e2e8f0] pb-2 dark:border-[#1e325c]">
                          <span className="text-[11px] font-extrabold text-[#0f172a] dark:text-white">
                            تطبيق على:
                          </span>
                          <div className="flex items-center gap-1 rounded-full bg-[#f1f5f9] p-0.5 dark:bg-[#070D1F]">
                            <button
                              type="button"
                              onClick={() => setStyleScope('selection')}
                              className={cn(
                                'rounded-full px-2.5 py-0.5 text-[10.5px] font-bold transition-colors',
                                styleScope === 'selection'
                                  ? 'bg-[#1e40af] text-white'
                                  : 'text-[#475569] dark:text-[#cbd5e1]'
                              )}
                            >
                              الخلية المحددة
                            </button>
                            <button
                              type="button"
                              onClick={() => setStyleScope('row')}
                              className={cn(
                                'rounded-full px-2.5 py-0.5 text-[10.5px] font-bold transition-colors',
                                styleScope === 'row'
                                  ? 'bg-[#1e40af] text-white'
                                  : 'text-[#475569] dark:text-[#cbd5e1]'
                              )}
                            >
                              الصف كاملاً
                            </button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          {SMART_STYLE_PRESETS.map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                onApplySmartStylePreset(preset.id, styleScope);
                                setOpenMenu(null);
                              }}
                              className="flex w-full items-center gap-2.5 rounded-[8px] px-2 py-1.5 text-right transition-colors hover:bg-[#eff6ff] dark:hover:bg-[#16274d]"
                            >
                              <span
                                className="h-5 w-5 shrink-0 rounded-[6px] border-2"
                                style={{
                                  backgroundColor: preset.swatchBg,
                                  borderColor: preset.swatchBorder,
                                }}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[11px] font-bold text-[#0f172a] dark:text-white">
                                  {preset.label}
                                </p>
                                <p className="truncate text-[10px] text-[#64748b]">
                                  {preset.hint}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="relative hidden sm:block">
                    <button
                      type="button"
                      onClick={() => toggleMenu('border')}
                      className="flex h-9 items-center gap-1 rounded-[7px] border border-[#cbd5e1] bg-white px-2 text-[11px] font-bold hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F]"
                    >
                      <Grid2x2 className="h-3.5 w-3.5 text-[#1e40af]" />
                      <span>حدود</span>
                    </button>
                    {openMenu === 'border' && (
                      <div className="absolute right-0 top-full z-50 mt-1.5 w-48 rounded-[10px] border border-[#cbd5e1] bg-white p-1.5 shadow-xl dark:border-[#1e325c] dark:bg-[#0A1630]">
                        {[
                          { id: 'all' as const, label: 'كافة الحدود' },
                          { id: 'outer' as const, label: 'حدود خارجية' },
                          { id: 'double-bottom' as const, label: 'حد أسفل مزدوج' },
                          { id: 't-top' as const, label: 'حد علوي سميك' },
                          { id: 'none' as const, label: 'بلا حدود' },
                        ].map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              onApplyBorder(b.id);
                              setOpenMenu(null);
                            }}
                            className="flex w-full items-center rounded-[7px] px-2.5 py-1.5 text-right text-xs font-medium hover:bg-[#eff6ff] hover:text-[#1e40af] dark:hover:bg-[#16274d]"
                          >
                            {b.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="hidden items-center gap-1 border-l border-[#cbd5e1] pl-2 md:flex dark:border-[#1e325c]">
                  {(
                    [
                      { id: 'right', icon: AlignRight, title: 'يمين' },
                      { id: 'center', icon: AlignCenter, title: 'توسيط' },
                      { id: 'left', icon: AlignLeft, title: 'يسار' },
                    ] as Array<{
                      id: CellAlign;
                      icon: typeof AlignRight;
                      title: string;
                    }>
                  ).map((al) => {
                    const Icon = al.icon;
                    return (
                      <button
                        key={al.id}
                        type="button"
                        title={al.title}
                        aria-label={al.title}
                        onClick={() => onApplyStyle({ align: al.id })}
                        className={cn(
                          'flex h-9 w-9 items-center justify-center rounded-[7px] border border-transparent hover:bg-white dark:hover:bg-[#16274d]',
                          activeStyle.align === al.id &&
                            'border-[#2563eb]/40 bg-[#dbeafe] text-[#1e40af]'
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={onToggleMerge}
                    className={cn(
                      'inline-flex h-9 items-center gap-1 rounded-[7px] border px-2 text-[11px] font-bold',
                      isMergedSelection
                        ? 'border-[#2563eb] bg-[#dbeafe] text-[#1e40af]'
                        : 'border-[#cbd5e1] bg-white hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F]'
                    )}
                  >
                    <Table2 className="h-3.5 w-3.5" />
                    <span>دمج</span>
                  </button>
                </div>

                <div className="hidden items-center gap-1 border-l border-[#cbd5e1] pl-2 xl:flex dark:border-[#1e325c]">
                  {(
                    [
                      { id: 'jod', label: 'د.أ' },
                      { id: 'usd', label: '$' },
                      { id: 'number', label: '0,000' },
                      { id: 'general', label: 'عام' },
                    ] as Array<{ id: CellNumberFormat; label: string }>
                  ).map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => onApplyStyle({ numberFormat: fmt.id })}
                      className={cn(
                        'h-9 rounded-[7px] border px-2 text-[11px] font-bold',
                        (activeStyle.numberFormat || 'general') === fmt.id
                          ? 'border-[#2563eb] bg-[#dbeafe] text-[#1e40af]'
                          : 'border-[#cbd5e1] bg-white hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#070D1F]'
                      )}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>

                <div className="relative flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleMenu('coa')}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#2563eb]/40 bg-white px-2.5 text-[11px] font-extrabold text-[#1e40af] hover:bg-[#eff6ff] dark:bg-[#070D1F] dark:text-[#93c5fd]"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>إدراج حساب بالخلية</span>
                  </button>
                  {openMenu === 'coa' && (
                    <div className="absolute right-0 top-full z-50 mt-1.5 max-h-72 w-72 overflow-y-auto rounded-[12px] border border-[#cbd5e1] bg-white p-1.5 shadow-2xl dark:border-[#1e325c] dark:bg-[#0A1630]">
                      <p className="px-2 py-1 text-[10.5px] font-bold text-[#64748B]">
                        اختر حساباً لإدراجه بالخلية المحددة:
                      </p>
                      {ACCOUNTING1_CHART_OF_ACCOUNTS.map((acc) => (
                        <div
                          key={acc.id}
                          className="flex items-center justify-between gap-1 rounded-[8px] px-2 py-1 text-xs hover:bg-[#eff6ff] dark:hover:bg-[#16274d]"
                        >
                          <span className="font-semibold">
                            {acc.code} · {acc.nameAr}
                          </span>
                          <span className="flex gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onInsertAccountText(`من حـ/ ${acc.nameAr}`);
                                setOpenMenu(null);
                              }}
                              className="rounded-[5px] bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700"
                            >
                              من حـ/
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onInsertAccountText(`إلى حـ/ ${acc.nameAr}`);
                                setOpenMenu(null);
                              }}
                              className="rounded-[5px] bg-[#2563eb]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#1e40af]"
                            >
                              إلى حـ/
                            </button>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            {ribbonTab === 'file' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onLoadPreset('comprehensive')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#2563eb]/40 bg-[#eff6ff] px-3 text-xs font-extrabold text-[#1e40af]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>القالب الأكاديمي الشامل</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLoadPreset('capital')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#1e40af]" />
                  <span>تكوين رأس المال</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLoadPreset('services_2026')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <span>شركة خدمات 2026</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLoadPreset('blank')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-rose-600" />
                  <span>دفتر فارغ</span>
                </button>

                <button
                  type="button"
                  onClick={onExportXlsx}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] bg-[#1e40af] px-3 text-xs font-bold text-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>تصدير XLSX</span>
                </button>

                <button
                  type="button"
                  onClick={onExportPdf}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] bg-[#0f172a] px-3 text-xs font-bold text-white"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>تقرير PDF رسمي</span>
                </button>

                <button
                  type="button"
                  onClick={onExportCsv}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-2.5 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <span>CSV</span>
                </button>

                <button
                  type="button"
                  onClick={onShareReportLink}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#2563eb]/40 bg-[#eff6ff] px-3 text-xs font-bold text-[#1e40af]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>مشاركة برابط</span>
                </button>

                <button
                  type="button"
                  disabled={isSubmittingReport}
                  onClick={onSubmitReport}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] bg-emerald-600 px-3 text-xs font-extrabold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <UploadCloud className="h-3.5 w-3.5" />
                  <span>
                    {isSubmittingReport
                      ? 'جارٍ التسليم...'
                      : 'تسليم التقرير النهائي'}
                  </span>
                </button>
              </div>
            )}

            {ribbonTab === 'insert' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onInsertRow}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <Rows3 className="h-3.5 w-3.5 text-[#1e40af]" />
                  <span>إدراج صف أسفل التحديد</span>
                </button>
                <button
                  type="button"
                  onClick={onInsertCol}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <Columns3 className="h-3.5 w-3.5 text-[#1e40af]" />
                  <span>إدراج عمود إضافي آمن</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInsertJournalTemplate('simple')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#2563eb]/40 bg-[#eff6ff] px-3 text-xs font-bold text-[#1e40af]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>قيد بسيط</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInsertJournalTemplate('compound')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#2563eb]/40 bg-[#eff6ff] px-3 text-xs font-bold text-[#1e40af]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>قيد مركب</span>
                </button>
                <button
                  type="button"
                  onClick={onAddNewSheet}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>ورقة جديدة</span>
                </button>
              </div>
            )}

            {ribbonTab === 'formulas' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onInsertFormulaSnippet('=SUM(C3:C25)')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#2563eb]/40 bg-[#eff6ff] px-3 text-xs font-bold text-[#1e40af]"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  <span>=SUM المدين</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInsertFormulaSnippet('=SUM(D3:D25)')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <span>=SUM الدائن</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInsertFormulaSnippet('=AVERAGE(C3:C25)')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <span>=AVERAGE المتوسط</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onInsertFormulaSnippet('=IF(C26=D26,"متزن","غير متزن!")')
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <span>=IF التوازن</span>
                </button>
              </div>
            )}

            {ribbonTab === 'data' && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleAutoSync}
                  className={cn(
                    'inline-flex h-9 items-center gap-1.5 rounded-[7px] border px-3 text-xs font-extrabold',
                    autoSyncEnabled
                      ? 'border-[#1e40af] bg-[#eff6ff] text-[#1e40af]'
                      : 'border-[#cbd5e1] bg-white text-[#475569]'
                  )}
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#2563eb]" />
                  <span>
                    {autoSyncEnabled
                      ? 'التكامل التلقائي الحي: مفعّل'
                      : 'التكامل التلقائي: متوقف'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onRunBalanceAudit}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] bg-[#1e40af] px-3 text-xs font-bold text-white"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  <span>فحص توازن القيود</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenStandards('coa')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <BookOpen className="h-3.5 w-3.5 text-[#1e40af]" />
                  <span>دليل الحسابات</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenStandards('changelog')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <History className="h-3.5 w-3.5 text-[#1e40af]" />
                  <span>سجل التغييرات</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenStandards('tests')}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-emerald-400 bg-emerald-50 px-3 text-xs font-bold text-emerald-800"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>اختبارات التوازن الآلية</span>
                </button>

                <button
                  type="button"
                  onClick={onClearAuditHighlights}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[7px] border border-[#cbd5e1] bg-white px-3 text-xs font-semibold dark:border-[#1e325c] dark:bg-[#070D1F]"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>إزالة التظليل</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </header>
  );
}
