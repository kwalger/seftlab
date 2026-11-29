'use client';

import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Bone, Compass, Eye, GraduationCap, Info, Keyboard, Layers, RotateCcw, Scissors, TriangleAlert } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import {
  ANATOMY_STRUCTURES,
  ANATOMY_SYSTEMS,
  STRUCTURE_BY_ID,
  STRUCTURE_BY_MESH,
  meshDescendants,
} from '@/lib/labs/anatomy/structures';
import type { AnatomyStructure, AnatomySystemId } from '@/lib/labs/anatomy/types';
import type { ClipAxis, ClipState, PinSpec, ViewerSystem } from './viewer-types';
import { InfoPanel } from './info-panel';
import { QuizPanel, type QuizBridge } from './quiz-panel';
import { StructureSearch } from './structure-search';

// three.js only runs in the browser; keep it out of the server bundle and the first paint.
const AnatomyViewer = dynamic(() => import('./anatomy-viewer'), { ssr: false });

type WebGlState = 'checking' | 'ok' | 'none';
type LabMode = 'explore' | 'quiz';

/** Outermost layer first. "Peeling" hides layers from the outside in. */
const LAYER_ORDER: AnatomySystemId[] = ['skin', 'muscles', 'skeleton', 'cardiovascular', 'respiratory', 'digestive', 'urogenital', 'nervous'];
const AVAILABLE = ANATOMY_SYSTEMS.filter((s) => s.available);
/** First view: the skeleton with the organs inside it. Muscles start off so the organs stay visible. */
const START_SYSTEMS: AnatomySystemId[] = ['skeleton', 'cardiovascular', 'respiratory', 'digestive', 'urogenital', 'nervous'];
const PEELABLE = LAYER_ORDER.filter((id) => AVAILABLE.some((s) => s.id === id));

function hasWebGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch {
    return false;
  }
}

function isLowPowerDevice(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (
    window.matchMedia('(pointer: coarse)').matches ||
    window.innerWidth < 768 ||
    (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4)
  );
}

class ViewerBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[AnatomyLab] 3D viewer failed:', error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const EMPTY = new Set<string>();
const toolbarBtn =
  'inline-flex h-9 items-center gap-1.5 rounded-[12px] border border-[#E2E8F0] bg-white/90 px-3 text-xs font-semibold text-[#0A1630] backdrop-blur hover:border-[#2F6BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40 dark:border-[#1E325C] dark:bg-[#0A1630]/90 dark:text-white';
const card = 'rounded-[18px] border border-[#E2E8F0] bg-white p-4 dark:border-[#1E325C] dark:bg-[#0A1630]';

export function AnatomyLab() {
  const { pick, isAr } = useI18n();
  const [webgl, setWebgl] = useState<WebGlState>('checking');
  const [lowPower, setLowPower] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [mode, setMode] = useState<LabMode>('explore');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredMesh, setHoveredMesh] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [isolatedId, setIsolatedId] = useState<string | null>(null);
  const [opacity, setOpacity] = useState(1);
  const [enabled, setEnabled] = useState<Set<AnatomySystemId>>(() => new Set(START_SYSTEMS));
  /** Systems generated at least once; they stay in memory so toggling back is instant. */
  // Systems are generated one at a time, so the skeleton appears at once and phones never block
  // on building the whole body in one go.
  const [mounted, setMounted] = useState<Set<AnatomySystemId>>(() => new Set(START_SYSTEMS.slice(0, 1)));
  const [warmup, setWarmup] = useState<AnatomySystemId[]>(() => START_SYSTEMS.slice(1));
  const [loaded, setLoaded] = useState<Set<string>>(() => new Set());
  const [peel, setPeel] = useState(0);
  const [clip, setClip] = useState<ClipState | null>(null);
  const [focus, setFocus] = useState<{ meshes: string[]; nonce: number } | null>(null);
  const [resetNonce, setResetNonce] = useState(0);
  const [quizHighlight, setQuizHighlight] = useState<Set<string> | null>(null);
  const [pins, setPins] = useState<PinSpec[] | null>(null);
  const [quizPrompt, setQuizPrompt] = useState<string | null>(null);
  const pinHandler = useRef<((n: number, droppedId: string | null) => void) | null>(null);
  const keyHandler = useRef<((key: string) => boolean) | null>(null);
  const pickHandler = useRef<((structureId: string | null) => void) | null>(null);

  const registerKeyHandler = useCallback((fn: ((key: string) => boolean) | null) => {
    keyHandler.current = fn;
  }, []);
  const onSystemLoaded = useCallback((id: string) => setLoaded((s) => (s.has(id) ? s : new Set([...s, id]))), []);

  useEffect(() => {
    // Browser capability checks can only run after mount.
    /* eslint-disable react-hooks/set-state-in-effect */
    setWebgl(hasWebGl() ? 'ok' : 'none');
    setLowPower(isLowPowerDevice());
    /* eslint-enable react-hooks/set-state-in-effect */
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (warmup.length === 0 || ![...mounted].every((id) => loaded.has(id))) return;
    // No timer: background tabs throttle timers to 1/s, and the build itself already yields to the
    // browser between small slices (buildSystemGeometryAsync), so the next system can start at once.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      setMounted((m) => new Set([...m, warmup[0]]));
      setWarmup((w) => w.slice(1));
    });
    return () => {
      cancelled = true;
    };
  }, [warmup, mounted, loaded]);

  const peeled = useMemo(() => new Set(PEELABLE.slice(0, peel)), [peel]);
  const viewerSystems: ViewerSystem[] = useMemo(
    () =>
      AVAILABLE.filter((s) => mounted.has(s.id)).map((s) => ({
        id: s.id,
        visible: enabled.has(s.id) && !peeled.has(s.id),
      })),
    [mounted, enabled, peeled]
  );

  const enableSystem = useCallback((id: AnatomySystemId, on: boolean) => {
    setEnabled((v) => {
      const next = new Set(v);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
    if (on) {
      setMounted((m) => (m.has(id) ? m : new Set([...m, id])));
      // Turning a system on should never leave it peeled away.
      const idx = PEELABLE.indexOf(id);
      setPeel((p) => (idx > -1 ? Math.min(p, idx) : p));
    }
  }, []);

  const selected = selectedId ? STRUCTURE_BY_ID.get(selectedId) ?? null : null;
  const selectedMeshes = useMemo(() => {
    if (quizHighlight) return quizHighlight;
    return selected ? new Set(meshDescendants(selected.id).map((s) => s.meshName as string)) : EMPTY;
  }, [selected, quizHighlight]);
  const isolatedMeshes = useMemo(
    () => (isolatedId ? new Set(meshDescendants(isolatedId).map((s) => s.meshName as string)) : null),
    [isolatedId]
  );
  const hovered = hoveredMesh ? STRUCTURE_BY_MESH.get(hoveredMesh) ?? null : null;

  const focusOn = useCallback((s: AnatomyStructure) => {
    const meshes = meshDescendants(s.id).map((m) => m.meshName as string);
    setFocus((f) => ({ meshes, nonce: (f?.nonce ?? 0) + 1 }));
  }, []);

  const pickStructure = useCallback(
    (s: AnatomyStructure) => {
      setSelectedId(s.id);
      enableSystem(s.system, true);
      if (s.meshName) setHidden((h) => (h.has(s.meshName!) ? new Set([...h].filter((x) => x !== s.meshName)) : h));
      focusOn(s);
    },
    [focusOn, enableSystem]
  );

  const onSelectMesh = useCallback(
    (mesh: string | null) => {
      const id = mesh ? STRUCTURE_BY_MESH.get(mesh)?.id ?? null : null;
      if (mode === 'quiz') {
        pickHandler.current?.(id);
        return;
      }
      setSelectedId(id);
    },
    [mode]
  );

  const quizBridge: QuizBridge = useMemo(
    () => ({
      highlight: (meshes, fly) => {
        setQuizHighlight(meshes ? new Set(meshes) : null);
        if (meshes && fly) setFocus((f) => ({ meshes, nonce: (f?.nonce ?? 0) + 1 }));
      },
      resetView: () => setResetNonce((n) => n + 1),
      prepareView: (system) => {
        setHidden(new Set());
        setIsolatedId(null);
        setClip(null);
        setPeel(0);
        setOpacity(1);
        setSelectedId(null);
        setMounted((m) => (m.has(system) ? m : new Set([...m, system])));
        setEnabled(new Set([system]));
        // No camera reset here: the first question flies the camera to its target right after.
      },
      setPickHandler: (fn) => {
        pickHandler.current = fn;
      },
      showPins: (next) => setPins(next),
      setPinHandler: (fn) => {
        pinHandler.current = fn;
      },
      setPrompt: (text) => setQuizPrompt(text),
    }),
    []
  );

  const resetAll = () => {
    setHidden(new Set());
    setIsolatedId(null);
    setOpacity(1);
    setPeel(0);
    setClip(null);
    if (mode === 'explore') setSelectedId(null);
    setResetNonce((n) => n + 1);
  };

  const switchMode = (next: LabMode) => {
    setMode(next);
    setSelectedId(null);
    setQuizHighlight(null);
    setPins(null);
    setQuizPrompt(null);
  };

  const quizSystems = AVAILABLE.map((s) => s.id);
  const anyLoaded = loaded.size > 0;

  const viewerFallback = (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-[#475569] dark:text-[#CBD5E1]">
      <TriangleAlert className="h-8 w-8 text-amber-500" aria-hidden="true" />
      <p className="max-w-sm leading-[1.9]">
        {pick(
          'تعذّر تشغيل العرض ثلاثي الأبعاد على هذا الجهاز أو المتصفح (WebGL). ما زال بإمكانك البحث عن التراكيب وقراءة معلوماتها من اللوحة الجانبية.',
          'The 3D view could not start on this device or browser (WebGL). You can still search structures and read their details in the side panel.'
        )}
      </p>
    </div>
  );

  return (
    <div className="space-y-4">
      <header className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 sm:p-5 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[#0A1630] text-white dark:bg-[#2F6BFF]">
              <Bone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-[#0A1630] dark:text-white">{pick('المختبر التشريحي', 'Anatomy Lab')}</h1>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                {pick('استكشف جسم الإنسان ثلاثي الأبعاد، مجاناً ومن المتصفح مباشرة', 'Explore the human body in 3D, free and right in your browser')}
              </p>
            </div>
          </div>
          <Link
            href="/credits"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] px-3 py-1.5 text-xs font-semibold text-[#0A1630] hover:border-[#2F6BFF] hover:text-[#2F6BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40 dark:border-[#1E325C] dark:text-white"
          >
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            {pick('المصادر والتراخيص', 'Sources & licenses')}
          </Link>
        </div>
        <p
          role="note"
          className="mt-3 flex items-start gap-2 rounded-[12px] bg-amber-50 p-3 text-xs leading-[1.8] text-amber-900 dark:bg-amber-500/10 dark:text-amber-200"
        >
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {pick(
            'هذا المختبر للتعليم فقط ولا يُعدّ استشارة طبية أو أداة تشخيص. الجسم المعروض نموذج توضيحي مبسّط نبنيه بالكود على جهازك، فالأشكال والمقاسات تقريبية. المصطلحات العربية بانتظار مراجعة مختصين.',
            'This lab is for education only. It is not medical advice or a diagnostic tool. The body is a simplified illustrative model generated in code on your device, so shapes and sizes are approximate. Arabic terms are awaiting expert review.'
          )}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section
          aria-label={pick('العارض ثلاثي الأبعاد', '3D viewer')}
          className="relative overflow-hidden rounded-[20px] border border-[#E2E8F0] bg-gradient-to-b from-[#F8FAFC] to-[#E9EEF7] lg:col-span-8 dark:border-[#1E325C] dark:from-[#0A1630] dark:to-[#070D1F]"
        >
          <div
            tabIndex={0}
            role="application"
            aria-roledescription={pick('عارض تشريحي', 'anatomy viewer')}
            aria-label={pick(
              'النموذج ثلاثي الأبعاد. الأسهم للتدوير، + و - للتكبير، Home لإعادة الضبط، Escape لإلغاء التحديد.',
              '3D model. Arrows rotate, + and - zoom, Home resets, Escape clears selection.'
            )}
            onKeyDown={(e) => {
              if (e.key === 'Escape') return setSelectedId(null);
              if (e.key === 'Home') {
                e.preventDefault();
                return setResetNonce((n) => n + 1);
              }
              if (keyHandler.current?.(e.key)) e.preventDefault();
            }}
            className="h-[62vh] min-h-[420px] w-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2F6BFF]"
          >
            {webgl === 'none' && viewerFallback}
            {webgl === 'ok' && (
              <ViewerBoundary fallback={viewerFallback}>
                <AnatomyViewer
                  systems={viewerSystems}
                  hidden={hidden}
                  isolated={isolatedMeshes}
                  selected={selectedMeshes}
                  hovered={hoveredMesh}
                  opacity={opacity}
                  clip={clip}
                  focus={focus}
                  resetNonce={resetNonce}
                  reducedMotion={reducedMotion}
                  lowPower={lowPower}
                  onSelect={onSelectMesh}
                  onHover={setHoveredMesh}
                  onSystemLoaded={onSystemLoaded}
                  pins={mode === 'quiz' ? pins : null}
                  onPinActivate={(n, id) => pinHandler.current?.(n, id)}
                  registerKeyHandler={registerKeyHandler}
                />
              </ViewerBoundary>
            )}
          </div>

          {/* Toolbar */}
          <div className="absolute inset-x-3 top-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={resetAll} className={toolbarBtn}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {pick('إعادة الضبط', 'Reset')}
            </button>
            {mode === 'explore' && (hidden.size > 0 || isolatedId) && (
              <button
                type="button"
                onClick={() => {
                  setHidden(new Set());
                  setIsolatedId(null);
                }}
                className={toolbarBtn}
              >
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {pick('إظهار الكل', 'Show all')}
                {hidden.size > 0 && <bdi dir="ltr" className="font-tabular text-[#64748B]">({hidden.size})</bdi>}
              </button>
            )}
            <label className={toolbarBtn}>
              {pick('الشفافية', 'Opacity')}
              <input
                type="range"
                min={0.15}
                max={1}
                step={0.05}
                value={opacity}
                onChange={(e) => setOpacity(Number(e.target.value))}
                className="w-20 accent-[#2F6BFF]"
                aria-valuetext={`${Math.round(opacity * 100)}%`}
              />
            </label>
          </div>

          {/* Hover / status line (names are hidden during a quiz so they do not give the answer away) */}
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
            <p
              aria-live="polite"
              className={cn(
                'min-h-8 rounded-[10px] bg-white/90 px-3 py-1.5 text-xs text-[#0A1630] backdrop-blur dark:bg-[#0A1630]/90 dark:text-white',
                mode === 'quiz' && quizPrompt && 'text-sm font-semibold'
              )}
            >
              {mode === 'quiz' ? (
                quizPrompt ?? pick('وضع الاختبار: الأسماء مخفية', 'Quiz mode: names are hidden')
              ) : hovered ? (
                <>
                  <span className="font-semibold">{pick(hovered.nameAr ?? hovered.nameEn, hovered.nameEn)}</span>
                  {hovered.nameAr && isAr && <bdi dir="ltr" className="ms-2 text-[#64748B]">{hovered.nameEn}</bdi>}
                </>
              ) : anyLoaded ? (
                pick('اضغط على أي تركيب لاختياره، أو مرّر المؤشر فوقه لمعرفة اسمه', 'Tap or click a structure to select it; hover to see its name')
              ) : (
                pick('جارٍ بناء النموذج…', 'Building the model…')
              )}
            </p>
            <p className="hidden items-center gap-1 rounded-[10px] bg-white/90 px-2 py-1.5 text-[11px] text-[#64748B] backdrop-blur sm:flex dark:bg-[#0A1630]/90">
              <Keyboard className="h-3.5 w-3.5" aria-hidden="true" />
              {pick('لوحة المفاتيح: الأسهم، + −، Home', 'Keys: arrows, + −, Home')}
            </p>
          </div>
        </section>

        <aside className="space-y-4 lg:col-span-4">
          <div role="tablist" aria-label={pick('وضع المختبر', 'Lab mode')} className="grid grid-cols-2 gap-1 rounded-[14px] bg-[#F1F5F9] p-1 dark:bg-[#070D1F]">
            {(
              [
                ['explore', pick('استكشاف', 'Explore'), Compass],
                ['quiz', pick('اختبار', 'Quiz'), GraduationCap],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mode === id}
                onClick={() => switchMode(id)}
                className={cn(
                  'inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40',
                  mode === id ? 'bg-white text-[#2F6BFF] shadow-sm dark:bg-[#0A1630]' : 'text-[#64748B] hover:text-[#0A1630] dark:hover:text-white'
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          {mode === 'explore' && <StructureSearch structures={ANATOMY_STRUCTURES} onPick={pickStructure} />}

          {mode === 'explore' && (
            <fieldset className={card}>
              <legend className="px-1 text-xs font-bold text-[#0A1630] dark:text-white">{pick('أجهزة الجسم', 'Body systems')}</legend>
              <ul className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {ANATOMY_SYSTEMS.map((sys) => {
                  const available = sys.available;
                  const on = enabled.has(sys.id);
                  const loading = on && !loaded.has(sys.id);
                  return (
                    <li key={sys.id}>
                      <label
                        className={cn(
                          'flex items-center gap-2 rounded-[10px] px-2 py-1.5 text-xs',
                          available ? 'cursor-pointer text-[#0A1630] hover:bg-[#F1F5F9] dark:text-white dark:hover:bg-[#1E325C]/50' : 'cursor-not-allowed text-[#94A3B8]'
                        )}
                      >
                        <input
                          type="checkbox"
                          disabled={!available}
                          checked={available && on}
                          onChange={() => enableSystem(sys.id, !on)}
                          className="accent-[#2F6BFF]"
                        />
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: sys.color }} aria-hidden="true" />
                        <span className="min-w-0 flex-1">{pick(sys.labelAr, sys.labelEn)}</span>
                        {!available && <span className="text-[10px]">{pick('قريباً', 'Soon')}</span>}
                        {loading && <span className="text-[10px] text-[#2F6BFF]">{pick('يجهّز…', 'Building…')}</span>}
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          )}

          {mode === 'explore' && (
            <div className={cn(card, 'space-y-4')}>
              <div>
                <label htmlFor="peel" className="flex items-center gap-1.5 text-xs font-bold text-[#0A1630] dark:text-white">
                  <Layers className="h-3.5 w-3.5 text-[#2F6BFF]" aria-hidden="true" />
                  {pick('تقشير الطبقات (من الخارج للداخل)', 'Peel layers (outside in)')}
                </label>
                <input
                  id="peel"
                  dir="ltr"
                  type="range"
                  min={0}
                  max={PEELABLE.length - 1}
                  step={1}
                  value={peel}
                  onChange={(e) => setPeel(Number(e.target.value))}
                  className="mt-2 w-full accent-[#2F6BFF]"
                  aria-valuetext={
                    peel === 0
                      ? pick('كل الطبقات ظاهرة', 'All layers shown')
                      : pick(
                          `مخفي: ${PEELABLE.slice(0, peel).map((id) => ANATOMY_SYSTEMS.find((s) => s.id === id)!.labelAr).join('، ')}`,
                          `Hidden: ${PEELABLE.slice(0, peel).map((id) => ANATOMY_SYSTEMS.find((s) => s.id === id)!.labelEn).join(', ')}`
                        )
                  }
                />
                {/* Range inputs ignore RTL in Chrome; keep the slider and its labels both left-to-right. */}
                <ol dir="ltr" className="mt-1 flex justify-between text-[10px] text-[#64748B]">
                  {PEELABLE.map((id, i) => {
                    const sys = ANATOMY_SYSTEMS.find((s) => s.id === id)!;
                    return (
                      <li key={id} className={cn(i < peel && 'line-through opacity-60')}>
                        {pick(sys.labelAr.replace('الجهاز ', ''), sys.labelEn.replace(' system', ''))}
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#0A1630] dark:text-white">
                  <Scissors className="h-3.5 w-3.5 text-[#2F6BFF]" aria-hidden="true" />
                  {pick('مقطع عرضي', 'Cross-section')}
                </p>
                <div role="radiogroup" aria-label={pick('محور المقطع', 'Section axis')} className="mt-2 grid grid-cols-4 gap-1">
                  {([null, 'x', 'y', 'z'] as (ClipAxis | null)[]).map((axis) => {
                    const active = (clip?.axis ?? null) === axis;
                    const label =
                      axis === null
                        ? pick('بدون', 'Off')
                        : axis === 'x'
                          ? pick('سهمي', 'Sagittal')
                          : axis === 'y'
                            ? pick('أفقي', 'Axial')
                            : pick('جبهي', 'Coronal');
                    return (
                      <button
                        key={axis ?? 'off'}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setClip(axis ? { axis, position: clip?.position ?? 0.5, flip: clip?.flip ?? false } : null)}
                        className={cn(
                          'h-8 rounded-[10px] border text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40',
                          active ? 'border-[#2F6BFF] bg-[#2F6BFF]/10 text-[#2F6BFF]' : 'border-[#E2E8F0] text-[#0A1630] dark:border-[#1E325C] dark:text-white'
                        )}
                      >
                        {label}
                        {axis && <bdi dir="ltr" className="ms-1 text-[10px] opacity-60">{axis.toUpperCase()}</bdi>}
                      </button>
                    );
                  })}
                </div>
                {clip && (
                  <div className="mt-2 flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={clip.position}
                      onChange={(e) => setClip({ ...clip, position: Number(e.target.value) })}
                      className="min-w-0 flex-1 accent-[#2F6BFF]"
                      aria-label={pick('موضع المقطع', 'Section position')}
                      aria-valuetext={`${Math.round(clip.position * 100)}%`}
                    />
                    <button
                      type="button"
                      onClick={() => setClip({ ...clip, flip: !clip.flip })}
                      aria-pressed={clip.flip}
                      className="h-8 rounded-[10px] border border-[#E2E8F0] px-2 text-[11px] font-semibold text-[#0A1630] hover:border-[#2F6BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2F6BFF]/40 dark:border-[#1E325C] dark:text-white"
                    >
                      {pick('اعكس', 'Flip')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {mode === 'explore' && (
            <InfoPanel
              structure={selected}
              isHidden={Boolean(selected?.meshName && hidden.has(selected.meshName))}
              isIsolated={Boolean(selected && isolatedId === selected.id)}
              onPick={pickStructure}
              onFocus={() => selected && focusOn(selected)}
              onIsolate={() => {
                if (!selected) return;
                setIsolatedId((cur) => (cur === selected.id ? null : selected.id));
                focusOn(selected);
              }}
              onToggleHidden={() => {
                const name = selected?.meshName;
                if (!name) return;
                setHidden((h) => {
                  const next = new Set(h);
                  if (next.has(name)) next.delete(name);
                  else next.add(name);
                  return next;
                });
              }}
            />
          )}

          {mode === 'quiz' && (
            <QuizPanel
              structures={ANATOMY_STRUCTURES}
              availableSystems={quizSystems}
              bridge={quizBridge}
            />
          )}
        </aside>
      </div>
    </div>
  );
}
