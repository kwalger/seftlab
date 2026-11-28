'use client';

import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  History,
  ListChecks,
  ShieldCheck,
  X,
} from 'lucide-react';
import standardsDataset from '@/data/accounting-standards-2026-2027.json';
import {
  ACCOUNTING1_CHART_OF_ACCOUNTS,
  getAccountsGroupedByCategory,
} from '@/lib/labs/accounting1/chart-of-accounts';
import {
  runDoubleEntryInvariantTests,
  type InvariantTestSuiteReport,
} from '@/lib/labs/excel-lab/accounting-invariants';
import type {
  ChangeLogItem,
  IncomeStatementStandard,
} from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface StandardsUpdatesDrawerProps {
  open: boolean;
  initialSection?: 'standards' | 'coa' | 'changelog' | 'tests';
  incomeStandard: IncomeStatementStandard;
  changeLog: ChangeLogItem[];
  onClose: () => void;
  onChangeIncomeStandard: (standard: IncomeStatementStandard) => void;
}

export function StandardsUpdatesDrawer({
  open,
  initialSection = 'standards',
  incomeStandard,
  changeLog,
  onClose,
  onChangeIncomeStandard,
}: StandardsUpdatesDrawerProps) {
  const [section, setSection] = useState<'standards' | 'coa' | 'changelog' | 'tests'>(
    initialSection
  );
  const [testReport, setTestReport] = useState<InvariantTestSuiteReport | null>(
    null
  );

  // مزامنة التبويب المبدئي عند الفتح
  const sessionKey = `${open}-${initialSection}`;
  const [prevKey, setPrevKey] = useState(sessionKey);
  if (sessionKey !== prevKey) {
    setPrevKey(sessionKey);
    if (open) {
      setSection(initialSection);
    }
  }

  if (!open) return null;

  const groupedAccounts = getAccountsGroupedByCategory();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="جديد المعايير 2026 و2027 ودليل الحسابات والتدقيق"
      className="fixed inset-0 z-[80] flex justify-start bg-[#0f172a]/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-[#cbd5e1] bg-[#f8fafc] shadow-2xl dark:border-[#1e325c] dark:bg-[#070D1F]"
      >
        <div className="bg-gradient-to-l from-[#0f172a] via-[#1e3a8a] to-[#1e40af] px-4 py-3.5 text-white">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold">
                مركز المعايير 2026–2027 ودليل الحسابات والتحقق
              </h2>
              <p className="mt-0.5 text-xs text-blue-100">
                آخر مراجعة للبيانات: {standardsDataset.lastReviewed} · إصدار{' '}
                {standardsDataset.schemaVersion}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المركز"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] bg-white/15 hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {[
              { id: 'standards' as const, label: 'جديد المعايير', icon: BookOpen },
              { id: 'coa' as const, label: 'دليل الحسابات', icon: ListChecks },
              { id: 'changelog' as const, label: 'سجل التغييرات', icon: History },
              { id: 'tests' as const, label: 'اختبار التوازن', icon: ShieldCheck },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSection(t.id)}
                  className={cn(
                    'flex min-h-[44px] items-center justify-center gap-1.5 rounded-[10px] px-2 text-xs font-bold transition-colors',
                    section === t.id
                      ? 'bg-white text-[#1e40af]'
                      : 'bg-white/12 text-white hover:bg-white/22'
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
          {/* 1. قسم جديد المعايير 2026 و 2027 من ملف JSON */}
          {section === 'standards' && (
            <>
              <div className="rounded-[14px] border border-[#bfdbfe] bg-[#eff6ff] p-3 text-xs font-semibold text-[#1e3a8a] dark:border-[#1e3a8a] dark:bg-[#0f1f42] dark:text-[#93c5fd]">
                {standardsDataset.disclaimerAr}
              </div>

              {/* مفتاح تبديل قالب قائمة الدخل */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#cbd5e1] bg-white p-3.5 dark:border-[#1e325c] dark:bg-[#0A1630]">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0f172a] dark:text-white">
                  <ArrowLeftRight className="h-4 w-4 text-[#1e40af]" />
                  <span>قالب القوائم المطبق في المختبر الآن:</span>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeIncomeStandard('IAS1')}
                    className={cn(
                      'min-h-[44px] rounded-[10px] px-3 text-xs font-bold',
                      incomeStandard === 'IAS1'
                        ? 'bg-[#1e40af] text-white'
                        : 'bg-[#f1f5f9] text-[#334155] dark:bg-[#070D1F] dark:text-white'
                    )}
                  >
                    الحالي IAS 1
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeIncomeStandard('IFRS18')}
                    className={cn(
                      'min-h-[44px] rounded-[10px] px-3 text-xs font-bold',
                      incomeStandard === 'IFRS18'
                        ? 'bg-[#1e40af] text-white'
                        : 'bg-[#f1f5f9] text-[#334155] dark:bg-[#070D1F] dark:text-white'
                    )}
                  >
                    الجديد IFRS 18 (2027)
                  </button>
                </div>
              </div>

              {standardsDataset.standards.map((st) => (
                <article
                  key={st.id}
                  className="rounded-[16px] border border-[#cbd5e1] bg-white p-4 shadow-xs dark:border-[#1e325c] dark:bg-[#0A1630]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#1e40af] px-3 py-1 text-xs font-bold text-white">
                      {st.code}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-bold text-amber-800">
                        <Calendar className="h-3.5 w-3.5" />
                        يسري {st.effectiveDateAr}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {st.officialReviewNote}
                      </span>
                    </div>
                  </div>

                  <h3 className="mt-2 text-base font-bold text-[#0f172a] dark:text-white">
                    {st.titleAr}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#cbd5e1]">
                    {st.summaryAr}
                  </p>

                  <ul className="mt-2.5 space-y-1.5">
                    {st.keyChangesAr.map((chg) => (
                      <li
                        key={chg}
                        className="flex items-start gap-2 text-xs text-[#1e293b] dark:text-[#e2e8f0]"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2563eb]" />
                        <span>{chg}</span>
                      </li>
                    ))}
                  </ul>

                  {/* مثال قيد قبل وبعد */}
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-[12px] border border-slate-200 bg-[#f8fafc] p-3 text-xs dark:border-[#1e325c] dark:bg-[#070D1F]">
                      <p className="font-bold text-[#475569] dark:text-[#94a3b8]">
                        {st.beforeExample.labelAr}
                      </p>
                      <p className="mt-1 text-[11px] text-[#64748b]">
                        {st.beforeExample.descriptionAr}
                      </p>
                      <div className="mt-1.5 space-y-1 font-semibold text-[#334155] dark:text-[#cbd5e1]">
                        {st.beforeExample.lines.map((l) => (
                          <p key={l}>{l}</p>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-[12px] border border-[#bfdbfe] bg-[#eff6ff] p-3 text-xs dark:border-[#1e3a8a] dark:bg-[#0f1f42]">
                      <p className="font-bold text-[#1e40af] dark:text-[#93c5fd]">
                        {st.afterExample.labelAr}
                      </p>
                      <p className="mt-1 text-[11px] text-[#1e3a8a]/80 dark:text-blue-200">
                        {st.afterExample.descriptionAr}
                      </p>
                      <div className="mt-1.5 space-y-1 font-bold text-[#0f172a] dark:text-white">
                        {st.afterExample.lines.map((l) => (
                          <p key={l}>{l}</p>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-2 text-[11px] text-[#64748b] dark:border-[#1e325c]">
                    <span>المصدر: {st.sourceName}</span>
                    <span>آخر تحديث: {st.lastUpdated}</span>
                  </div>
                </article>
              ))}
            </>
          )}

          {/* 2. دليل الحسابات الجاهز */}
          {section === 'coa' && (
            <div className="space-y-3">
              <div className="rounded-[14px] border border-[#bfdbfe] bg-[#eff6ff] p-3 text-xs font-bold text-[#1e3a8a] dark:border-[#1e3a8a] dark:bg-[#0f1f42] dark:text-[#93c5fd]">
                دليل الحسابات الأكاديمي ({ACCOUNTING1_CHART_OF_ACCOUNTS.length} حساباً)
                بأرقام وطبيعة كل حساب عبر الأقسام المحاسبية الخمسة.
              </div>

              {groupedAccounts.map((grp) => (
                <div
                  key={grp.category}
                  className="rounded-[16px] border border-[#cbd5e1] bg-white p-3.5 dark:border-[#1e325c] dark:bg-[#0A1630]"
                >
                  <h3 className="mb-2 text-sm font-bold text-[#1e40af] dark:text-[#93c5fd]">
                    {grp.labelAr}
                  </h3>
                  <div className="space-y-1.5">
                    {grp.accounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] bg-[#f8fafc] px-3 py-2 text-xs dark:bg-[#070D1F]"
                      >
                        <div>
                          <span className="font-tabular ml-2 font-bold text-[#1e40af]">
                            {acc.code}
                          </span>
                          <span className="font-bold text-[#0f172a] dark:text-white">
                            {acc.nameAr}
                          </span>
                          <p className="mt-0.5 text-[11px] text-[#64748b]">
                            {acc.description}
                          </p>
                        </div>
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[11px] font-bold',
                            acc.normalBalance === 'debit'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-blue-50 text-[#1e40af]'
                          )}
                        >
                          طبيعته: {acc.normalBalance === 'debit' ? 'مدين' : 'دائن'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 3. سجل التغييرات */}
          {section === 'changelog' && (
            <div className="space-y-2">
              {changeLog.length === 0 ? (
                <div className="rounded-[16px] border border-dashed border-[#cbd5e1] bg-white p-6 text-center text-xs text-[#64748b] dark:border-[#1e325c] dark:bg-[#0A1630]">
                  لم تُسجل تغييرات بعد في هذه الجلسة. أي إضافة أو تعديل يُوثّق هنا تلقائياً.
                </div>
              ) : (
                changeLog.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[12px] border border-[#cbd5e1] bg-white p-3 text-xs dark:border-[#1e325c] dark:bg-[#0A1630]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#1e40af] dark:text-[#93c5fd]">
                        {item.actionAr}
                      </span>
                      <span className="font-tabular text-[11px] text-[#64748b]">
                        {new Date(item.timestamp).toLocaleTimeString('ar-JO')}
                      </span>
                    </div>
                    <p className="mt-1 text-[#334155] dark:text-[#cbd5e1]">
                      {item.detailsAr}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 4. اختبارات التحقق الآلي (مجموع المدين = مجموع الدائن) */}
          {section === 'tests' && (
            <div className="space-y-3">
              <div className="rounded-[16px] border border-[#cbd5e1] bg-white p-4 dark:border-[#1e325c] dark:bg-[#0A1630]">
                <h3 className="text-sm font-bold text-[#0f172a] dark:text-white">
                  حزمة التحقق المحاسبي الآلي (Double-Entry Invariant Tests)
                </h3>
                <p className="mt-1 text-xs text-[#475569] dark:text-[#cbd5e1]">
                  تتحقق من أن مجموع المدين يساوي مجموع الدائن وتطابق المركز المالي والتدفقات النقدية وقالبَي IAS 1 و IFRS 18 بعد كل عملية.
                </p>
                <button
                  type="button"
                  onClick={() => setTestReport(runDoubleEntryInvariantTests())}
                  className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[#1e40af] px-4 text-xs font-bold text-white hover:bg-[#1e3a8a]"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>تشغيل اختبارات التحقق الآن</span>
                </button>
              </div>

              {testReport && (
                <div className="space-y-2">
                  <div
                    className={cn(
                      'rounded-[14px] p-3 text-sm font-bold',
                      testReport.allPassed
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-rose-50 text-rose-800'
                    )}
                  >
                    النتيجة: {testReport.totalPassed} من {testReport.totalTests}{' '}
                    اختبارات ناجحة
                  </div>

                  {testReport.cases.map((tc) => (
                    <div
                      key={tc.id}
                      className="rounded-[12px] border border-[#cbd5e1] bg-white p-3 text-xs dark:border-[#1e325c] dark:bg-[#0A1630]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0f172a] dark:text-white">
                          {tc.nameAr}
                        </span>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[11px] font-bold',
                            tc.passed
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          )}
                        >
                          {tc.passed ? 'ناجح' : 'فشل'}
                        </span>
                      </div>
                      <p className="mt-1 text-[#475569] dark:text-[#cbd5e1]">
                        {tc.detailsAr}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
