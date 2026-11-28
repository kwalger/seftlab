'use client';

import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatJod, getSimAccount } from '@/lib/labs/cycle-sim/accounts';
import type { FinancialStatements, LedgerAccount, PostedEntry, StatementLine } from '@/lib/labs/cycle-sim/engine';
import { buildTrialBalance } from '@/lib/labs/cycle-sim/engine';

type BookTab = 'journal' | 'ledger' | 'trial' | 'statements';

const TABS: { id: BookTab; label: string }[] = [
  { id: 'journal', label: 'اليومية' },
  { id: 'ledger', label: 'الأستاذ' },
  { id: 'trial', label: 'ميزان المراجعة' },
  { id: 'statements', label: 'القوائم المالية' },
];

const Amount = ({ fils, className }: { fils: number; className?: string }) => (
  <bdi dir="ltr" className={cn('font-tabular', className)}>
    {formatJod(fils)}
  </bdi>
);

const fmtDate = (iso: string) => {
  const [, m, d] = iso.split('-');
  return `${Number(d)}/${Number(m)}`;
};

export function BooksPanel({
  entries,
  ledger,
  statements,
  statementsUnlocked,
}: {
  entries: PostedEntry[];
  ledger: LedgerAccount[];
  statements: FinancialStatements;
  statementsUnlocked: boolean;
}) {
  const [tab, setTab] = useState<BookTab>('journal');
  const tb = buildTrialBalance(ledger);

  return (
    <section
      aria-label="دفاتر الشركة"
      className="rounded-[20px] border border-[#E2E8F0] bg-white dark:border-[#1E325C] dark:bg-[#0A1630]"
    >
      <div role="tablist" className="grid grid-cols-4 gap-1 border-b border-[#E2E8F0] p-1.5 dark:border-[#1E325C]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              'min-h-[40px] rounded-[12px] px-1 text-[11px] font-bold transition-colors sm:text-xs',
              tab === t.id
                ? 'bg-[#0A1630] text-white dark:bg-[#2F6BFF]'
                : 'text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#0F1E3E]'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="max-h-[70vh] overflow-y-auto p-3 sm:p-4">
        {tab === 'journal' && <JournalView entries={entries} />}
        {tab === 'ledger' && <LedgerView ledger={ledger} />}
        {tab === 'trial' && (
          <div>
            {tb.rows.length === 0 ? (
              <Empty text="سيظهر ميزان المراجعة بعد ترحيل أول قيد." />
            ) : (
              <table className="w-full border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E2E8F0] text-[#64748B] dark:border-[#1E325C] dark:text-[#94A3B8]">
                    <th className="py-2 text-start font-semibold">الحساب</th>
                    <th className="py-2 text-end font-semibold">مدين</th>
                    <th className="py-2 text-end font-semibold">دائن</th>
                  </tr>
                </thead>
                <tbody>
                  {tb.rows.map((r) => (
                    <tr key={r.account.id} className="border-b border-[#F1F5F9] dark:border-[#13254D]">
                      <td className="py-2 text-[#0A1630] dark:text-[#E2E8F0]">
                        <span className="font-tabular me-1.5 text-[11px] text-[#94A3B8]">{r.account.code}</span>
                        {r.account.nameAr}
                      </td>
                      <td className="py-2 text-end">{r.debit ? <Amount fils={r.debit} /> : ''}</td>
                      <td className="py-2 text-end">{r.credit ? <Amount fils={r.credit} /> : ''}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="font-bold text-[#0A1630] dark:text-white">
                    <td className="pt-2.5">
                      المجموع{' '}
                      <span
                        className={cn(
                          'ms-1 rounded-full px-2 py-0.5 text-[10px]',
                          tb.balanced
                            ? 'bg-[#10B981]/12 text-[#047857] dark:text-[#34D399]'
                            : 'bg-[#EF4444]/12 text-[#B91C1C]'
                        )}
                      >
                        {tb.balanced ? 'متوازن' : 'غير متوازن'}
                      </span>
                    </td>
                    <td className="pt-2.5 text-end"><Amount fils={tb.totalDebit} /></td>
                    <td className="pt-2.5 text-end"><Amount fils={tb.totalCredit} /></td>
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        )}
        {tab === 'statements' &&
          (statementsUnlocked ? (
            <StatementsView s={statements} />
          ) : (
            <div className="flex flex-col items-center gap-2 py-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
              <Lock className="h-5 w-5" aria-hidden="true" />
              <p>تُفتح القوائم المالية الكاملة بعد أن تحسب أرقامها الأساسية بنفسك في مرحلة «القوائم».</p>
              <p className="text-xs">استخدم ميزان المراجعة بعد التسويات لحسابها.</p>
            </div>
          ))}
      </div>
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="py-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">{text}</p>;
}

function JournalView({ entries }: { entries: PostedEntry[] }) {
  if (entries.length === 0) return <Empty text="لا توجد قيود مرحّلة بعد. سجّل أول عملية." />;
  return (
    <ol className="space-y-3">
      {[...entries].reverse().map((e) => (
        <li key={e.taskId} className="rounded-[14px] border border-[#E2E8F0] p-3 dark:border-[#1E325C]">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#0A1630] dark:text-white">{e.titleAr}</span>
            <bdi className="font-tabular text-[#94A3B8]">{fmtDate(e.date)}</bdi>
          </div>
          <table className="w-full text-xs">
            <tbody>
              {e.lines.map((l, i) => (
                <tr key={i}>
                  <td className={cn('py-0.5 text-[#334155] dark:text-[#CBD5E1]', l.side === 'credit' && 'ps-6')}>
                    {l.side === 'credit' ? 'إلى ' : 'من '}
                    {getSimAccount(l.accountId)?.nameAr}
                  </td>
                  <td className="w-24 py-0.5 text-end">{l.side === 'debit' ? <Amount fils={l.amount} /> : ''}</td>
                  <td className="w-24 py-0.5 text-end">{l.side === 'credit' ? <Amount fils={l.amount} /> : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </li>
      ))}
    </ol>
  );
}

function LedgerView({ ledger }: { ledger: LedgerAccount[] }) {
  if (ledger.length === 0) return <Empty text="تظهر حسابات الأستاذ (حرف T) بعد ترحيل القيود." />;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {ledger.map((r) => (
        <article key={r.account.id} className="rounded-[14px] border border-[#E2E8F0] dark:border-[#1E325C]">
          <header className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] px-3 py-2 dark:border-[#1E325C]">
            <h4 className="text-xs font-bold text-[#0A1630] dark:text-white">
              <span className="font-tabular me-1.5 text-[#94A3B8]">{r.account.code}</span>
              {r.account.nameAr}
            </h4>
          </header>
          <div className="grid grid-cols-2 text-[11px]">
            <div className="border-e border-[#E2E8F0] p-2 dark:border-[#1E325C]">
              <p className="mb-1 font-semibold text-[#64748B]">مدين</p>
              {r.debits.map((p, i) => (
                <p key={i} className="flex justify-between gap-1">
                  <bdi className="font-tabular text-[#94A3B8]">{fmtDate(p.date)}</bdi>
                  <Amount fils={p.amount} className="text-[#0A1630] dark:text-[#E2E8F0]" />
                </p>
              ))}
            </div>
            <div className="p-2">
              <p className="mb-1 font-semibold text-[#64748B]">دائن</p>
              {r.credits.map((p, i) => (
                <p key={i} className="flex justify-between gap-1">
                  <bdi className="font-tabular text-[#94A3B8]">{fmtDate(p.date)}</bdi>
                  <Amount fils={p.amount} className="text-[#0A1630] dark:text-[#E2E8F0]" />
                </p>
              ))}
            </div>
          </div>
          <footer className="flex items-center justify-between border-t border-[#E2E8F0] px-3 py-1.5 text-[11px] font-bold dark:border-[#1E325C]">
            <span className="text-[#64748B]">
              الرصيد ({(r.balance >= 0 ? r.account.normal : r.account.normal === 'debit' ? 'credit' : 'debit') === 'debit' ? 'مدين' : 'دائن'})
            </span>
            <Amount fils={Math.abs(r.balance)} className="text-[#2F6BFF]" />
          </footer>
        </article>
      ))}
    </div>
  );
}

function Lines({ lines }: { lines: StatementLine[] }) {
  return (
    <>
      {lines.map((l) => (
        <div key={l.account.id} className="flex justify-between gap-2 py-1 text-xs text-[#334155] dark:text-[#CBD5E1]">
          <span>{l.account.nameAr}</span>
          <Amount fils={l.amount} />
        </div>
      ))}
    </>
  );
}

function Total({ label, fils, strong }: { label: string; fils: number; strong?: boolean }) {
  return (
    <div
      className={cn(
        'flex justify-between gap-2 border-t border-[#E2E8F0] py-1.5 text-xs dark:border-[#1E325C]',
        strong ? 'font-bold text-[#0A1630] dark:text-white' : 'font-semibold text-[#475569] dark:text-[#CBD5E1]'
      )}
    >
      <span>{label}</span>
      <Amount fils={fils} />
    </div>
  );
}

function StatementCard({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <article className="rounded-[14px] border border-[#E2E8F0] p-3 dark:border-[#1E325C]">
      <h4 className="text-sm font-bold text-[#0A1630] dark:text-white">{title}</h4>
      <p className="mb-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">{sub}</p>
      {children}
    </article>
  );
}

function StatementsView({ s }: { s: FinancialStatements }) {
  return (
    <div className="space-y-3">
      <StatementCard title="قائمة الربح أو الخسارة" sub="للشهر المنتهي في 31 كانون الثاني 2026 · IAS 1 / IFRS 18">
        <p className="text-[11px] font-semibold text-[#2F6BFF]">الإيرادات</p>
        <Lines lines={s.income} />
        <Total label="إجمالي الإيرادات" fils={s.totalIncome} />
        <p className="mt-2 text-[11px] font-semibold text-[#2F6BFF]">المصروفات التشغيلية</p>
        <Lines lines={s.expenses} />
        <Total label="إجمالي المصروفات" fils={s.totalExpenses} />
        <Total label="ربح الفترة" fils={s.profit} strong />
      </StatementCard>

      <StatementCard title="قائمة التغيرات في حقوق الملكية" sub="للشهر المنتهي في 31 كانون الثاني 2026">
        <div className="flex justify-between py-1 text-xs"><span>رأس المال المستثمر</span><Amount fils={s.openingCapital} /></div>
        <div className="flex justify-between py-1 text-xs"><span>يضاف: ربح الفترة</span><Amount fils={s.profit} /></div>
        <div className="flex justify-between py-1 text-xs"><span>يطرح: المسحوبات</span><Amount fils={-s.drawings} /></div>
        <Total label="رأس المال في 31/1/2026" fils={s.closingCapital} strong />
      </StatementCard>

      <StatementCard title="قائمة المركز المالي" sub="كما في 31 كانون الثاني 2026 · IAS 1">
        <p className="text-[11px] font-semibold text-[#2F6BFF]">الأصول غير المتداولة</p>
        <Lines lines={s.nonCurrentAssets} />
        <Total label="صافي الأصول غير المتداولة" fils={s.totalNonCurrentAssets} />
        <p className="mt-2 text-[11px] font-semibold text-[#2F6BFF]">الأصول المتداولة</p>
        <Lines lines={s.currentAssets} />
        <Total label="مجموع الأصول المتداولة" fils={s.totalCurrentAssets} />
        <Total label="إجمالي الأصول" fils={s.totalAssets} strong />

        <p className="mt-3 text-[11px] font-semibold text-[#2F6BFF]">حقوق الملكية</p>
        <div className="flex justify-between py-1 text-xs"><span>رأس المال</span><Amount fils={s.closingCapital} /></div>
        {s.nonCurrentLiabilities.length > 0 && (
          <>
            <p className="mt-2 text-[11px] font-semibold text-[#2F6BFF]">الالتزامات غير المتداولة</p>
            <Lines lines={s.nonCurrentLiabilities} />
          </>
        )}
        <p className="mt-2 text-[11px] font-semibold text-[#2F6BFF]">الالتزامات المتداولة</p>
        <Lines lines={s.currentLiabilities} />
        <Total label="إجمالي الالتزامات" fils={s.totalLiabilities} />
        <Total label="إجمالي حقوق الملكية والالتزامات" fils={s.totalLiabilitiesAndEquity} strong />
        <p
          className={cn(
            'mt-2 rounded-[10px] px-3 py-2 text-center text-xs font-bold',
            s.articulates
              ? 'bg-[#10B981]/12 text-[#047857] dark:text-[#34D399]'
              : 'bg-[#EF4444]/12 text-[#B91C1C]'
          )}
        >
          {s.articulates ? 'الأصول = الالتزامات + حقوق الملكية ✓' : 'القائمة غير متوازنة'}
        </p>
      </StatementCard>
    </div>
  );
}
