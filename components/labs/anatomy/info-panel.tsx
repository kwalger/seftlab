'use client';

import { Crosshair, Eye, EyeOff, Focus, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { ANATOMY_SYSTEMS, STRUCTURE_BY_ID, childrenOf, counterpartOf } from '@/lib/labs/anatomy/structures';
import type { AnatomyStructure } from '@/lib/labs/anatomy/types';

const btn =
  'inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-[#E2E8F0] px-3 text-xs font-semibold text-[#0A1630] transition-colors hover:border-[#2F6BFF] hover:text-[#2F6BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40 dark:border-[#1E325C] dark:text-white';

function RelatedLink({ s, onPick }: { s: AnatomyStructure; onPick: (s: AnatomyStructure) => void }) {
  return (
    <button
      type="button"
      onClick={() => onPick(s)}
      className="rounded-full border border-[#E2E8F0] px-2.5 py-1 text-xs text-[#0A1630] hover:border-[#2F6BFF] hover:text-[#2F6BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40 dark:border-[#1E325C] dark:text-[#CBD5E1]"
    >
      {s.nameAr ?? <bdi dir="ltr">{s.nameEn}</bdi>}
    </button>
  );
}

export function InfoPanel({
  structure,
  isHidden,
  isIsolated,
  onPick,
  onToggleHidden,
  onIsolate,
  onFocus,
}: {
  structure: AnatomyStructure | null;
  isHidden: boolean;
  isIsolated: boolean;
  onPick: (s: AnatomyStructure) => void;
  onToggleHidden: () => void;
  onIsolate: () => void;
  onFocus: () => void;
}) {
  const { pick, isAr } = useI18n();

  if (!structure) {
    return (
      <div className="rounded-[18px] border border-dashed border-[#E2E8F0] p-5 text-sm leading-[1.9] text-[#64748B] dark:border-[#1E325C] dark:text-[#94A3B8]">
        {pick(
          'اضغط على أي تركيب في النموذج أو ابحث عنه بالاسم لعرض معلوماته.',
          'Click any structure in the model, or search by name, to see its details.'
        )}
      </div>
    );
  }

  const system = ANATOMY_SYSTEMS.find((s) => s.id === structure.system);
  const parent = structure.parentId ? STRUCTURE_BY_ID.get(structure.parentId) : null;
  const counterpart = counterpartOf(structure);
  const children = childrenOf(structure.id).slice(0, 12);
  const description = pick(structure.descriptionAr, structure.descriptionEn) ?? structure.descriptionEn;

  return (
    <article aria-live="polite" className="space-y-4 rounded-[18px] border border-[#E2E8F0] bg-white p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
      <header className="space-y-1">
        <p className="text-xs font-semibold text-[#2F6BFF]">{system ? pick(system.labelAr, system.labelEn) : null}</p>
        <h2 className="text-lg font-bold text-[#0A1630] dark:text-white">
          {pick(structure.nameAr ?? structure.nameEn, structure.nameEn)}
        </h2>
        <dl className="space-y-0.5 text-sm text-[#475569] dark:text-[#CBD5E1]">
          {isAr && (
            <div className="flex gap-2">
              <dt className="text-[#94A3B8]">English</dt>
              <dd><bdi dir="ltr">{structure.nameEn}</bdi></dd>
            </div>
          )}
          {!isAr && structure.nameAr && (
            <div className="flex gap-2">
              <dt className="text-[#94A3B8]">العربية</dt>
              <dd dir="rtl">{structure.nameAr}</dd>
            </div>
          )}
          <div className="flex gap-2">
            <dt className="text-[#94A3B8]">Latin</dt>
            <dd>
              {structure.nameLatin ? (
                <bdi dir="ltr" className="italic">{structure.nameLatin}</bdi>
              ) : (
                <span className="text-[#94A3B8]">{pick('غير متوفر في المصدر', 'Not in source')}</span>
              )}
            </dd>
          </div>
          <div className="flex gap-2">
            <dt className="text-[#94A3B8]">FMA</dt>
            <dd><bdi dir="ltr" className="font-tabular">{structure.id}</bdi></dd>
          </div>
        </dl>
      </header>

      {structure.nameAr ? (
        structure.reviewStatus === 'expert_reviewed' ? (
          <p className="flex items-start gap-2 rounded-[12px] bg-emerald-50 p-2.5 text-xs leading-[1.8] text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {pick('الاسم العربي راجعه مختص', 'Arabic name reviewed by an expert')}
              {structure.review && (
                <>
                  {': '}
                  <bdi>{structure.review.by}</bdi>
                  {structure.review.at && (
                    <>
                      {' · '}
                      <bdi dir="ltr" className="font-tabular">{structure.review.at}</bdi>
                    </>
                  )}
                </>
              )}
            </span>
          </p>
        ) : (
          <p className="flex items-start gap-2 rounded-[12px] bg-amber-50 p-2.5 text-xs leading-[1.8] text-amber-800 dark:bg-amber-500/10 dark:text-amber-300">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {structure.arSource === 'derived'
              ? pick('الاسم العربي مركّب آلياً من اسم العظمة الأم مع الجهة، وبانتظار مراجعة مختص.', 'Arabic name composed automatically from the parent term plus side; awaiting expert review.')
              : pick('الاسم العربي مأخوذ من ويكي بيانات، وبانتظار مراجعة مختص.', 'Arabic name taken from Wikidata; awaiting expert review.')}
          </p>
        )
      ) : (
        <p className="rounded-[12px] bg-[#F1F5F9] p-2.5 text-xs text-[#475569] dark:bg-[#1E325C]/50 dark:text-[#CBD5E1]">
          {pick('لا يوجد مصطلح عربي موثّق لهذا التركيب بعد.', 'No documented Arabic term for this structure yet.')}
        </p>
      )}

      {description && (
        <p className="text-sm leading-[1.9] text-[#475569] dark:text-[#CBD5E1]">
          {description}
          <span className="ms-1 text-xs text-[#94A3B8]">({pick('وصف من ويكي بيانات', 'Wikidata description')})</span>
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={onFocus} disabled={!structure.meshName && children.length === 0}>
          <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
          {pick('تركيز الكاميرا', 'Focus camera')}
        </button>
        <button type="button" className={btn} onClick={onIsolate} aria-pressed={isIsolated}>
          <Focus className="h-3.5 w-3.5" aria-hidden="true" />
          {isIsolated ? pick('إلغاء العزل', 'Show all') : pick('عزل', 'Isolate')}
        </button>
        {structure.meshName && (
          <button type="button" className={btn} onClick={onToggleHidden} aria-pressed={isHidden}>
            {isHidden ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
            {isHidden ? pick('إظهار', 'Show') : pick('إخفاء', 'Hide')}
          </button>
        )}
      </div>

      {(parent || counterpart || children.length > 0) && (
        <div className="space-y-2 border-t border-[#E2E8F0] pt-3 dark:border-[#1E325C]">
          <h3 className="text-xs font-bold text-[#0A1630] dark:text-white">{pick('تراكيب مرتبطة', 'Related structures')}</h3>
          {parent && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
              <span>{pick('ينتمي إلى:', 'Is a:')}</span>
              <RelatedLink s={parent} onPick={onPick} />
            </div>
          )}
          {counterpart && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
              <span>{pick('النظير في الجهة الأخرى:', 'Opposite side:')}</span>
              <RelatedLink s={counterpart} onPick={onPick} />
            </div>
          )}
          {children.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
              <span>{pick('يشمل:', 'Includes:')}</span>
              {children.map((c) => (
                <RelatedLink key={c.id} s={c} onPick={onPick} />
              ))}
            </div>
          )}
        </div>
      )}

      <p className="text-[11px] text-[#94A3B8]">
        {pick('الاسم والمعرّف:', 'Name and id:')} <bdi dir="ltr">{structure.id}</bdi> · <bdi dir="ltr">{structure.source.names}</bdi>
        {structure.source.nameDerived && <> {pick('(مع تحديد الجهة)', '(side added)')}</>} ·{' '}
        <a href={structure.source.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline hover:text-[#2F6BFF]">
          <bdi dir="ltr">{structure.source.license}</bdi>
        </a>
        {' · '}
        {pick('الشكل ثلاثي الأبعاد توضيحي مبسّط ومولَّد بالكود', 'The 3D shape is a simplified, code-generated illustration')}
        {structure.source.wikidata && (
          <>
            {' · '}
            <a
              href={`https://www.wikidata.org/wiki/${structure.source.wikidata}`}
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[#2F6BFF]"
            >
              <bdi dir="ltr">Wikidata {structure.source.wikidata}</bdi>
            </a>
          </>
        )}
      </p>
    </article>
  );
}
