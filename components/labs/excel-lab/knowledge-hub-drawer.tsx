'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  FileSpreadsheet,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  KNOWLEDGE_ARTICLES,
  KNOWLEDGE_HUB_CATEGORIES,
  READY_ACCOUNTING_TEMPLATES,
  type KnowledgeCategoryId,
} from '@/lib/labs/excel-lab/knowledge-hub';
import type { TemplatePresetId } from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface KnowledgeHubDrawerProps {
  open: boolean;
  onClose: () => void;
  onLoadTemplate: (presetId: TemplatePresetId) => void;
}

export function KnowledgeHubDrawer({
  open,
  onClose,
  onLoadTemplate,
}: KnowledgeHubDrawerProps) {
  const [activeCategory, setActiveCategory] =
    useState<KnowledgeCategoryId>('fundamentals');
  const [query, setQuery] = useState('');

  const normalizedQuery = query.trim().toLowerCase();

  const filteredArticles = useMemo(() => {
    return KNOWLEDGE_ARTICLES.filter((art) => {
      if (normalizedQuery) {
        const haystack = [
          art.title,
          art.summary,
          art.badge,
          art.keyTakeaway,
          ...art.bullets,
          art.practicalExample?.title || '',
          art.practicalExample?.debitLine || '',
          art.practicalExample?.creditLine || '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      }
      return art.category === activeCategory;
    });
  }, [activeCategory, normalizedQuery]);

  const filteredTemplates = useMemo(() => {
    if (!normalizedQuery && activeCategory !== 'templates') return [];
    return READY_ACCOUNTING_TEMPLATES.filter((tpl) => {
      if (!normalizedQuery) return true;
      const haystack = [
        tpl.title,
        tpl.description,
        tpl.badge,
        ...tpl.accountsIncluded,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [activeCategory, normalizedQuery]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الموسوعة المحاسبية الذكية"
      className="fixed inset-0 z-[70] flex justify-start bg-[#0f172a]/55 backdrop-blur-xs"
      onClick={onClose}
    >
      <aside
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-[#cbd5e1] bg-[#f8fafc] shadow-2xl dark:border-[#1e325c] dark:bg-[#070D1F]"
      >
        {/* الهيدر الملكي الأزرق */}
        <div className="bg-gradient-to-l from-[#0f172a] via-[#1e3a8a] to-[#1e40af] px-4 py-3.5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-white/15 ring-1 ring-white/25">
                <BookMarked className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-extrabold sm:text-base">
                    الموسوعة والمكتبة المحاسبية الذكية
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                    <Sparkles className="h-3 w-3" />
                    تحديثات 2026 / 2027
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-blue-100/90">
                  مرجع متكامل للأساسيات، معايير IFRS/IAS، إفصاحات الاستدامة ISSB، وقوالب تطبيقية فورية
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الموسوعة المحاسبية"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-white/10 text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* شريط البحث الفوري */}
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-200" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث داخل الموسوعة: IFRS 18، ISSB، استهلاك، تسوية، قيد مركب..."
              className="h-9 w-full rounded-[9px] border border-white/20 bg-white/10 pr-9 pl-3 text-xs text-white placeholder:text-blue-100/75 focus:border-white/50 focus:bg-white/15 focus:outline-hidden"
            />
          </div>
        </div>

        {/* تبويبات الأقسام الخمسة */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-[#cbd5e1] bg-white px-3 py-2 dark:border-[#1e325c] dark:bg-[#0A1630]">
          {KNOWLEDGE_HUB_CATEGORIES.map((cat) => {
            const active = !normalizedQuery && activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setQuery('');
                  setActiveCategory(cat.id);
                }}
                className={cn(
                  'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-all',
                  active
                    ? 'bg-[#1e40af] text-white shadow-xs'
                    : 'bg-[#f1f5f9] text-[#334155] hover:bg-[#dbeafe] hover:text-[#1e40af] dark:bg-[#0f1f42] dark:text-[#cbd5e1]'
                )}
              >
                <span>{cat.label}</span>
                {cat.badge && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.2 text-[10px]',
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-[#2563eb]/15 text-[#1e40af] dark:text-[#93c5fd]'
                    )}
                  >
                    {cat.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* المحتوى القابل للتمرير */}
        <div className="flex-1 space-y-3.5 overflow-y-auto p-4">
          {filteredTemplates.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]">
                  بنك القوالب المحاسبية الجاهزة (تحميل فوري بضغطة زر)
                </h3>
              </div>

              {filteredTemplates.map((tpl) => (
                <div
                  key={tpl.presetId}
                  className="rounded-[12px] border border-[#cbd5e1] bg-white p-3.5 shadow-xs transition-colors hover:border-[#2563eb] dark:border-[#1e325c] dark:bg-[#0A1630]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-full bg-[#dbeafe] px-2 py-0.5 text-[10px] font-bold text-[#1e40af]">
                          {tpl.badge}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {tpl.difficulty}
                        </span>
                      </div>
                      <h4 className="mt-1.5 text-sm font-extrabold text-[#0f172a] dark:text-white">
                        {tpl.title}
                      </h4>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onLoadTemplate(tpl.presetId);
                        onClose();
                      }}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] bg-[#1e40af] px-3 text-xs font-bold text-white shadow-xs hover:bg-[#1e3a8a]"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>تحميل القالب في المختبر</span>
                    </button>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-[#475569] dark:text-[#cbd5e1]">
                    {tpl.description}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {tpl.accountsIncluded.map((acc) => (
                      <span
                        key={acc}
                        className="rounded-[6px] border border-[#e2e8f0] bg-[#f8fafc] px-2 py-0.5 text-[10.5px] font-semibold text-[#334155] dark:border-[#1e325c] dark:bg-[#070D1F] dark:text-[#cbd5e1]"
                      >
                        {acc}
                      </span>
                    ))}
                  </div>
                  <p className="mt-2 text-[11px] font-bold text-[#047857] dark:text-[#34d399]">
                    ✓ {tpl.entriesCountLabel}
                  </p>
                </div>
              ))}
            </section>
          )}

          {filteredArticles.length > 0 && (
            <section className="space-y-3">
              {filteredArticles.map((art) => (
                <article
                  key={art.id}
                  className="rounded-[12px] border border-[#cbd5e1] bg-white p-4 shadow-xs dark:border-[#1e325c] dark:bg-[#0A1630]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-[#eff6ff] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#1e40af] ring-1 ring-[#bfdbfe] dark:bg-[#1e3a8a]/40 dark:text-[#93c5fd] dark:ring-[#1e40af]">
                      {art.badge}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-extrabold text-[#0f172a] dark:text-white">
                    {art.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569] dark:text-[#cbd5e1]">
                    {art.summary}
                  </p>

                  <ul className="mt-2.5 space-y-1.5">
                    {art.bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-2 text-xs text-[#1e293b] dark:text-[#e2e8f0]"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2563eb]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  {art.practicalExample && (
                    <div className="mt-3 rounded-[9px] border border-[#bfdbfe] bg-[#eff6ff] p-3 text-xs dark:border-[#1e3a8a] dark:bg-[#0f1f42]">
                      <p className="font-extrabold text-[#1e3a8a] dark:text-[#93c5fd]">
                        {art.practicalExample.title}
                      </p>
                      <div className="mt-1.5 space-y-1 font-semibold">
                        <p className="text-[#047857] dark:text-[#34d399]">
                          {art.practicalExample.debitLine}
                        </p>
                        <p className="text-[#1e40af] dark:text-[#93c5fd]">
                          {art.practicalExample.creditLine}
                        </p>
                      </div>
                      <p className="mt-1.5 text-[11px] text-[#475569] dark:text-[#cbd5e1]">
                        {art.practicalExample.note}
                      </p>
                    </div>
                  )}

                  <div className="mt-3 flex items-center gap-1.5 rounded-[8px] bg-[#f8fafc] px-2.5 py-1.5 text-[11px] font-bold text-[#0f172a] dark:bg-[#070D1F] dark:text-[#e2e8f0]">
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-[#2563eb]" />
                    <span>{art.keyTakeaway}</span>
                  </div>
                </article>
              ))}
            </section>
          )}

          {filteredArticles.length === 0 && filteredTemplates.length === 0 && (
            <div className="rounded-[12px] border border-dashed border-[#cbd5e1] bg-white p-8 text-center dark:border-[#1e325c] dark:bg-[#0A1630]">
              <p className="text-sm font-bold text-[#0f172a] dark:text-white">
                لم يتم العثور على نتائج مطابقة لـ «{query}»
              </p>
              <p className="mt-1 text-xs text-[#64748b]">
                جرّب البحث بكلمات مثل: IFRS، ISSB، استهلاك، إقفال، أو اختر أحد التبويبات بالأعلى.
              </p>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
