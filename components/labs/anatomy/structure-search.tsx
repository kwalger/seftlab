'use client';

import { useId, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { searchStructures } from '@/lib/labs/anatomy/search';
import type { AnatomyStructure } from '@/lib/labs/anatomy/types';

/** ARIA combobox: type in Arabic or English, arrows to move, Enter to pick. */
export function StructureSearch({
  structures,
  onPick,
}: {
  structures: AnatomyStructure[];
  onPick: (s: AnatomyStructure) => void;
}) {
  const { pick } = useI18n();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const listId = useId();
  const hits = useMemo(() => searchStructures(structures, query, 8), [structures, query]);

  const choose = (s: AnatomyStructure) => {
    onPick(s);
    setQuery('');
    setOpen(false);
  };

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="sr-only">
        {pick('ابحث عن تركيب تشريحي', 'Search for a structure')}
      </label>
      <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" aria-hidden="true" />
      <input
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-expanded={open && hits.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && hits[active] ? `${listId}-${hits[active].structure.id}` : undefined}
        autoComplete="off"
        value={query}
        placeholder={pick('ابحث: عظم الفخذ، femur…', 'Search: femur, عظم الفخذ…')}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((i) => Math.min(i + 1, hits.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === 'Enter' && hits[active]) {
            e.preventDefault();
            choose(hits[active].structure);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        className="h-11 w-full rounded-[14px] border border-[#E2E8F0] bg-white ps-9 pe-3 text-sm text-[#0A1630] outline-none placeholder:text-[#94A3B8] focus-visible:border-[#2F6BFF] focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/30 dark:border-[#1E325C] dark:bg-[#070D1F] dark:text-white"
      />
      {open && query.trim() && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-80 overflow-y-auto rounded-[14px] border border-[#E2E8F0] bg-white p-1 shadow-lg dark:border-[#1E325C] dark:bg-[#0A1630]"
        >
          {hits.length === 0 && (
            <li className="px-3 py-2 text-xs text-[#64748B]">{pick('لا توجد نتائج', 'No results')}</li>
          )}
          {hits.map((h, i) => (
            <li
              key={h.structure.id}
              id={`${listId}-${h.structure.id}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(h.structure);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                'cursor-pointer rounded-[10px] px-3 py-2 text-sm',
                i === active ? 'bg-[#2F6BFF]/10 text-[#2F6BFF]' : 'text-[#0A1630] dark:text-white'
              )}
            >
              <span className="block font-semibold">{h.structure.nameAr ?? <bdi dir="ltr">{h.structure.nameEn}</bdi>}</span>
              {h.structure.nameAr && (
                <bdi dir="ltr" className="block text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {h.structure.nameEn}
                </bdi>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
