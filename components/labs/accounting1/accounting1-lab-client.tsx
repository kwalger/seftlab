'use client';

import React, { useEffect, useMemo, useReducer } from 'react';
import {
  BookOpen,
  BookMarked,
  CheckCircle2,
  FolderTree,
  HardDrive,
  Scale,
  Sparkles,
} from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { toast } from 'sonner';
import { auth, db } from '@/lib/firebase';
import {
  ACCOUNT_CATEGORY_META,
  getAccountsGroupedByCategory,
} from '@/lib/labs/accounting1/chart-of-accounts';
import {
  createEmptyLine,
  generateTrialBalance,
  postEntriesToTAccounts,
  validateJournalEntry,
} from '@/lib/labs/accounting1/engine';
import {
  ACCOUNTING1_EXERCISES,
  auditStudentSolution,
  FREE_PRACTICE_EXERCISE_ID,
  getExerciseById,
} from '@/lib/labs/accounting1/exercises';
import type {
  JournalEntry,
  JournalEntryType,
  LabAction,
  LabState,
  LabSubmissionReceipt,
  LabTabId,
  LabWorkspaceDraft,
} from '@/lib/labs/accounting1/types';
import { useAppStore } from '@/store/use-app-store';
import { ExercisePanel } from './exercise-panel';
import { GeneralJournal } from './general-journal';
import { TAccountsBoard } from './t-accounts-board';
import { TrialBalanceView } from './trial-balance-view';
import { cn } from '@/lib/utils';

const STORAGE_KEY = 'seftlab_accounting1_lab_draft_v1';
const DRAFT_VERSION = 1;

function createUniqueEntryId(): string {
  const uid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  return `entry-${uid}`;
}

function createDraftEntry(params?: {
  date?: string;
  type?: JournalEntryType;
  description?: string;
  exerciseTransactionId?: string;
}): JournalEntry {
  const type = params?.type ?? 'simple';
  const lines =
    type === 'compound'
      ? [createEmptyLine(), createEmptyLine(), createEmptyLine()]
      : [createEmptyLine(), createEmptyLine()];

  return {
    id: createUniqueEntryId(),
    date: params?.date || '2026-11-01',
    type,
    description: params?.description || '',
    lines,
    posted: false,
    exerciseTransactionId: params?.exerciseTransactionId,
  };
}

function createInitialEntriesMap(): Record<string, JournalEntry[]> {
  const map: Record<string, JournalEntry[]> = {
    [FREE_PRACTICE_EXERCISE_ID]: [createDraftEntry({ date: '2026-11-01' })],
  };
  for (const ex of ACCOUNTING1_EXERCISES) {
    const firstTx = ex.transactions[0];
    const firstExpected = ex.expectedEntries[0];
    map[ex.id] = [
      createDraftEntry({
        date: firstTx?.date || '2026-11-01',
        type: firstExpected?.entryType || 'simple',
        description: firstExpected?.title || '',
        exerciseTransactionId: firstTx?.id,
      }),
    ];
  }
  return map;
}

const INITIAL_LAB_STATE: LabState = {
  version: DRAFT_VERSION,
  activeExerciseId: ACCOUNTING1_EXERCISES[0].id,
  entriesByExercise: createInitialEntriesMap(),
  trialBalanceMode: 'totals',
  activeTab: 'journal',
  lastSavedAt: null,
  submissions: [],
  hydrated: false,
  lastAudit: null,
  isSubmitting: false,
};

function labReducer(state: LabState, action: LabAction): LabState {
  const currentEntries = state.entriesByExercise[state.activeExerciseId] ?? [];

  switch (action.type) {
    case 'HYDRATE_DRAFT': {
      const payload = action.payload;
      const mergedEntries = {
        ...state.entriesByExercise,
        ...(payload.entriesByExercise || {}),
      };
      return {
        ...state,
        activeExerciseId: payload.activeExerciseId || state.activeExerciseId,
        entriesByExercise: mergedEntries,
        trialBalanceMode: payload.trialBalanceMode || state.trialBalanceMode,
        activeTab: payload.activeTab || state.activeTab,
        lastSavedAt: payload.lastSavedAt ?? state.lastSavedAt,
        submissions: Array.isArray(payload.submissions)
          ? payload.submissions
          : state.submissions,
        hydrated: true,
      };
    }

    case 'SELECT_EXERCISE':
      return {
        ...state,
        activeExerciseId: action.exerciseId,
        lastAudit: null,
      };

    case 'SET_ACTIVE_TAB':
      return {
        ...state,
        activeTab: action.tab,
      };

    case 'SET_TRIAL_BALANCE_MODE':
      return {
        ...state,
        trialBalanceMode: action.mode,
      };

    case 'ADD_ENTRY':
      return {
        ...state,
        entriesByExercise: {
          ...state.entriesByExercise,
          [state.activeExerciseId]: [...currentEntries, action.entry],
        },
        lastSavedAt: new Date().toISOString(),
        lastAudit: null,
      };

    case 'UPDATE_ENTRY':
      return {
        ...state,
        entriesByExercise: {
          ...state.entriesByExercise,
          [state.activeExerciseId]: currentEntries.map((e) =>
            e.id === action.entryId ? action.entry : e
          ),
        },
        lastSavedAt: new Date().toISOString(),
        lastAudit: null,
      };

    case 'DELETE_ENTRY':
      return {
        ...state,
        entriesByExercise: {
          ...state.entriesByExercise,
          [state.activeExerciseId]: currentEntries.filter(
            (e) => e.id !== action.entryId
          ),
        },
        lastSavedAt: new Date().toISOString(),
        lastAudit: null,
      };

    case 'POST_ENTRY':
      return {
        ...state,
        entriesByExercise: {
          ...state.entriesByExercise,
          [state.activeExerciseId]: currentEntries.map((e) =>
            e.id === action.entryId
              ? { ...e, posted: true, postedAt: action.postedAt }
              : e
          ),
        },
        lastSavedAt: new Date().toISOString(),
        lastAudit: null,
      };

    case 'POST_ALL_BALANCED': {
      const targetSet = new Set(action.entryIds);
      return {
        ...state,
        entriesByExercise: {
          ...state.entriesByExercise,
          [state.activeExerciseId]: currentEntries.map((e) =>
            targetSet.has(e.id)
              ? { ...e, posted: true, postedAt: action.postedAt }
              : e
          ),
        },
        lastSavedAt: new Date().toISOString(),
        lastAudit: null,
      };
    }

    case 'UNPOST_ENTRY':
      return {
        ...state,
        entriesByExercise: {
          ...state.entriesByExercise,
          [state.activeExerciseId]: currentEntries.map((e) =>
            e.id === action.entryId
              ? { ...e, posted: false, postedAt: undefined }
              : e
          ),
        },
        lastSavedAt: new Date().toISOString(),
        lastAudit: null,
      };

    case 'RESET_EXERCISE_ENTRIES':
      return {
        ...state,
        entriesByExercise: {
          ...state.entriesByExercise,
          [state.activeExerciseId]: action.entries,
        },
        lastSavedAt: new Date().toISOString(),
        lastAudit: null,
      };

    case 'SET_AUDIT_RESULT':
      return {
        ...state,
        lastAudit: action.audit,
      };

    case 'SET_SUBMITTING':
      return {
        ...state,
        isSubmitting: action.isSubmitting,
      };

    case 'RECORD_SUBMISSION':
      return {
        ...state,
        isSubmitting: false,
        lastAudit: action.audit,
        submissions: [action.receipt, ...state.submissions].slice(0, 20),
        lastSavedAt: new Date().toISOString(),
      };
  }
}

const LAB_TABS: Array<{
  id: LabTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'journal', label: 'دفتر اليومية العامة', icon: BookOpen },
  { id: 'ledger', label: 'دفتر الأستاذ (حرف T)', icon: BookMarked },
  { id: 'trial-balance', label: 'ميزان المراجعة', icon: Scale },
  { id: 'accounts', label: 'شجرة الحسابات (20)', icon: FolderTree },
];

export function Accounting1LabClient() {
  const { user, currentStudent, awardLabXp } = useAppStore();
  const [state, dispatch] = useReducer(labReducer, INITIAL_LAB_STATE);

  // تحميل المسودة المحفوظة من LocalStorage بعد تركيب الواجهة (تجنباً لأي تعارض SSR)
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<LabWorkspaceDraft>;
          if (parsed && parsed.version === DRAFT_VERSION) {
            dispatch({ type: 'HYDRATE_DRAFT', payload: parsed });
            return;
          }
        }
      } catch {
        // ignore corrupted draft
      }
      dispatch({ type: 'HYDRATE_DRAFT', payload: {} });
    });

    return () => cancelAnimationFrame(frame);
  }, []);

  // حفظ تلقائي للمسودة في LocalStorage مع كل تعديل بدون أي اتصال بالسيرفر
  useEffect(() => {
    if (!state.hydrated) return;
    try {
      const draft: LabWorkspaceDraft = {
        version: state.version,
        activeExerciseId: state.activeExerciseId,
        entriesByExercise: state.entriesByExercise,
        trialBalanceMode: state.trialBalanceMode,
        activeTab: state.activeTab,
        lastSavedAt: state.lastSavedAt,
        submissions: state.submissions,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // ignore storage quota errors
    }
  }, [
    state.hydrated,
    state.version,
    state.activeExerciseId,
    state.entriesByExercise,
    state.trialBalanceMode,
    state.activeTab,
    state.lastSavedAt,
    state.submissions,
  ]);

  const activeEntries = useMemo(
    () => state.entriesByExercise[state.activeExerciseId] ?? [],
    [state.entriesByExercise, state.activeExerciseId]
  );

  // كل الترحيل وحسابات T وميزان المراجعة تتم لحظياً في متصفح الطالب
  const ledgers = useMemo(
    () => postEntriesToTAccounts(activeEntries),
    [activeEntries]
  );

  const trialBalance = useMemo(
    () => generateTrialBalance(ledgers, activeEntries),
    [ledgers, activeEntries]
  );

  const groupedAccounts = useMemo(() => getAccountsGroupedByCategory(), []);

  const latestSubmissionForExercise = useMemo(
    () =>
      state.submissions.find((s) => s.exerciseId === state.activeExerciseId),
    [state.submissions, state.activeExerciseId]
  );

  const handleAddEntry = (entryType: JournalEntryType) => {
    const ex = getExerciseById(state.activeExerciseId);
    const defaultDate = ex?.transactions[0]?.date || '2026-11-01';
    dispatch({
      type: 'ADD_ENTRY',
      entry: createDraftEntry({ date: defaultDate, type: entryType }),
    });
  };

  const handlePrepareTransactionEntry = (
    txId: string,
    date: string,
    title: string
  ) => {
    const ex = getExerciseById(state.activeExerciseId);
    const expected = ex?.expectedEntries.find(
      (item) => item.transactionId === txId
    );
    dispatch({
      type: 'ADD_ENTRY',
      entry: createDraftEntry({
        date,
        type: expected?.entryType || 'simple',
        description: title,
        exerciseTransactionId: txId,
      }),
    });
    dispatch({ type: 'SET_ACTIVE_TAB', tab: 'journal' });
    toast.success(`تم تحضير قيد «${title}» في دفتر اليومية.`);
  };

  const handlePostEntry = (entryId: string) => {
    const target = activeEntries.find((e) => e.id === entryId);
    if (!target) return;
    const validation = validateJournalEntry(target);
    if (!validation.isValid) {
      toast.error(validation.errors[0] || 'القيد غير متزن ولا يمكن ترحيله.');
      return;
    }
    dispatch({
      type: 'POST_ENTRY',
      entryId,
      postedAt: new Date().toISOString(),
    });
    toast.success('تم ترحيل القيد إلى دفتر الأستاذ العام وتحديث ميزان المراجعة.');
  };

  const handlePostAllBalanced = () => {
    const validIds = activeEntries
      .filter((e) => !e.posted && validateJournalEntry(e).isValid)
      .map((e) => e.id);
    if (validIds.length === 0) {
      toast.info('لا توجد قيود متزنة بانتظار الترحيل.');
      return;
    }
    dispatch({
      type: 'POST_ALL_BALANCED',
      entryIds: validIds,
      postedAt: new Date().toISOString(),
    });
    toast.success(`تم ترحيل ${validIds.length} قيود إلى دفتر الأستاذ بنجاح.`);
  };

  const handleRunAudit = () => {
    const ex = getExerciseById(state.activeExerciseId);
    if (!ex) return;
    const audit = auditStudentSolution(ex, activeEntries, ledgers);
    dispatch({ type: 'SET_AUDIT_RESULT', audit });
    if (audit.isPerfect) {
      toast.success('أحسنت! جميع القيود والترحيل مطابقة للحل النموذجي 100%.');
    } else {
      toast.info(`نتيجة التدقيق: ${audit.overallScorePct}% — راجع التفاصيل أسفل التمرين.`);
    }
  };

  const handleSubmitSolution = async () => {
    const ex = getExerciseById(state.activeExerciseId);
    if (!ex || state.isSubmitting) return;

    dispatch({ type: 'SET_SUBMITTING', isSubmitting: true });
    const audit = auditStudentSolution(ex, activeEntries, ledgers);
    const postedCount = activeEntries.filter((e) => e.posted).length;
    const submittedAt = new Date().toISOString();

    let receiptId = `local-${Date.now()}`;
    let storageMode: 'firestore' | 'local' = 'local';

    try {
      // طلب واحد فقط للسيرفر (Firestore) عند تسليم الواجب
      const docRef = await addDoc(collection(db, 'accounting_lab_submissions'), {
        exerciseId: ex.id,
        exerciseTitle: ex.title,
        studentUid: auth.currentUser?.uid || user?.id || currentStudent.username,
        studentEmail: auth.currentUser?.email || user?.email || '',
        studentUsername: user?.username || currentStudent.username,
        studentName: user?.name || currentStudent.fullName,
        scorePct: audit.overallScorePct,
        correctCount: audit.correctCount,
        totalTransactions: audit.totalTransactions,
        entriesCount: activeEntries.length,
        postedCount,
        trialBalanceTotals: {
          sumDebit: trialBalance.sumTotalDebit,
          sumCredit: trialBalance.sumTotalCredit,
          isBalanced: trialBalance.isBalancesBalanced,
        },
        entries: activeEntries,
        submittedAt,
      });
      receiptId = docRef.id;
      storageMode = 'firestore';
    } catch {
      // احتياط محلي إذا كانت قواعد Firestore للعميل مقيدة
      storageMode = 'local';
    }

    const receipt: LabSubmissionReceipt = {
      id: receiptId,
      exerciseId: ex.id,
      exerciseTitle: ex.title,
      scorePct: audit.overallScorePct,
      submittedAt,
      storageMode,
      entriesCount: activeEntries.length,
      postedCount,
    };

    dispatch({ type: 'RECORD_SUBMISSION', receipt, audit });

    if (audit.overallScorePct >= 70) {
      awardLabXp(
        'accounting',
        audit.isPerfect ? 100 : 50,
        `تسليم تمرين محاسبة (1): ${ex.title}`
      );
    }

    if (storageMode === 'firestore') {
      toast.success(`تم تسليم الحل وحفظه في Firestore بنجاح (${audit.overallScorePct}%).`);
    } else {
      toast.success(`تم توثيق تسليم الحل (${audit.overallScorePct}%) وحفظه في مسودتك المحلية.`);
    }
  };

  const handleResetExercise = () => {
    const ex = getExerciseById(state.activeExerciseId);
    const firstTx = ex?.transactions[0];
    const firstExpected = ex?.expectedEntries[0];
    const freshEntries = [
      createDraftEntry({
        date: firstTx?.date || '2026-11-01',
        type: firstExpected?.entryType || 'simple',
        description: firstExpected?.title || '',
        exerciseTransactionId: firstTx?.id,
      }),
    ];
    dispatch({ type: 'RESET_EXERCISE_ENTRIES', entries: freshEntries });
    toast.success('تمت إعادة ضبط قيود التمرين الحالي.');
  };

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl space-y-5 px-0 py-1 sm:px-4 sm:py-4 md:py-6">
      {/* ترويسة المختبر */}
      <section className="relative overflow-hidden rounded-[28px] border border-[#E2E8F0] bg-white p-5 shadow-xs sm:p-6 dark:border-[#1E325C] dark:bg-[#0A1630]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-16 h-56 w-56 rounded-full bg-[#2F6BFF]/10 blur-3xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2F6BFF]/10 px-3 py-1 text-[11px] font-bold text-[#2F6BFF]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>محاسبة (1) · Zero Server Load</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <HardDrive className="h-3.5 w-3.5" />
                <span>
                  {state.lastSavedAt
                    ? 'محفوظ تلقائياً في LocalStorage'
                    : 'حفظ تلقائي محلي مفعّل'}
                </span>
              </span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#0A1630] sm:text-2xl dark:text-white">
              مختبر المحاسبة التفاعلي لمادة محاسبة (1)
            </h1>
            <p className="text-xs text-[#526077] sm:text-sm dark:text-[#94A3B8]">
              دفتر اليومية العامة (بسيط ومركب)، الترحيل لحسابات الأستاذ حرف (T) مع الترصيد، ميزان المراجعة بالمجاميع والأرصدة، وبنك تمارين محاسبة (1).
            </p>
          </div>

          {/* مؤشرات الحالة السريعة */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E325C] dark:bg-[#070D1F]">
              <p className="font-tabular text-base font-extrabold text-[#0A1630] dark:text-white">
                {activeEntries.length}
              </p>
              <p className="text-[10.5px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                القيود
              </p>
            </div>
            <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E325C] dark:bg-[#070D1F]">
              <p className="font-tabular text-base font-extrabold text-[#2F6BFF]">
                {ledgers.length}
              </p>
              <p className="text-[10.5px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                حسابات T
              </p>
            </div>
            <div className="rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 dark:border-[#1E325C] dark:bg-[#070D1F]">
              <p className="font-tabular flex items-center justify-center gap-1 text-base font-extrabold text-emerald-600 dark:text-emerald-400">
                {trialBalance.isBalancesBalanced ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-xs">متزن</span>
                  </>
                ) : (
                  <span className="text-xs text-[#64748B]">—</span>
                )}
              </p>
              <p className="text-[10.5px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                الميزان
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* لوحة التمرين والتمارين التطبيقية */}
      <ExercisePanel
        activeExerciseId={state.activeExerciseId}
        entries={activeEntries}
        lastAudit={state.lastAudit}
        latestSubmission={latestSubmissionForExercise}
        isSubmitting={state.isSubmitting}
        onSelectExercise={(exerciseId) =>
          dispatch({ type: 'SELECT_EXERCISE', exerciseId })
        }
        onPrepareTransactionEntry={handlePrepareTransactionEntry}
        onRunAudit={handleRunAudit}
        onSubmitSolution={handleSubmitSolution}
        onResetExercise={handleResetExercise}
      />

      {/* شريط التنقل بين أدوات المحاسبة */}
      <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
        <div
          role="tablist"
          aria-label="أقسام مختبر محاسبة 1"
          className="inline-flex min-w-full gap-1.5 rounded-full border border-[#E2E8F0] bg-white p-1.5 shadow-xs sm:min-w-0 dark:border-[#1E325C] dark:bg-[#0A1630]"
        >
          {LAB_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = state.activeTab === tab.id;
            const badgeText =
              tab.id === 'journal'
                ? `${activeEntries.length}`
                : tab.id === 'ledger'
                ? `${ledgers.length}`
                : tab.id === 'trial-balance'
                ? `${trialBalance.rows.length}`
                : null;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => dispatch({ type: 'SET_ACTIVE_TAB', tab: tab.id })}
                className={cn(
                  'inline-flex min-h-[40px] flex-1 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-xs font-bold transition-all sm:flex-initial sm:text-sm',
                  isActive
                    ? 'bg-[#0A1630] text-white shadow-sm dark:bg-[#2F6BFF]'
                    : 'text-[#64748B] hover:text-[#0A1630] dark:text-[#94A3B8] dark:hover:text-white'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{tab.label}</span>
                {badgeText !== null && (
                  <span
                    className={cn(
                      'font-tabular rounded-full px-2 py-0.5 text-[10px] font-bold',
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#F1F5F9] text-[#475569] dark:bg-[#1E325C] dark:text-[#CBD5E1]'
                    )}
                  >
                    {badgeText}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* محتوى التبويب النشط */}
      {state.activeTab === 'journal' && (
        <GeneralJournal
          entries={activeEntries}
          onAddEntry={handleAddEntry}
          onUpdateEntry={(entryId, entry) =>
            dispatch({ type: 'UPDATE_ENTRY', entryId, entry })
          }
          onDeleteEntry={(entryId) =>
            dispatch({ type: 'DELETE_ENTRY', entryId })
          }
          onPostEntry={handlePostEntry}
          onUnpostEntry={(entryId) =>
            dispatch({ type: 'UNPOST_ENTRY', entryId })
          }
          onPostAllBalanced={handlePostAllBalanced}
        />
      )}

      {state.activeTab === 'ledger' && (
        <TAccountsBoard
          ledgers={ledgers}
          unpostedCount={trialBalance.unpostedEntriesCount}
          onGoToJournal={() =>
            dispatch({ type: 'SET_ACTIVE_TAB', tab: 'journal' })
          }
        />
      )}

      {state.activeTab === 'trial-balance' && (
        <TrialBalanceView
          report={trialBalance}
          mode={state.trialBalanceMode}
          onModeChange={(mode) =>
            dispatch({ type: 'SET_TRIAL_BALANCE_MODE', mode })
          }
          onGoToJournal={() =>
            dispatch({ type: 'SET_ACTIVE_TAB', tab: 'journal' })
          }
        />
      )}

      {state.activeTab === 'accounts' && (
        <div className="space-y-4">
          <div className="rounded-[20px] border border-[#E2E8F0] bg-white p-4 shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0A1630] dark:text-white">
              <FolderTree className="h-4.5 w-4.5 text-[#2F6BFF]" />
              <span>شجرة الحسابات الأكاديمية لمقرر محاسبة (1)</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              الدليل القياسي المعتمد للحسابات وطبيعتها المحاسبية (مدين / دائن) المستخدم في جميع تمارين المختبر.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {groupedAccounts.map((group) => (
              <section
                key={group.category}
                className="overflow-hidden rounded-[20px] border border-[#E2E8F0] bg-white shadow-xs dark:border-[#1E325C] dark:bg-[#0A1630]"
              >
                <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 dark:border-[#1E325C] dark:bg-[#070D1F]">
                  <span
                    className={cn(
                      'rounded-full border px-3 py-0.5 text-xs font-bold',
                      ACCOUNT_CATEGORY_META[group.category].badgeClass
                    )}
                  >
                    {group.labelAr}
                  </span>
                  <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#94A3B8]">
                    {group.accounts.length} حسابات
                  </span>
                </div>
                <div className="divide-y divide-[#F1F5F9] dark:divide-[#1E325C]/60">
                  {group.accounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="flex items-start justify-between gap-3 px-4 py-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-tabular rounded-[6px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10.5px] font-bold text-[#475569] dark:bg-[#1E325C] dark:text-[#CBD5E1]">
                            {acc.code}
                          </span>
                          <span className="font-bold text-[#0A1630] dark:text-white">
                            حـ/ {acc.nameAr}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {acc.description}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold',
                          acc.normalBalance === 'debit'
                            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                            : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
                        )}
                      >
                        طبيعته: {acc.normalBalance === 'debit' ? 'مدين' : 'دائن'}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
