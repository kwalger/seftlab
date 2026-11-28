'use client';

import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { toast } from 'sonner';
import { db } from '@/lib/firebase';
import { WALKTHROUGH_STEPS } from '@/lib/labs/excel-lab/knowledge-hub';
import {
  cellKey,
  computeSelectionStats,
  evaluateSheet,
  normalizeRange,
  parseCellKey,
} from '@/lib/labs/excel-lab/formula-engine';
import {
  autoBalanceStructuredEntry,
} from '@/lib/labs/excel-lab/accounting-invariants';
import {
  loadWorkbookFromIdb,
  saveWorkbookToIdb,
} from '@/lib/labs/excel-lab/idb-storage';
import {
  auditJournalSheetBalance,
  buildIntegratedStatements,
  createBlankSheet,
  createDefaultWorkbookSheets,
  extractStructuredJournalEntries,
  writeStructuredEntriesToJournalSheet,
} from '@/lib/labs/excel-lab/templates';
import {
  exportSheetToCsv,
  exportWorkbookToOfficialPdf,
  exportWorkbookToXlsx,
} from '@/lib/labs/excel-lab/xlsx-exporter';
import type {
  CellBorderPreset,
  CellData,
  CellStyle,
  CellStylePresetId,
  ChangeLogItem,
  EvaluatedCell,
  IncomeStatementStandard,
  LabViewMode,
  MergeRange,
  MobilePrimaryTab,
  StructuredJournalEntry,
  TemplatePresetId,
  WorkbookAction,
  WorkbookSnapshot,
  WorkbookState,
  WorksheetData,
  WorksheetKind,
} from '@/lib/labs/excel-lab/types';
import { useAppStore } from '@/store/use-app-store';
import { cn } from '@/lib/utils';
import { ExcelRibbon } from './excel-ribbon';
import { FormulaBar } from './formula-bar';
import { MobileBottomNav5 } from './mobile-bottom-nav-5';
import { MobileJournalCards } from './mobile-journal-cards';
import { MobileMoreHub } from './mobile-more-hub';
import { NewEntryBottomSheet } from './new-entry-bottom-sheet';
import { ResponsiveStatementsView } from './responsive-statements-view';

// تحميل كسول للوحدات الثقيلة والجوال/المتقدم لتحسين سرعة البدء
const SpreadsheetGrid = dynamic(
  () => import('./spreadsheet-grid').then((m) => m.SpreadsheetGrid),
  { ssr: false }
);
const WorksheetTabsBar = dynamic(
  () => import('./worksheet-tabs-bar').then((m) => m.WorksheetTabsBar),
  { ssr: false }
);
const KnowledgeHubDrawer = dynamic(
  () => import('./knowledge-hub-drawer').then((m) => m.KnowledgeHubDrawer),
  { ssr: false }
);
const ModulesCurriculumDrawer = dynamic(
  () =>
    import('./modules-curriculum-drawer').then((m) => m.ModulesCurriculumDrawer),
  { ssr: false }
);
const StandardsUpdatesDrawer = dynamic(
  () =>
    import('./standards-updates-drawer').then((m) => m.StandardsUpdatesDrawer),
  { ssr: false }
);
const SmartWalkthroughOverlay = dynamic(
  () => import('./smart-walkthrough').then((m) => m.SmartWalkthroughOverlay),
  { ssr: false }
);
const BeginnerConceptsModal = dynamic(
  () => import('./smart-walkthrough').then((m) => m.BeginnerConceptsModal),
  { ssr: false }
);

const STORAGE_KEY = 'seftlab_smart_accounting_lab_v3';
const WORKBOOK_VERSION = 3;

function createSnapshotFromState(state: WorkbookState): WorkbookSnapshot {
  return {
    version: state.version,
    sheets: state.sheets,
    activeSheetId: state.activeSheetId,
    activeCell: state.activeCell,
    selection: state.selection,
    zoom: state.zoom,
    autoSyncEnabled: state.autoSyncEnabled,
    incomeStatementStandard: state.incomeStatementStandard,
    accountUsageCounts: state.accountUsageCounts,
    changeLog: state.changeLog,
    lastSavedAt: state.lastSavedAt,
  };
}

// تراجع وإعادة غير محدود طوال الجلسة
function pushUndoSnapshot(state: WorkbookState): WorkbookSnapshot[] {
  return [...state.past, createSnapshotFromState(state)];
}

function appendChangeLog(
  current: ChangeLogItem[],
  actionAr: string,
  detailsAr: string
): ChangeLogItem[] {
  const item: ChangeLogItem = {
    id: `chg-${Date.now()}-${current.length}`,
    timestamp: new Date().toISOString(),
    actionAr,
    detailsAr,
  };
  return [item, ...current].slice(0, 120);
}

function applyIntegratedSheetsUpdate(
  sheets: WorksheetData[],
  payload: {
    ledgerCells: Record<string, CellData>;
    ledgerMerges: MergeRange[];
    trialCells: Record<string, CellData>;
    trialMerges: MergeRange[];
    incomeCells: Record<string, CellData>;
    incomeMerges: MergeRange[];
    balanceCells: Record<string, CellData>;
    balanceMerges: MergeRange[];
    equityCells: Record<string, CellData>;
    equityMerges: MergeRange[];
    cashFlowCells: Record<string, CellData>;
    cashFlowMerges: MergeRange[];
  }
): WorksheetData[] {
  return sheets.map((s) => {
    if (s.kind === 'ledger' || s.id === 'sheet-ledger') {
      return { ...s, cells: payload.ledgerCells, merges: payload.ledgerMerges };
    }
    if (s.kind === 'trial-balance' || s.id === 'sheet-trial-balance') {
      return { ...s, cells: payload.trialCells, merges: payload.trialMerges };
    }
    if (s.kind === 'income-statement' || s.id === 'sheet-income-statement') {
      return { ...s, cells: payload.incomeCells, merges: payload.incomeMerges };
    }
    if (s.kind === 'balance-sheet' || s.id === 'sheet-balance-sheet') {
      return {
        ...s,
        cells: payload.balanceCells,
        merges: payload.balanceMerges,
      };
    }
    if (s.kind === 'equity-changes' || s.id === 'sheet-equity-changes') {
      return { ...s, cells: payload.equityCells, merges: payload.equityMerges };
    }
    if (s.kind === 'cash-flows' || s.id === 'sheet-cash-flows') {
      return {
        ...s,
        cells: payload.cashFlowCells,
        merges: payload.cashFlowMerges,
      };
    }
    return s;
  });
}

function applyAutoSyncIfEnabled(state: WorkbookState): WorkbookState {
  if (!state.autoSyncEnabled) return state;
  const journalSheet =
    state.sheets.find((s) => s.kind === 'journal') || state.sheets[0];
  if (!journalSheet) return state;

  const journalEv = evaluateSheet(journalSheet.id, state.sheets);
  const integrated = buildIntegratedStatements(
    journalSheet,
    journalEv,
    state.incomeStatementStandard
  );
  const audit = auditJournalSheetBalance(journalSheet, journalEv);

  return {
    ...state,
    sheets: applyIntegratedSheetsUpdate(state.sheets, integrated),
    auditResult: audit,
  };
}

function getInitialWorkbookState(): WorkbookState {
  const sheets = createDefaultWorkbookSheets('comprehensive', 'IAS1');
  const journalEv = evaluateSheet(sheets[0].id, sheets);
  const initialAudit = auditJournalSheetBalance(sheets[0], journalEv);

  return {
    version: WORKBOOK_VERSION,
    sheets,
    activeSheetId: sheets[0].id,
    activeCell: { row: 2, col: 1 },
    selection: { start: { row: 2, col: 1 }, end: { row: 2, col: 1 } },
    zoom: 100,
    autoSyncEnabled: true,
    incomeStatementStandard: 'IAS1',
    accountUsageCounts: {
      الصندوق: 5,
      البنك: 5,
      المشتريات: 2,
      المبيعات: 2,
      'رأس المال': 1,
    },
    changeLog: [],
    lastSavedAt: null,
    hydrated: false,
    ribbonTab: 'home',
    editingCell: null,
    editDraft: '',
    auditResult: initialAudit,
    clipboard: null,
    past: [],
    future: [],
  };
}

function shiftFormulaRowOrCol(
  raw: string,
  rowOffset: number,
  colOffset: number
): string {
  if (!raw.startsWith('=')) return raw;
  return raw.replace(
    /\b([A-Za-z]+)([1-9][0-9]*)\b/g,
    (match, letters, rowStr) => {
      const addr = parseCellKey(`${letters}${rowStr}`);
      if (!addr) return match;
      const nextRow = Math.max(0, addr.row + rowOffset);
      const nextCol = Math.max(0, addr.col + colOffset);
      return cellKey(nextRow, nextCol);
    }
  );
}

function mutateActiveSheet(
  sheets: WorksheetData[],
  activeSheetId: string,
  updater: (sheet: WorksheetData) => WorksheetData
): WorksheetData[] {
  return sheets.map((s) => (s.id === activeSheetId ? updater(s) : s));
}

function getLogicalRowColSpan(kind: WorksheetKind): number {
  if (kind === 'journal') return 5;
  if (kind === 'trial-balance') return 6;
  if (
    kind === 'income-statement' ||
    kind === 'equity-changes' ||
    kind === 'cash-flows'
  )
    return 3;
  if (kind === 'balance-sheet') return 6;
  if (kind === 'ledger') return 13;
  return 7;
}

function buildSmartPresetStyle(preset: CellStylePresetId): Partial<CellStyle> {
  const uniformBorders = {
    borderTop: 'thin' as const,
    borderRight: 'thin' as const,
    borderBottom: 'thin' as const,
    borderLeft: 'thin' as const,
  };

  switch (preset) {
    case 'balanced':
      return {
        bgColor: '#ecfdf5',
        textColor: '#065f46',
        bold: true,
        ...uniformBorders,
      };
    case 'warning':
      return {
        bgColor: '#fffbeb',
        textColor: '#92400e',
        bold: true,
        ...uniformBorders,
      };
    case 'error':
      return {
        bgColor: '#fff1f2',
        textColor: '#9f1239',
        bold: true,
        ...uniformBorders,
      };
    case 'header':
      return {
        bgColor: '#1e40af',
        textColor: '#ffffff',
        bold: true,
        ...uniformBorders,
      };
    case 'accent':
      return {
        bgColor: '#eff6ff',
        textColor: '#1e3a8a',
        bold: true,
        ...uniformBorders,
      };
    case 'clear':
      return {
        bgColor: undefined,
        textColor: undefined,
        bold: false,
        ...uniformBorders,
      };
  }
}

function workbookReducer(
  state: WorkbookState,
  action: WorkbookAction
): WorkbookState {
  const activeSheet =
    state.sheets.find((s) => s.id === state.activeSheetId) || state.sheets[0];

  switch (action.type) {
    case 'HYDRATE_WORKBOOK': {
      const p = action.payload;
      if (Array.isArray(p.sheets) && p.sheets.length > 0) {
        const validActiveId = p.sheets.some((s) => s.id === p.activeSheetId)
          ? (p.activeSheetId as string)
          : p.sheets[0].id;
        const hydratedState: WorkbookState = {
          ...state,
          sheets: p.sheets,
          activeSheetId: validActiveId,
          activeCell: p.activeCell || state.activeCell,
          selection: p.selection || state.selection,
          zoom: p.zoom || 100,
          autoSyncEnabled: p.autoSyncEnabled ?? true,
          incomeStatementStandard: p.incomeStatementStandard ?? 'IAS1',
          accountUsageCounts: p.accountUsageCounts || state.accountUsageCounts,
          changeLog: Array.isArray(p.changeLog) ? p.changeLog : state.changeLog,
          lastSavedAt: p.lastSavedAt ?? state.lastSavedAt,
          hydrated: true,
        };
        return applyAutoSyncIfEnabled(hydratedState);
      }
      return { ...state, hydrated: true };
    }

    case 'SET_RIBBON_TAB':
      return { ...state, ribbonTab: action.tab };

    case 'SET_ACTIVE_SHEET':
      return {
        ...state,
        activeSheetId: action.sheetId,
        editingCell: null,
        editDraft: '',
        activeCell: { row: 0, col: 0 },
        selection: { start: { row: 0, col: 0 }, end: { row: 0, col: 0 } },
      };

    case 'ADD_SHEET':
      return {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: [...state.sheets, action.sheet],
        activeSheetId: action.sheet.id,
        editingCell: null,
        editDraft: '',
        activeCell: { row: 0, col: 0 },
        selection: { start: { row: 0, col: 0 }, end: { row: 0, col: 0 } },
        changeLog: appendChangeLog(
          state.changeLog,
          'إضافة ورقة عمل',
          `تم إنشاء ورقة «${action.sheet.name}»`
        ),
        lastSavedAt: new Date().toISOString(),
      };

    case 'RENAME_SHEET':
      return {
        ...state,
        sheets: state.sheets.map((s) =>
          s.id === action.sheetId ? { ...s, name: action.name } : s
        ),
        lastSavedAt: new Date().toISOString(),
      };

    case 'DELETE_SHEET': {
      if (state.sheets.length <= 1) return state;
      const nextSheets = state.sheets.filter((s) => s.id !== action.sheetId);
      const nextActive =
        state.activeSheetId === action.sheetId
          ? nextSheets[0].id
          : state.activeSheetId;
      return {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: nextSheets,
        activeSheetId: nextActive,
        lastSavedAt: new Date().toISOString(),
      };
    }

    case 'SET_SELECTION':
      return {
        ...state,
        activeCell: action.activeCell,
        selection: action.selection,
      };

    case 'START_EDITING': {
      const k = cellKey(action.cell.row, action.cell.col);
      const existingRaw = activeSheet.cells[k]?.raw ?? '';
      return {
        ...state,
        editingCell: action.cell,
        editDraft:
          action.initialValue !== undefined ? action.initialValue : existingRaw,
      };
    }

    case 'SET_EDIT_DRAFT':
      return { ...state, editDraft: action.value };

    case 'CANCEL_EDIT':
      return { ...state, editingCell: null, editDraft: '' };

    case 'COMMIT_EDIT': {
      if (!state.editingCell) return state;
      const targetCell = state.editingCell;
      const k = cellKey(targetCell.row, targetCell.col);
      const prevCell = activeSheet.cells[k];
      const nextRaw = state.editDraft;
      const nextCells = { ...activeSheet.cells };

      if (nextRaw === '' && !prevCell?.style) {
        delete nextCells[k];
      } else {
        nextCells[k] = {
          ...(prevCell || {}),
          raw: nextRaw,
        };
      }

      let nextActive = state.activeCell;
      if (action.moveDirection === 'down') {
        nextActive = {
          row: Math.min(activeSheet.rowCount - 1, targetCell.row + 1),
          col: targetCell.col,
        };
      } else if (action.moveDirection === 'next') {
        nextActive = {
          row: targetCell.row,
          col: Math.min(activeSheet.colCount - 1, targetCell.col + 1),
        };
      }

      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          cells: nextCells,
        })),
        editingCell: null,
        editDraft: '',
        activeCell: nextActive,
        selection: { start: nextActive, end: nextActive },
        auditResult: null,
        changeLog: appendChangeLog(
          state.changeLog,
          'تعديل خلية في الجدول',
          `الخلية ${k} في «${activeSheet.name}» ⟵ ${nextRaw || '(فارغ)'}`
        ),
        lastSavedAt: new Date().toISOString(),
      };

      return applyAutoSyncIfEnabled(nextState);
    }

    case 'UPDATE_CELLS': {
      const nextCells = { ...activeSheet.cells };
      for (const [k, val] of Object.entries(action.updates)) {
        if (val === null) {
          delete nextCells[k];
        } else {
          nextCells[k] = val;
        }
      }
      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          cells: nextCells,
        })),
        editingCell: null,
        editDraft: '',
        auditResult: null,
        lastSavedAt: new Date().toISOString(),
      };
      return applyAutoSyncIfEnabled(nextState);
    }

    case 'APPLY_STYLE_TO_SELECTION': {
      const norm = normalizeRange(state.selection);
      const nextCells = { ...activeSheet.cells };
      for (let r = norm.startRow; r <= norm.endRow; r += 1) {
        for (let c = norm.startCol; c <= norm.endCol; c += 1) {
          const k = cellKey(r, c);
          const existing = nextCells[k] || { raw: '' };
          nextCells[k] = {
            ...existing,
            style: {
              ...(existing.style || {}),
              ...action.stylePatch,
            },
          };
        }
      }
      return {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          cells: nextCells,
        })),
        lastSavedAt: new Date().toISOString(),
      };
    }

    case 'APPLY_SMART_STYLE_PRESET': {
      const norm = normalizeRange(state.selection);
      const stylePatch = buildSmartPresetStyle(action.preset);
      const startCol = action.scope === 'row' ? 0 : norm.startCol;
      const endCol =
        action.scope === 'row'
          ? getLogicalRowColSpan(activeSheet.kind)
          : norm.endCol;
      const nextCells = { ...activeSheet.cells };

      for (let r = norm.startRow; r <= norm.endRow; r += 1) {
        for (let c = startCol; c <= endCol; c += 1) {
          const k = cellKey(r, c);
          const existing = nextCells[k] || { raw: '' };
          nextCells[k] = {
            ...existing,
            style: {
              ...(existing.style || {}),
              ...stylePatch,
            },
          };
        }
      }

      return {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          cells: nextCells,
        })),
        lastSavedAt: new Date().toISOString(),
      };
    }

    case 'APPLY_BORDER_PRESET': {
      const norm = normalizeRange(state.selection);
      const nextCells = { ...activeSheet.cells };
      const patchBorder = (
        r: number,
        c: number,
        patch: Partial<CellStyle>
      ) => {
        const k = cellKey(r, c);
        const cur = nextCells[k] || { raw: '' };
        nextCells[k] = {
          ...cur,
          style: {
            ...(cur.style || {}),
            ...patch,
          },
        };
      };

      const applyPresetToCell = (
        r: number,
        c: number,
        preset: CellBorderPreset
      ) => {
        if (preset === 'none') {
          patchBorder(r, c, {
            borderTop: undefined,
            borderRight: undefined,
            borderBottom: undefined,
            borderLeft: undefined,
          });
        } else if (preset === 'all') {
          patchBorder(r, c, {
            borderTop: 'thin',
            borderRight: 'thin',
            borderBottom: 'thin',
            borderLeft: 'thin',
          });
        } else if (preset === 'double-bottom') {
          patchBorder(r, c, { borderTop: 'thin', borderBottom: 'double' });
        } else if (preset === 't-top') {
          patchBorder(r, c, { borderTop: 'thick' });
        } else if (preset === 't-right') {
          patchBorder(r, c, { borderRight: 'thick' });
        } else if (preset === 't-left') {
          patchBorder(r, c, { borderLeft: 'thick' });
        } else if (preset === 't-both') {
          patchBorder(r, c, { borderTop: 'thick', borderLeft: 'thick' });
        } else if (preset === 'outer') {
          patchBorder(r, c, {
            borderTop: r === norm.startRow ? 'thick' : undefined,
            borderBottom: r === norm.endRow ? 'thick' : undefined,
            borderRight: c === norm.startCol ? 'thick' : undefined,
            borderLeft: c === norm.endCol ? 'thick' : undefined,
          });
        }
      };

      for (let r = norm.startRow; r <= norm.endRow; r += 1) {
        for (let c = norm.startCol; c <= norm.endCol; c += 1) {
          applyPresetToCell(r, c, action.preset);
        }
      }

      return {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          cells: nextCells,
        })),
        lastSavedAt: new Date().toISOString(),
      };
    }

    case 'TOGGLE_MERGE_SELECTION': {
      const norm = normalizeRange(state.selection);
      if (norm.startRow === norm.endRow && norm.startCol === norm.endCol) {
        const existingIdx = activeSheet.merges.findIndex(
          (m) => m.startRow === norm.startRow && m.startCol === norm.startCol
        );
        if (existingIdx === -1) return state;
        return {
          ...state,
          past: pushUndoSnapshot(state),
          future: [],
          sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
            ...s,
            merges: s.merges.filter((_, i) => i !== existingIdx),
          })),
          lastSavedAt: new Date().toISOString(),
        };
      }

      const exactIdx = activeSheet.merges.findIndex(
        (m) =>
          m.startRow === norm.startRow &&
          m.endRow === norm.endRow &&
          m.startCol === norm.startCol &&
          m.endCol === norm.endCol
      );

      let nextMerges = activeSheet.merges.filter(
        (m) =>
          m.endRow < norm.startRow ||
          m.startRow > norm.endRow ||
          m.endCol < norm.startCol ||
          m.startCol > norm.endCol
      );

      if (exactIdx === -1) {
        nextMerges = [...nextMerges, norm];
      }

      const originKey = cellKey(norm.startRow, norm.startCol);
      const nextCells = { ...activeSheet.cells };
      if (exactIdx === -1 && nextCells[originKey]) {
        nextCells[originKey] = {
          ...nextCells[originKey],
          style: {
            ...(nextCells[originKey].style || {}),
            align: 'center',
          },
        };
      }

      return {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          merges: nextMerges,
          cells: nextCells,
        })),
        lastSavedAt: new Date().toISOString(),
      };
    }

    case 'CLEAR_SELECTION_CONTENTS': {
      const norm = normalizeRange(state.selection);
      const nextCells = { ...activeSheet.cells };
      for (let r = norm.startRow; r <= norm.endRow; r += 1) {
        for (let c = norm.startCol; c <= norm.endCol; c += 1) {
          const k = cellKey(r, c);
          if (!nextCells[k]) continue;
          if (nextCells[k].style) {
            nextCells[k] = { ...nextCells[k], raw: '' };
          } else {
            delete nextCells[k];
          }
        }
      }
      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          cells: nextCells,
        })),
        editingCell: null,
        editDraft: '',
        auditResult: null,
        lastSavedAt: new Date().toISOString(),
      };
      return applyAutoSyncIfEnabled(nextState);
    }

    case 'FILL_DOWN_OR_RIGHT': {
      const src = normalizeRange(state.selection);
      const dst = normalizeRange(action.targetRange);
      const nextCells = { ...activeSheet.cells };

      const srcHeight = src.endRow - src.startRow + 1;
      const srcWidth = src.endCol - src.startCol + 1;

      for (let r = dst.startRow; r <= dst.endRow; r += 1) {
        for (let c = dst.startCol; c <= dst.endCol; c += 1) {
          if (
            r >= src.startRow &&
            r <= src.endRow &&
            c >= src.startCol &&
            c <= src.endCol
          ) {
            continue;
          }
          const srcR = src.startRow + ((r - src.startRow) % srcHeight);
          const srcC = src.startCol + ((c - src.startCol) % srcWidth);
          const srcData = activeSheet.cells[cellKey(srcR, srcC)];
          if (!srcData) continue;

          const rowDiff = r - srcR;
          const colDiff = c - srcC;
          nextCells[cellKey(r, c)] = {
            raw: shiftFormulaRowOrCol(srcData.raw, rowDiff, colDiff),
            style: srcData.style ? { ...srcData.style } : undefined,
          };
        }
      }

      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          cells: nextCells,
        })),
        selection: action.targetRange,
        lastSavedAt: new Date().toISOString(),
      };
      return applyAutoSyncIfEnabled(nextState);
    }

    case 'SET_COL_WIDTH':
      return {
        ...state,
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          colWidths: { ...s.colWidths, [action.col]: action.width },
        })),
      };

    case 'INSERT_ROW_BELOW_ACTIVE': {
      const insertAt = Math.max(2, state.activeCell.row + 1);
      const shiftedCells: Record<string, CellData> = {};
      for (const [k, cell] of Object.entries(activeSheet.cells)) {
        const addr = parseCellKey(k);
        if (!addr) continue;
        if (addr.row >= insertAt) {
          shiftedCells[cellKey(addr.row + 1, addr.col)] = cell;
        } else {
          shiftedCells[k] = cell;
        }
      }
      const shiftedMerges = activeSheet.merges.map((m) => {
        if (m.startRow >= insertAt) {
          return { ...m, startRow: m.startRow + 1, endRow: m.endRow + 1 };
        }
        if (m.endRow >= insertAt) {
          return { ...m, endRow: m.endRow + 1 };
        }
        return m;
      });
      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          rowCount: s.rowCount + 1,
          cells: shiftedCells,
          merges: shiftedMerges,
        })),
        lastSavedAt: new Date().toISOString(),
      };
      return applyAutoSyncIfEnabled(nextState);
    }

    case 'INSERT_COL_AFTER_ACTIVE': {
      const insertAt =
        activeSheet.kind === 'journal' && state.activeCell.col <= 5
          ? 6
          : state.activeCell.col + 1;

      const shiftedCells: Record<string, CellData> = {};
      for (const [k, cell] of Object.entries(activeSheet.cells)) {
        const addr = parseCellKey(k);
        if (!addr) continue;
        if (addr.col >= insertAt) {
          shiftedCells[cellKey(addr.row, addr.col + 1)] = cell;
        } else {
          shiftedCells[k] = cell;
        }
      }

      const shiftedColWidths: Record<number, number> = {};
      for (const [colStr, w] of Object.entries(activeSheet.colWidths)) {
        const colNum = Number(colStr);
        shiftedColWidths[colNum >= insertAt ? colNum + 1 : colNum] = w;
      }

      const shiftedMerges = activeSheet.merges.map((m) => {
        if (m.startCol >= insertAt) {
          return { ...m, startCol: m.startCol + 1, endCol: m.endCol + 1 };
        }
        if (m.endCol >= insertAt) {
          return { ...m, endCol: m.endCol + 1 };
        }
        return m;
      });

      return {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          colCount: s.colCount + 1,
          colWidths: shiftedColWidths,
          cells: shiftedCells,
          merges: shiftedMerges,
        })),
        lastSavedAt: new Date().toISOString(),
      };
    }

    case 'INSERT_TEMPLATE_ROWS': {
      const nextCells = { ...activeSheet.cells };
      action.rows.forEach((rowObj, offset) => {
        const targetRow = action.startRow + offset;
        for (const [colStr, data] of Object.entries(rowObj)) {
          nextCells[cellKey(targetRow, Number(colStr))] = data;
        }
      });
      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          cells: nextCells,
        })),
        changeLog: appendChangeLog(
          state.changeLog,
          'إدراج هيكل قيد',
          `تمت إضافة أسطر قيد في الصف ${action.startRow + 1}`
        ),
        lastSavedAt: new Date().toISOString(),
      };
      return applyAutoSyncIfEnabled(nextState);
    }

    case 'UPSERT_STRUCTURED_ENTRY': {
      const journalSheet =
        state.sheets.find((s) => s.kind === 'journal') || state.sheets[0];
      const journalEv = evaluateSheet(journalSheet.id, state.sheets);
      const existing = extractStructuredJournalEntries(journalSheet, journalEv);

      const nextEntries = action.previousEntryRef
        ? existing.map((e) =>
            e.entryRef === action.previousEntryRef ? action.entry : e
          )
        : [...existing, action.entry];

      const updatedJournal = writeStructuredEntriesToJournalSheet(
        journalSheet,
        nextEntries
      );

      const nextUsage = { ...state.accountUsageCounts };
      for (const ln of action.entry.lines) {
        const name = ln.accountName.trim();
        if (name) {
          nextUsage[name] = (nextUsage[name] || 0) + 1;
        }
      }

      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: state.sheets.map((s) =>
          s.id === journalSheet.id ? updatedJournal : s
        ),
        accountUsageCounts: nextUsage,
        changeLog: appendChangeLog(
          state.changeLog,
          action.previousEntryRef ? 'تعديل بطاقة قيد' : 'إضافة قيد جديد',
          `قيد رقم (${action.entry.entryRef}): ${action.entry.description} — المدين ${action.entry.totalDebit} / الدائن ${action.entry.totalCredit}`
        ),
        lastSavedAt: new Date().toISOString(),
      };

      return applyAutoSyncIfEnabled(nextState);
    }

    case 'DELETE_STRUCTURED_ENTRY': {
      const journalSheet =
        state.sheets.find((s) => s.kind === 'journal') || state.sheets[0];
      const journalEv = evaluateSheet(journalSheet.id, state.sheets);
      const existing = extractStructuredJournalEntries(journalSheet, journalEv);
      const remaining = existing.filter((e) => e.entryRef !== action.entryRef);
      const updatedJournal = writeStructuredEntriesToJournalSheet(
        journalSheet,
        remaining
      );

      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: state.sheets.map((s) =>
          s.id === journalSheet.id ? updatedJournal : s
        ),
        changeLog: appendChangeLog(
          state.changeLog,
          'حذف قيد يومية',
          `تم حذف القيد رقم (${action.entryRef})`
        ),
        lastSavedAt: new Date().toISOString(),
      };
      return applyAutoSyncIfEnabled(nextState);
    }

    case 'AUTO_FIX_UNBALANCED_ENTRY': {
      const journalSheet =
        state.sheets.find((s) => s.kind === 'journal') || state.sheets[0];
      const journalEv = evaluateSheet(journalSheet.id, state.sheets);
      const existing = extractStructuredJournalEntries(journalSheet, journalEv);
      const updatedEntries = existing.map((e) =>
        e.entryRef === action.entryRef ? autoBalanceStructuredEntry(e) : e
      );
      const updatedJournal = writeStructuredEntriesToJournalSheet(
        journalSheet,
        updatedEntries
      );

      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: state.sheets.map((s) =>
          s.id === journalSheet.id ? updatedJournal : s
        ),
        changeLog: appendChangeLog(
          state.changeLog,
          'إصلاح توازن تلقائي',
          `تمت موازنة القيد رقم (${action.entryRef}) تلقائياً`
        ),
        lastSavedAt: new Date().toISOString(),
      };
      return applyAutoSyncIfEnabled(nextState);
    }

    case 'SYNC_INTEGRATED_STATEMENTS':
      return {
        ...state,
        past: action.pushHistory ? pushUndoSnapshot(state) : state.past,
        future: action.pushHistory ? [] : state.future,
        sheets: applyIntegratedSheetsUpdate(state.sheets, action),
        auditResult:
          action.audit !== undefined ? action.audit : state.auditResult,
        lastSavedAt: new Date().toISOString(),
      };

    case 'SET_AUTO_SYNC': {
      const nextState: WorkbookState = {
        ...state,
        autoSyncEnabled: action.enabled,
      };
      return action.enabled ? applyAutoSyncIfEnabled(nextState) : nextState;
    }

    case 'SET_INCOME_STANDARD': {
      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        incomeStatementStandard: action.standard,
        changeLog: appendChangeLog(
          state.changeLog,
          'تبديل قالب قائمة الدخل',
          action.standard === 'IFRS18'
            ? 'تحويل قائمة الدخل إلى هيكل IFRS 18 الجديد (2027)'
            : 'تحويل قائمة الدخل إلى هيكل IAS 1 الحالي'
        ),
        lastSavedAt: new Date().toISOString(),
      };
      return applyAutoSyncIfEnabled({ ...nextState, autoSyncEnabled: true });
    }

    case 'SET_AUDIT_RESULT':
      return { ...state, auditResult: action.audit };

    case 'LOAD_SHEETS_PRESET': {
      const loadedState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: action.sheets,
        activeSheetId: action.activeSheetId,
        activeCell: { row: 2, col: 1 },
        selection: { start: { row: 2, col: 1 }, end: { row: 2, col: 1 } },
        editingCell: null,
        editDraft: '',
        auditResult: null,
        changeLog: appendChangeLog(
          state.changeLog,
          'تحميل قالب جاهز',
          action.noteAr || 'تم تحميل قالب تمرين جديد في المختبر'
        ),
        lastSavedAt: new Date().toISOString(),
      };
      return applyAutoSyncIfEnabled(loadedState);
    }

    case 'SET_ZOOM':
      return { ...state, zoom: action.zoom };

    case 'COPY_SELECTION': {
      const norm = normalizeRange(state.selection);
      const rows: CellData[][] = [];
      for (let r = norm.startRow; r <= norm.endRow; r += 1) {
        const rowArr: CellData[] = [];
        for (let c = norm.startCol; c <= norm.endCol; c += 1) {
          rowArr.push(activeSheet.cells[cellKey(r, c)] || { raw: '' });
        }
        rows.push(rowArr);
      }
      return { ...state, clipboard: { rows } };
    }

    case 'PASTE_CLIPBOARD': {
      if (!state.clipboard) return state;
      const nextCells = { ...activeSheet.cells };
      state.clipboard.rows.forEach((rowArr, dr) => {
        rowArr.forEach((cell, dc) => {
          const r = state.activeCell.row + dr;
          const c = state.activeCell.col + dc;
          if (r < activeSheet.rowCount && c < activeSheet.colCount) {
            nextCells[cellKey(r, c)] = { ...cell };
          }
        });
      });
      const nextState: WorkbookState = {
        ...state,
        past: pushUndoSnapshot(state),
        future: [],
        sheets: mutateActiveSheet(state.sheets, activeSheet.id, (s) => ({
          ...s,
          cells: nextCells,
        })),
        lastSavedAt: new Date().toISOString(),
      };
      return applyAutoSyncIfEnabled(nextState);
    }

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const nextPast = state.past.slice(0, -1);
      return {
        ...state,
        ...previous,
        past: nextPast,
        future: [createSnapshotFromState(state), ...state.future],
        editingCell: null,
        editDraft: '',
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      const nextFuture = state.future.slice(1);
      return {
        ...state,
        ...next,
        past: [...state.past, createSnapshotFromState(state)],
        future: nextFuture,
        editingCell: null,
        editDraft: '',
      };
    }
  }
}

export function ExcelAccountingLab() {
  const [state, dispatch] = useReducer(
    workbookReducer,
    undefined,
    getInitialWorkbookState
  );

  // الجوال أولاً (360px+): يبدأ بالوضع المبسط على الجوال، ويتبدل بسلاسة حسب عرض الشاشة بعد التركيب
  const [viewMode, setViewMode] = useState<LabViewMode>('simplified');
  const [mobileTab, setMobileTab] = useState<MobilePrimaryTab>('journal');

  const [entrySheetOpen, setEntrySheetOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<StructuredJournalEntry | null>(
    null
  );

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [knowledgeHubOpen, setKnowledgeHubOpen] = useState(false);
  const [modulesOpen, setModulesOpen] = useState(false);
  const [standardsDrawerState, setStandardsDrawerState] = useState<{
    open: boolean;
    section: 'standards' | 'coa' | 'changelog' | 'tests';
  }>({ open: false, section: 'standards' });
  const [walkthroughOpen, setWalkthroughOpen] = useState(false);
  const [walkthroughStep, setWalkthroughStep] = useState(0);
  const [conceptsOpen, setConceptsOpen] = useState(false);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const { user, currentStudent, awardLabXp } = useAppStore();

  // تحميل المصنف من IndexedDB أو LocalStorage أو الرابط المشترك
  useEffect(() => {
    let active = true;
    const frame = requestAnimationFrame(async () => {
      if (!active) return;

      const params = new URLSearchParams(window.location.search);
      const sharedB64 = params.get('report');
      if (sharedB64) {
        try {
          const jsonStr = decodeURIComponent(escape(atob(sharedB64)));
          const parsedShared = JSON.parse(jsonStr) as {
            entries?: StructuredJournalEntry[];
            std?: IncomeStatementStandard;
          };
          if (Array.isArray(parsedShared.entries)) {
            const freshSheets = createDefaultWorkbookSheets(
              'blank',
              parsedShared.std || 'IAS1'
            );
            const updatedJournal = writeStructuredEntriesToJournalSheet(
              freshSheets[0],
              parsedShared.entries
            );
            freshSheets[0] = updatedJournal;
            dispatch({
              type: 'HYDRATE_WORKBOOK',
              payload: {
                sheets: freshSheets,
                activeSheetId: freshSheets[0].id,
                incomeStatementStandard: parsedShared.std || 'IAS1',
              },
            });
            toast.success('تم فتح التقرير المحاسبي المشارك بنجاح.');
            return;
          }
        } catch {
          // تجاهل رابط مشاركة غير صالح
        }
      }

      const saved = await loadWorkbookFromIdb<Partial<WorkbookSnapshot>>(
        STORAGE_KEY
      );
      if (!active) return;
      if (saved && saved.version === WORKBOOK_VERSION) {
        dispatch({ type: 'HYDRATE_WORKBOOK', payload: saved });
      } else {
        dispatch({ type: 'HYDRATE_WORKBOOK', payload: {} });
      }
    });

    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, []);

  // حفظ تلقائي في IndexedDB دون إنترنت
  useEffect(() => {
    if (!state.hydrated) return;
    const snapshot = createSnapshotFromState(state);
    void saveWorkbookToIdb(STORAGE_KEY, snapshot);
  }, [
    state.hydrated,
    state.version,
    state.sheets,
    state.activeSheetId,
    state.activeCell,
    state.selection,
    state.zoom,
    state.autoSyncEnabled,
    state.incomeStatementStandard,
    state.accountUsageCounts,
    state.changeLog,
    state.lastSavedAt,
    state,
  ]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen((prev) => (prev ? false : prev));
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const activeSheet = useMemo(
    () => state.sheets.find((s) => s.id === state.activeSheetId) || state.sheets[0],
    [state.sheets, state.activeSheetId]
  );

  const evaluatedBySheetId = useMemo(() => {
    const map = new Map<string, Map<string, EvaluatedCell>>();
    for (const sheet of state.sheets) {
      map.set(sheet.id, evaluateSheet(sheet.id, state.sheets));
    }
    return map;
  }, [state.sheets]);

  const activeEvaluated = useMemo(
    () =>
      evaluatedBySheetId.get(activeSheet.id) ?? new Map<string, EvaluatedCell>(),
    [evaluatedBySheetId, activeSheet.id]
  );

  const selectionStats = useMemo(
    () => computeSelectionStats(state.selection, activeEvaluated),
    [state.selection, activeEvaluated]
  );

  const activeCellKey = cellKey(state.activeCell.row, state.activeCell.col);
  const activeCellData = activeSheet.cells[activeCellKey];
  const activeStyle = activeCellData?.style ?? {};

  const formulaBarValue = state.editingCell
    ? state.editDraft
    : activeCellData?.raw ?? '';

  const isMergedSelection = useMemo(() => {
    const norm = normalizeRange(state.selection);
    return activeSheet.merges.some(
      (m) =>
        m.startRow === norm.startRow &&
        m.endRow === norm.endRow &&
        m.startCol === norm.startCol &&
        m.endCol === norm.endCol
    );
  }, [activeSheet.merges, state.selection]);

  const journalSheet = useMemo(
    () => state.sheets.find((s) => s.kind === 'journal') || state.sheets[0],
    [state.sheets]
  );

  const structuredEntries = useMemo(() => {
    const journalEv =
      evaluatedBySheetId.get(journalSheet.id) ??
      new Map<string, EvaluatedCell>();
    return extractStructuredJournalEntries(journalSheet, journalEv);
  }, [journalSheet, evaluatedBySheetId]);

  const integratedSummary = useMemo(() => {
    const journalEv =
      evaluatedBySheetId.get(journalSheet.id) ??
      new Map<string, EvaluatedCell>();
    return buildIntegratedStatements(
      journalSheet,
      journalEv,
      state.incomeStatementStandard
    ).summary;
  }, [journalSheet, evaluatedBySheetId, state.incomeStatementStandard]);

  const handleToggleFullscreen = () => {
    const nextFullscreen = !isFullscreen;
    setIsFullscreen(nextFullscreen);

    if (nextFullscreen) {
      if (
        containerRef.current &&
        typeof containerRef.current.requestFullscreen === 'function'
      ) {
        containerRef.current.requestFullscreen().catch(() => {});
      }
    } else if (
      typeof document !== 'undefined' &&
      document.fullscreenElement &&
      typeof document.exitFullscreen === 'function'
    ) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleRunBalanceAudit = () => {
    const journalEv =
      evaluatedBySheetId.get(journalSheet.id) ??
      new Map<string, EvaluatedCell>();
    const audit = auditJournalSheetBalance(journalSheet, journalEv);
    dispatch({ type: 'SET_AUDIT_RESULT', audit });

    if (activeSheet.id !== journalSheet.id) {
      dispatch({ type: 'SET_ACTIVE_SHEET', sheetId: journalSheet.id });
    }

    if (audit.isAllBalanced) {
      toast.success(audit.summaryAr);
    } else if (audit.entriesScanned === 0) {
      toast.info(audit.summaryAr);
    } else {
      toast.warning(audit.summaryAr);
    }
  };

  const handlePostToLedger = () => {
    const journalEv =
      evaluatedBySheetId.get(journalSheet.id) ??
      new Map<string, EvaluatedCell>();
    const integrated = buildIntegratedStatements(
      journalSheet,
      journalEv,
      state.incomeStatementStandard
    );
    const audit = auditJournalSheetBalance(journalSheet, journalEv);

    dispatch({
      type: 'SYNC_INTEGRATED_STATEMENTS',
      ledgerCells: integrated.ledgerCells,
      ledgerMerges: integrated.ledgerMerges,
      trialCells: integrated.trialCells,
      trialMerges: integrated.trialMerges,
      incomeCells: integrated.incomeCells,
      incomeMerges: integrated.incomeMerges,
      balanceCells: integrated.balanceCells,
      balanceMerges: integrated.balanceMerges,
      equityCells: integrated.equityCells,
      equityMerges: integrated.equityMerges,
      cashFlowCells: integrated.cashFlowCells,
      cashFlowMerges: integrated.cashFlowMerges,
      audit,
      pushHistory: true,
    });

    if (integrated.summary.postedEntriesCount === 0) {
      toast.warning(
        'لم يتم ترحيل أي قيد: تأكد من وجود قيود متزنة (المدين = الدائن).'
      );
      return;
    }

    toast.success(
      `تم الترحيل الفوري لـ ${integrated.summary.postedEntriesCount} قيود وتحديث الأستاذ والميزان والقوائم الأربع.`
    );
  };

  const handleInsertJournalTemplate = (kind: 'simple' | 'compound') => {
    if (viewMode === 'simplified') {
      setEditingEntry(null);
      setEntrySheetOpen(true);
      return;
    }

    if (activeSheet.id !== journalSheet.id) {
      dispatch({ type: 'SET_ACTIVE_SHEET', sheetId: journalSheet.id });
    }

    const startRow = Math.max(2, state.activeCell.row);
    const rowStyle = (col: number): CellStyle => ({
      align:
        col === 2 || col === 3
          ? 'left'
          : col === 0 || col === 5
          ? 'center'
          : 'right',
      numberFormat: col === 2 || col === 3 ? 'jod' : 'general',
      textColor: col === 2 ? '#047857' : col === 3 ? '#1e40af' : undefined,
      bold: col === 2 || col === 3,
      borderTop: 'thin',
      borderBottom: 'thin',
      borderRight: 'thin',
      borderLeft: 'thin',
    });

    const nextNum = String(structuredEntries.length + 1);
    const rows =
      kind === 'simple'
        ? [
            {
              0: { raw: '2026-11-27', style: rowStyle(0) },
              1: { raw: 'من حـ/ ', style: rowStyle(1) },
              2: { raw: '', style: rowStyle(2) },
              3: { raw: '', style: rowStyle(3) },
              4: { raw: 'قيد بسيط جديد', style: rowStyle(4) },
              5: { raw: nextNum, style: rowStyle(5) },
            },
            {
              0: { raw: '', style: rowStyle(0) },
              1: { raw: 'إلى حـ/ ', style: rowStyle(1) },
              2: { raw: '', style: rowStyle(2) },
              3: { raw: '', style: rowStyle(3) },
              4: { raw: 'تتمة القيد', style: rowStyle(4) },
              5: { raw: nextNum, style: rowStyle(5) },
            },
          ]
        : [
            {
              0: { raw: '2026-11-27', style: rowStyle(0) },
              1: {
                raw: 'من مذكورين / حـ/ ',
                style: { ...rowStyle(1), bold: true },
              },
              2: { raw: '', style: rowStyle(2) },
              3: { raw: '', style: rowStyle(3) },
              4: { raw: 'الطرف المدين الأول', style: rowStyle(4) },
              5: { raw: nextNum, style: rowStyle(5) },
            },
            {
              0: { raw: '', style: rowStyle(0) },
              1: {
                raw: 'من مذكورين / حـ/ ',
                style: { ...rowStyle(1), bold: true },
              },
              2: { raw: '', style: rowStyle(2) },
              3: { raw: '', style: rowStyle(3) },
              4: { raw: 'الطرف المدين الثاني', style: rowStyle(4) },
              5: { raw: nextNum, style: rowStyle(5) },
            },
            {
              0: { raw: '', style: rowStyle(0) },
              1: { raw: 'إلى حـ/ ', style: rowStyle(1) },
              2: { raw: '', style: rowStyle(2) },
              3: { raw: '', style: rowStyle(3) },
              4: { raw: 'الطرف الدائن المقابل', style: rowStyle(4) },
              5: { raw: nextNum, style: rowStyle(5) },
            },
          ];

    dispatch({ type: 'INSERT_TEMPLATE_ROWS', startRow, rows });
    toast.success('تم إدراج هيكل القيد في دفتر اليومية.');
  };

  const handleLoadPreset = (preset: TemplatePresetId) => {
    const sheets = createDefaultWorkbookSheets(
      preset,
      state.incomeStatementStandard
    );
    dispatch({
      type: 'LOAD_SHEETS_PRESET',
      sheets,
      activeSheetId: sheets[0].id,
      noteAr: `تم تحميل قالب «${preset}» وتحديث القوائم`,
    });
    toast.success('تم تحميل القالب المحاسبي ومزامنة جميع القوائم فوراً.');
  };

  const handleAddNewSheet = () => {
    const nextIdx = state.sheets.length + 1;
    const newSheet = createBlankSheet(nextIdx);
    dispatch({ type: 'ADD_SHEET', sheet: newSheet });
    toast.success(`تمت إضافة «${newSheet.name}».`);
  };

  const handleExportPdf = () => {
    const studentName =
      user?.name || currentStudent.fullName || 'طالب منصة SEFT Lab';
    const studentOrg =
      user?.organizationOrUniversity ||
      currentStudent.university ||
      'جامعة الزرقاء';

    const ok = exportWorkbookToOfficialPdf({
      studentName,
      studentOrg,
      sheets: state.sheets,
      evaluatedBySheetId,
      audit: state.auditResult,
      summary: integratedSummary,
    });
    if (ok) {
      toast.success('جاري تجهيز التقرير الرسمي للطباعة أو الحفظ بصيغة PDF.');
    } else {
      toast.error('تعذر فتح نافذة الطباعة في المتصفح.');
    }
  };

  const handleShareReportLink = async () => {
    try {
      const payload = {
        std: state.incomeStatementStandard,
        entries: structuredEntries,
      };
      const encoded = btoa(
        unescape(encodeURIComponent(JSON.stringify(payload)))
      );
      const url = `${window.location.origin}/lab/accounting?report=${encoded}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        toast.success('تم نسخ رابط مشاركة التقرير المحاسبي إلى الحافظة.');
      } else {
        toast.info('الرابط جاهز في شريط العنوان للمشاركة.');
      }
    } catch {
      toast.error('تعذر إنشاء رابط المشاركة لهذا التقرير.');
    }
  };

  const handleSubmitReport = async () => {
    if (isSubmittingReport) return;
    setIsSubmittingReport(true);

    const studentName =
      user?.name || currentStudent.fullName || 'طالب منصة SEFT Lab';
    const studentOrg =
      user?.organizationOrUniversity ||
      currentStudent.university ||
      'جامعة الزرقاء';

    const journalEv =
      evaluatedBySheetId.get(journalSheet.id) ??
      new Map<string, EvaluatedCell>();
    const audit = auditJournalSheetBalance(journalSheet, journalEv);

    const payload = {
      studentId: user?.id || currentStudent.id || 'anonymous-student',
      studentName,
      studentEmail: user?.email || '',
      organization: studentOrg,
      labVersion: 'smart-accounting-lab-v3',
      incomeStatementStandard: state.incomeStatementStandard,
      isAllBalanced: audit.isAllBalanced,
      postedEntriesCount: integratedSummary.postedEntriesCount,
      netIncome: integratedSummary.netIncome,
      totalAssets: integratedSummary.totalAssets,
      totalLiabilities: integratedSummary.totalLiabilities,
      totalEquity: integratedSummary.totalEquity,
      isBalanceSheetBalanced: integratedSummary.isBalanceSheetBalanced,
    };

    try {
      await addDoc(collection(db, 'accounting_lab_submissions'), {
        ...payload,
        submittedAt: serverTimestamp(),
      });
      awardLabXp('accounting', 35, 'تسليم تقرير مختبر المحاسبة الذكي');
      toast.success('تم تسليم التقرير المحاسبي بنجاح +35 XP.');
    } catch {
      try {
        window.localStorage.setItem(
          'seftlab_accounting_submissions_local',
          JSON.stringify({
            ...payload,
            submittedAtIso: new Date().toISOString(),
          })
        );
      } catch {
        // ignore storage error
      }
      awardLabXp('accounting', 35, 'حفظ إيصال تسليم مختبر المحاسبة الذكي');
      toast.success('تم حفظ إيصال التقرير الرسمي محلياً في جهازك (+35 XP).');
    } finally {
      setIsSubmittingReport(false);
    }
  };

  const handleDeleteEntry = (entryRef: string) => {
    dispatch({ type: 'DELETE_STRUCTURED_ENTRY', entryRef });
    toast.success(`تم حذف القيد رقم (${entryRef})`, {
      action: {
        label: 'تراجع',
        onClick: () => dispatch({ type: 'UNDO' }),
      },
    });
  };

  const warningCells =
    activeSheet.id === journalSheet.id
      ? state.auditResult?.warningCells ?? {}
      : {};

  const activeTourTarget = walkthroughOpen
    ? WALKTHROUGH_STEPS[walkthroughStep]?.targetTourAttr ?? null
    : null;

  return (
    <div
      ref={containerRef}
      className={cn(
        'flex w-full max-w-full flex-col overflow-hidden border border-[#cbd5e1] bg-[#f8fafc] shadow-lg dark:border-[#1e325c] dark:bg-[#070D1F]',
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'rounded-[16px]'
      )}
    >
      {/* الهيدر العلوي وشريط الأدوات */}
      <ExcelRibbon
        viewMode={viewMode}
        incomeStandard={state.incomeStatementStandard}
        ribbonTab={state.ribbonTab}
        activeStyle={activeStyle}
        canUndo={state.past.length > 0}
        canRedo={state.future.length > 0}
        isFullscreen={isFullscreen}
        isMergedSelection={isMergedSelection}
        autoSyncEnabled={state.autoSyncEnabled}
        lastSavedAt={state.lastSavedAt}
        unbalancedCount={state.auditResult?.unbalancedEntries.length ?? 0}
        isSubmittingReport={isSubmittingReport}
        activeTourTarget={activeTourTarget}
        onChangeViewMode={setViewMode}
        onChangeIncomeStandard={(standard) =>
          dispatch({ type: 'SET_INCOME_STANDARD', standard })
        }
        onSelectTab={(tab) => dispatch({ type: 'SET_RIBBON_TAB', tab })}
        onUndo={() => dispatch({ type: 'UNDO' })}
        onRedo={() => dispatch({ type: 'REDO' })}
        onToggleFullscreen={handleToggleFullscreen}
        onToggleAutoSync={() => {
          const next = !state.autoSyncEnabled;
          dispatch({ type: 'SET_AUTO_SYNC', enabled: next });
          toast.info(
            next
              ? 'تم تفعيل الترحيل اللحظي التلقائي.'
              : 'تم إيقاف الترحيل التلقائي (يعمل يدوياً).'
          );
        }}
        onApplyStyle={(stylePatch) =>
          dispatch({ type: 'APPLY_STYLE_TO_SELECTION', stylePatch })
        }
        onApplySmartStylePreset={(preset, scope) =>
          dispatch({ type: 'APPLY_SMART_STYLE_PRESET', preset, scope })
        }
        onApplyBorder={(preset: CellBorderPreset) =>
          dispatch({ type: 'APPLY_BORDER_PRESET', preset })
        }
        onToggleMerge={() => dispatch({ type: 'TOGGLE_MERGE_SELECTION' })}
        onPostToLedger={handlePostToLedger}
        onRunBalanceAudit={handleRunBalanceAudit}
        onClearAuditHighlights={() =>
          dispatch({ type: 'SET_AUDIT_RESULT', audit: null })
        }
        onExportXlsx={() => {
          exportWorkbookToXlsx(state.sheets, evaluatedBySheetId);
          toast.success('تم تصدير المصنف الكامل بصيغة Excel (.xlsx).');
        }}
        onExportPdf={handleExportPdf}
        onExportCsv={() => {
          exportSheetToCsv(activeSheet, activeEvaluated);
          toast.success(`تم تصدير ورقة «${activeSheet.name}» بصيغة CSV.`);
        }}
        onShareReportLink={() => {
          void handleShareReportLink();
        }}
        onSubmitReport={() => {
          void handleSubmitReport();
        }}
        onInsertRow={() => dispatch({ type: 'INSERT_ROW_BELOW_ACTIVE' })}
        onInsertCol={() => dispatch({ type: 'INSERT_COL_AFTER_ACTIVE' })}
        onInsertJournalTemplate={handleInsertJournalTemplate}
        onAddNewSheet={handleAddNewSheet}
        onInsertFormulaSnippet={(formula) => {
          dispatch({
            type: 'UPDATE_CELLS',
            updates: {
              [activeCellKey]: {
                ...(activeCellData || {}),
                raw: formula,
              },
            },
          });
        }}
        onInsertAccountText={(text) => {
          dispatch({
            type: 'UPDATE_CELLS',
            updates: {
              [activeCellKey]: {
                ...(activeCellData || {}),
                raw: text,
              },
            },
          });
        }}
        onLoadPreset={handleLoadPreset}
        onOpenKnowledgeHub={() => setKnowledgeHubOpen(true)}
        onOpenModules={() => setModulesOpen(true)}
        onOpenStandards={(section) =>
          setStandardsDrawerState({ open: true, section })
        }
        onStartWalkthrough={() => {
          setWalkthroughStep(0);
          setWalkthroughOpen(true);
        }}
        onOpenBeginnerConcepts={() => setConceptsOpen(true)}
      />

      {/* عرض الوضع المبسط (الجوال أولاً والبطاقات الذكية بدون معادلات) */}
      {viewMode === 'simplified' ? (
        <div className="p-3 sm:p-4">
          {/* شريط تنقل علوي في الشاشات المتوسطة والكبيرة عند اختيار الوضع المبسط */}
          <div className="mb-3 hidden grid-cols-5 gap-1.5 rounded-[14px] border border-[#cbd5e1] bg-white p-1.5 lg:grid dark:border-[#1e325c] dark:bg-[#0A1630]">
            {(
              [
                { id: 'journal', label: 'بطاقات اليومية' },
                { id: 'ledger', label: 'دفتر الأستاذ T' },
                { id: 'trial-balance', label: 'ميزان المراجعة' },
                { id: 'statements', label: 'القوائم الأربع' },
                { id: 'more', label: 'المزيد والوحدات' },
              ] as Array<{ id: MobilePrimaryTab; label: string }>
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setMobileTab(t.id)}
                className={cn(
                  'min-h-[44px] rounded-[10px] text-xs font-bold transition-colors',
                  mobileTab === t.id
                    ? 'bg-[#1e40af] text-white'
                    : 'text-[#334155] hover:bg-[#eff6ff] dark:text-[#cbd5e1]'
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {mobileTab === 'journal' && (
            <MobileJournalCards
              entries={structuredEntries}
              audit={state.auditResult}
              canUndo={state.past.length > 0}
              onOpenNewEntry={() => {
                setEditingEntry(null);
                setEntrySheetOpen(true);
              }}
              onEditEntry={(entry) => {
                setEditingEntry(entry);
                setEntrySheetOpen(true);
              }}
              onDeleteEntry={handleDeleteEntry}
              onAutoFixEntry={(entryRef) => {
                dispatch({ type: 'AUTO_FIX_UNBALANCED_ENTRY', entryRef });
                toast.success(`تمت موازنة القيد رقم (${entryRef}) تلقائياً.`);
              }}
              onUndo={() => dispatch({ type: 'UNDO' })}
            />
          )}

          {(mobileTab === 'ledger' ||
            mobileTab === 'trial-balance' ||
            mobileTab === 'statements') && (
            <ResponsiveStatementsView
              section={mobileTab}
              summary={integratedSummary}
              incomeStandard={state.incomeStatementStandard}
              onChangeIncomeStandard={(standard) =>
                dispatch({ type: 'SET_INCOME_STANDARD', standard })
              }
            />
          )}

          {mobileTab === 'more' && (
            <MobileMoreHub
              viewMode={viewMode}
              incomeStandard={state.incomeStatementStandard}
              isSubmittingReport={isSubmittingReport}
              onChangeViewMode={setViewMode}
              onChangeIncomeStandard={(standard) =>
                dispatch({ type: 'SET_INCOME_STANDARD', standard })
              }
              onOpenModules={() => setModulesOpen(true)}
              onOpenStandards={(section) =>
                setStandardsDrawerState({ open: true, section })
              }
              onOpenKnowledgeHub={() => setKnowledgeHubOpen(true)}
              onStartWalkthrough={() => {
                setWalkthroughStep(0);
                setWalkthroughOpen(true);
              }}
              onOpenConcepts={() => setConceptsOpen(true)}
              onExportXlsx={() => {
                exportWorkbookToXlsx(state.sheets, evaluatedBySheetId);
                toast.success('تم تصدير المصنف بصيغة XLSX.');
              }}
              onExportPdf={handleExportPdf}
              onExportCsv={() => {
                exportSheetToCsv(activeSheet, activeEvaluated);
                toast.success('تم تصدير CSV.');
              }}
              onShareReportLink={() => {
                void handleShareReportLink();
              }}
              onSubmitReport={() => {
                void handleSubmitReport();
              }}
            />
          )}
        </div>
      ) : (
        /* الوضع المتقدم: جدول Excel الكامل مع شريط الصيغة وتبويبات الأوراق */
        <>
          <FormulaBar
            activeCell={state.activeCell}
            selection={state.selection}
            value={formulaBarValue}
            isEditing={Boolean(state.editingCell)}
            onJumpToCell={(addr) =>
              dispatch({
                type: 'SET_SELECTION',
                activeCell: addr,
                selection: { start: addr, end: addr },
              })
            }
            onStartFormulaBarEdit={() =>
              dispatch({ type: 'START_EDITING', cell: state.activeCell })
            }
            onChangeFormulaInput={(value) => {
              if (!state.editingCell) {
                dispatch({
                  type: 'START_EDITING',
                  cell: state.activeCell,
                  initialValue: value,
                });
              } else {
                dispatch({ type: 'SET_EDIT_DRAFT', value });
              }
            }}
            onCommitFormulaInput={() =>
              dispatch({ type: 'COMMIT_EDIT', moveDirection: 'down' })
            }
            onCancelFormulaInput={() => dispatch({ type: 'CANCEL_EDIT' })}
            onInsertFxSnippet={(formula) => {
              dispatch({
                type: 'UPDATE_CELLS',
                updates: {
                  [activeCellKey]: {
                    ...(activeCellData || {}),
                    raw: formula,
                  },
                },
              });
            }}
          />

          <SpreadsheetGrid
            sheet={activeSheet}
            evaluated={activeEvaluated}
            activeCell={state.activeCell}
            selection={state.selection}
            editingCell={state.editingCell}
            editDraft={state.editDraft}
            zoom={state.zoom}
            isFullscreen={isFullscreen}
            tourHighlighted={activeTourTarget === 'journal-input'}
            warningCells={warningCells}
            onSelect={(activeCell, selection) =>
              dispatch({ type: 'SET_SELECTION', activeCell, selection })
            }
            onStartEdit={(cell, initialValue) =>
              dispatch({ type: 'START_EDITING', cell, initialValue })
            }
            onChangeDraft={(value) =>
              dispatch({ type: 'SET_EDIT_DRAFT', value })
            }
            onCommitEdit={(moveDirection) =>
              dispatch({ type: 'COMMIT_EDIT', moveDirection })
            }
            onCancelEdit={() => dispatch({ type: 'CANCEL_EDIT' })}
            onClearSelection={() =>
              dispatch({ type: 'CLEAR_SELECTION_CONTENTS' })
            }
            onFillToRange={(targetRange) =>
              dispatch({ type: 'FILL_DOWN_OR_RIGHT', targetRange })
            }
            onResizeColumn={(col, width) =>
              dispatch({ type: 'SET_COL_WIDTH', col, width })
            }
            onCopy={() => dispatch({ type: 'COPY_SELECTION' })}
            onPaste={() => dispatch({ type: 'PASTE_CLIPBOARD' })}
            onUndo={() => dispatch({ type: 'UNDO' })}
            onRedo={() => dispatch({ type: 'REDO' })}
            onToggleStyleShortcut={(patch) =>
              dispatch({ type: 'APPLY_STYLE_TO_SELECTION', stylePatch: patch })
            }
          />

          <WorksheetTabsBar
            sheets={state.sheets}
            activeSheetId={activeSheet.id}
            isEditing={Boolean(state.editingCell)}
            stats={selectionStats}
            zoom={state.zoom}
            unbalancedCount={state.auditResult?.unbalancedEntries.length ?? 0}
            lastAuditSummary={state.auditResult?.summaryAr ?? null}
            summary={integratedSummary}
            onSelectSheet={(sheetId) =>
              dispatch({ type: 'SET_ACTIVE_SHEET', sheetId })
            }
            onAddSheet={handleAddNewSheet}
            onRenameSheet={(sheetId, name) =>
              dispatch({ type: 'RENAME_SHEET', sheetId, name })
            }
            onDeleteSheet={(sheetId) =>
              dispatch({ type: 'DELETE_SHEET', sheetId })
            }
            onZoomChange={(zoom) => dispatch({ type: 'SET_ZOOM', zoom })}
          />
        </>
      )}

      {/* شريط التنقل السفلي الثابت على الجوال بخمس أيقونات */}
      <MobileBottomNav5
        activeTab={mobileTab}
        onSelectTab={(tab) => {
          setMobileTab(tab);
          if (viewMode === 'advanced') {
            setViewMode('simplified');
          }
        }}
      />

      {/* الورقة السفلية لإضافة/تعديل قيد بسهولة على الجوال والحاسوب */}
      <NewEntryBottomSheet
        open={entrySheetOpen}
        initialEntry={editingEntry}
        accountUsageCounts={state.accountUsageCounts}
        nextEntryRef={String(structuredEntries.length + 1)}
        onClose={() => {
          setEntrySheetOpen(false);
          setEditingEntry(null);
        }}
        onSaveEntry={(entry, previousEntryRef) => {
          dispatch({
            type: 'UPSERT_STRUCTURED_ENTRY',
            entry,
            previousEntryRef,
          });
          toast.success(
            previousEntryRef
              ? `تم تحديث القيد رقم (${entry.entryRef}) وترحيله لحظياً.`
              : `تمت إضافة القيد رقم (${entry.entryRef}) وترحيله إلى الأستاذ والميزان والقوائم.`
          );
        }}
      />

      {/* نظام الوحدات التدريجي (1 إلى 16) */}
      <ModulesCurriculumDrawer
        open={modulesOpen}
        onClose={() => setModulesOpen(false)}
        onLoadTemplate={handleLoadPreset}
      />

      {/* مركز المعايير 2026/2027 ودليل الحسابات وسجل التغييرات والاختبارات */}
      <StandardsUpdatesDrawer
        open={standardsDrawerState.open}
        initialSection={standardsDrawerState.section}
        incomeStandard={state.incomeStatementStandard}
        changeLog={state.changeLog}
        onClose={() =>
          setStandardsDrawerState((prev) => ({ ...prev, open: false }))
        }
        onChangeIncomeStandard={(standard) => {
          dispatch({ type: 'SET_INCOME_STANDARD', standard });
          toast.success(
            standard === 'IFRS18'
              ? 'تم تحويل قائمة الدخل إلى قالب IFRS 18 (2027).'
              : 'تم تحويل قائمة الدخل إلى قالب IAS 1 الحالي.'
          );
        }}
      />

      {/* الموسوعة المحاسبية الذكية وبنك القوالب */}
      <KnowledgeHubDrawer
        open={knowledgeHubOpen}
        onClose={() => setKnowledgeHubOpen(false)}
        onLoadTemplate={handleLoadPreset}
      />

      {/* الجولة التعريفية التلقائية ومفاهيم المبتدئين */}
      <SmartWalkthroughOverlay
        open={walkthroughOpen}
        stepIndex={walkthroughStep}
        onChangeStep={setWalkthroughStep}
        onClose={() => setWalkthroughOpen(false)}
      />

      <BeginnerConceptsModal
        open={conceptsOpen}
        onClose={() => setConceptsOpen(false)}
      />
    </div>
  );
}
