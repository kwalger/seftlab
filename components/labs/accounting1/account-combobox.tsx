'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import {
  ACCOUNT_CATEGORY_META,
  getAccountById,
  getAccountsGroupedByCategory,
} from '@/lib/labs/accounting1/chart-of-accounts';
import { cn } from '@/lib/utils';

interface AccountComboboxProps {
  value: string;
  onChange: (accountId: string) => void;
  disabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
}

export function AccountCombobox({
  value,
  onChange,
  disabled = false,
  placeholder = 'اختر حساباً من شجرة الحسابات...',
  ariaLabel = 'اختيار اسم الحساب',
}: AccountComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedAccount = useMemo(
    () => (value ? getAccountById(value) : undefined),
    [value]
  );

  const groupedAccounts = useMemo(() => {
    const groups = getAccountsGroupedByCategory();
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((group) => ({
        ...group,
        accounts: group.accounts.filter(
          (acc) =>
            acc.nameAr.toLowerCase().includes(q) ||
            acc.code.includes(q) ||
            group.labelAr.toLowerCase().includes(q)
        ),
      }))
      .filter((group) => group.accounts.length > 0);
  }, [query]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    if (disabled) return;
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen) {
      setQuery('');
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  };

  return (
    <div ref={containerRef} className="relative w-full min-w-[200px]">
      <button
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        aria-label={ariaLabel}
        aria-expanded={open}
        className={cn(
          'flex min-h-[40px] w-full items-center justify-between gap-2 rounded-[10px] border px-3 py-1.5 text-right text-xs transition-colors',
          disabled
            ? 'cursor-not-allowed border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] opacity-75 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#94A3B8]'
            : 'border-[#CBD5E1] bg-white text-[#0A1630] hover:border-[#2F6BFF] focus:border-[#2F6BFF] focus:outline-hidden dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-[#FAFBFC]'
        )}
      >
        {selectedAccount ? (
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <span className="font-tabular shrink-0 rounded-[6px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-bold text-[#475569] dark:bg-[#1E325C] dark:text-[#CBD5E1]">
              {selectedAccount.code}
            </span>
            <span className="truncate font-semibold">
              {selectedAccount.nameAr}
            </span>
            <span
              className={cn(
                'hidden shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-medium sm:inline-flex',
                ACCOUNT_CATEGORY_META[selectedAccount.category].badgeClass
              )}
            >
              {selectedAccount.categoryLabelAr}
            </span>
          </span>
        ) : (
          <span className="truncate text-[#94A3B8]">{placeholder}</span>
        )}
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-1.5 w-full min-w-[280px] overflow-hidden rounded-[14px] border border-[#CBD5E1] bg-white shadow-xl dark:border-[#1E325C] dark:bg-[#0A1630]">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] px-2.5 py-2 dark:border-[#1E325C]">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث باسم الحساب أو الرمز..."
              className="w-full bg-transparent text-xs text-[#0A1630] placeholder:text-[#94A3B8] focus:outline-hidden dark:text-[#FAFBFC]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="مسح البحث"
                className="text-[#94A3B8] hover:text-[#0A1630] dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto p-1.5">
            {groupedAccounts.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
                لا يوجد حساب مطابق لعبارة البحث.
              </p>
            ) : (
              groupedAccounts.map((group) => (
                <div key={group.category} className="mb-1.5 last:mb-0">
                  <div className="flex items-center justify-between px-2 py-1 text-[10.5px] font-bold text-[#64748B] dark:text-[#94A3B8]">
                    <span>{group.labelAr}</span>
                    <span>{group.accounts.length}</span>
                  </div>
                  <div className="space-y-0.5">
                    {group.accounts.map((acc) => {
                      const isSelected = acc.id === value;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            onChange(acc.id);
                            setOpen(false);
                          }}
                          className={cn(
                            'flex w-full items-center justify-between gap-2 rounded-[10px] px-2.5 py-2 text-right text-xs transition-colors',
                            isSelected
                              ? 'bg-[#2F6BFF]/10 font-semibold text-[#2F6BFF] dark:bg-[#2F6BFF]/20 dark:text-[#93C5FD]'
                              : 'text-[#0A1630] hover:bg-[#F1F5F9] dark:text-[#FAFBFC] dark:hover:bg-[#102042]'
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="font-tabular rounded-[5px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-bold text-[#475569] dark:bg-[#1E325C] dark:text-[#CBD5E1]">
                              {acc.code}
                            </span>
                            <span className="truncate">{acc.nameAr}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            <span
                              className={cn(
                                'rounded-full px-1.5 py-0.5 text-[10px] font-medium',
                                acc.normalBalance === 'debit'
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                              )}
                            >
                              {acc.normalBalance === 'debit' ? 'مدين' : 'دائن'}
                            </span>
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 text-[#2F6BFF]" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
