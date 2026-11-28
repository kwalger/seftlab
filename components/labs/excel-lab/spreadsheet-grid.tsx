'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  cellKey,
  colIndexToLetter,
  normalizeRange,
} from '@/lib/labs/excel-lab/formula-engine';
import type {
  CellAddress,
  CellRange,
  CellStyle,
  EvaluatedCell,
  MergeRange,
  WorksheetData,
} from '@/lib/labs/excel-lab/types';
import { cn } from '@/lib/utils';

interface SpreadsheetGridProps {
  sheet: WorksheetData;
  evaluated: Map<string, EvaluatedCell>;
  activeCell: CellAddress;
  selection: CellRange;
  editingCell: CellAddress | null;
  editDraft: string;
  zoom: number;
  isFullscreen?: boolean;
  tourHighlighted?: boolean;
  warningCells: Record<string, string>;
  onSelect: (activeCell: CellAddress, selection: CellRange) => void;
  onStartEdit: (cell: CellAddress, initialValue?: string) => void;
  onChangeDraft: (value: string) => void;
  onCommitEdit: (moveDirection?: 'down' | 'next' | 'none') => void;
  onCancelEdit: () => void;
  onClearSelection: () => void;
  onFillToRange: (targetRange: CellRange) => void;
  onResizeColumn: (col: number, width: number) => void;
  onCopy: () => void;
  onPaste: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleStyleShortcut: (patch: Partial<CellStyle>) => void;
}

const DEFAULT_COL_WIDTH = 112;

function borderCss(kind?: 'thin' | 'thick' | 'double'): string | undefined {
  if (!kind) return undefined;
  if (kind === 'thick') return '2px solid #0f172a';
  if (kind === 'double') return '3px double #0f172a';
  return '1px solid #cbd5e1';
}

export function SpreadsheetGrid({
  sheet,
  evaluated,
  activeCell,
  selection,
  editingCell,
  editDraft,
  zoom,
  isFullscreen = false,
  tourHighlighted = false,
  warningCells,
  onSelect,
  onStartEdit,
  onChangeDraft,
  onCommitEdit,
  onCancelEdit,
  onClearSelection,
  onFillToRange,
  onResizeColumn,
  onCopy,
  onPaste,
  onUndo,
  onRedo,
  onToggleStyleShortcut,
}: SpreadsheetGridProps) {
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const [draggingSelection, setDraggingSelection] = useState(false);
  const [draggingFillEnd, setDraggingFillEnd] = useState<CellAddress | null>(
    null
  );
  const anchorRef = useRef<CellAddress>(activeCell);

  const normSel = useMemo(() => normalizeRange(selection), [selection]);
  const fillTargetRange = useMemo<CellRange | null>(() => {
    if (!draggingFillEnd) return null;
    const base = normalizeRange(selection);
    const dRow = draggingFillEnd.row - base.endRow;
    const dCol = draggingFillEnd.col - base.endCol;

    if (Math.abs(dRow) >= Math.abs(dCol) && draggingFillEnd.row > base.endRow) {
      return {
        start: { row: base.startRow, col: base.startCol },
        end: { row: draggingFillEnd.row, col: base.endCol },
      };
    }
    if (draggingFillEnd.col > base.endCol) {
      return {
        start: { row: base.startRow, col: base.startCol },
        end: { row: base.endRow, col: draggingFillEnd.col },
      };
    }
    return null;
  }, [draggingFillEnd, selection]);

  const mergeLookup = useMemo(() => {
    const origins = new Map<string, MergeRange>();
    const covered = new Set<string>();

    for (const m of sheet.merges) {
      origins.set(cellKey(m.startRow, m.startCol), m);
      for (let r = m.startRow; r <= m.endRow; r += 1) {
        for (let c = m.startCol; c <= m.endCol; c += 1) {
          if (r === m.startRow && c === m.startCol) continue;
          covered.add(cellKey(r, c));
        }
      }
    }
    return { origins, covered };
  }, [sheet.merges]);

  const handleCellMouseDown = (
    e: React.MouseEvent,
    row: number,
    col: number
  ) => {
    if (e.button !== 0) return;

    if (
      editingCell &&
      (editingCell.row !== row || editingCell.col !== col)
    ) {
      onCommitEdit('none');
    }

    if (e.shiftKey) {
      onSelect(activeCell, { start: activeCell, end: { row, col } });
      return;
    }

    anchorRef.current = { row, col };
    setDraggingSelection(true);
    onSelect({ row, col }, { start: { row, col }, end: { row, col } });
    gridContainerRef.current?.focus();
  };

  const handleCellMouseEnter = (row: number, col: number) => {
    if (draggingFillEnd !== null) {
      setDraggingFillEnd({ row, col });
      return;
    }
    if (!draggingSelection) return;
    onSelect(anchorRef.current, {
      start: anchorRef.current,
      end: { row, col },
    });
  };

  const handleMouseUpAnywhere = () => {
    if (draggingSelection) {
      setDraggingSelection(false);
    }
    if (draggingFillEnd !== null) {
      if (fillTargetRange) {
        onFillToRange(fillTargetRange);
      }
      setDraggingFillEnd(null);
    }
  };

  const handleColResizeStart = (e: React.MouseEvent, col: number) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sheet.colWidths[col] ?? DEFAULT_COL_WIDTH;

    const onMove = (moveEvent: MouseEvent) => {
      const delta = startX - moveEvent.clientX;
      const nextWidth = Math.max(60, Math.min(480, startWidth + delta));
      onResizeColumn(col, nextWidth);
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const clampCell = (row: number, col: number): CellAddress => ({
    row: Math.max(0, Math.min(sheet.rowCount - 1, row)),
    col: Math.max(0, Math.min(sheet.colCount - 1, col)),
  });

  const handleGridKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (editingCell) {
      return;
    }

    const ctrlOrMeta = e.ctrlKey || e.metaKey;

    if (ctrlOrMeta && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      onCopy();
      return;
    }
    if (ctrlOrMeta && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      onPaste();
      return;
    }
    if (ctrlOrMeta && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      onUndo();
      return;
    }
    if (ctrlOrMeta && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      onRedo();
      return;
    }
    if (ctrlOrMeta && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      const curStyle =
        sheet.cells[cellKey(activeCell.row, activeCell.col)]?.style;
      onToggleStyleShortcut({ bold: !curStyle?.bold });
      return;
    }
    if (ctrlOrMeta && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      const curStyle =
        sheet.cells[cellKey(activeCell.row, activeCell.col)]?.style;
      onToggleStyleShortcut({ italic: !curStyle?.italic });
      return;
    }

    if (e.key === 'F2') {
      e.preventDefault();
      onStartEdit(activeCell);
      return;
    }

    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      onClearSelection();
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      onStartEdit(activeCell);
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const next = clampCell(
        activeCell.row,
        activeCell.col + (e.shiftKey ? -1 : 1)
      );
      onSelect(next, { start: next, end: next });
      return;
    }

    let dr = 0;
    let dc = 0;
    if (e.key === 'ArrowDown') dr = 1;
    else if (e.key === 'ArrowUp') dr = -1;
    else if (e.key === 'ArrowLeft') dc = 1;
    else if (e.key === 'ArrowRight') dc = -1;

    if (dr !== 0 || dc !== 0) {
      e.preventDefault();
      if (e.shiftKey) {
        const nextEnd = clampCell(
          selection.end.row + dr,
          selection.end.col + dc
        );
        onSelect(activeCell, { start: activeCell, end: nextEnd });
      } else {
        const next = clampCell(activeCell.row + dr, activeCell.col + dc);
        onSelect(next, { start: next, end: next });
      }
      return;
    }

    if (
      !ctrlOrMeta &&
      !e.altKey &&
      e.key.length === 1 &&
      e.key !== ' '
    ) {
      e.preventDefault();
      onStartEdit(activeCell, e.key);
    }
  };

  const scaleStyle =
    zoom !== 100
      ? {
          zoom: `${zoom}%`,
        }
      : undefined;

  return (
    <div
      ref={gridContainerRef}
      tabIndex={0}
      role="grid"
      data-lab-tour="journal-input"
      aria-label={`شبكة جدول ${sheet.name}`}
      onKeyDown={handleGridKeyDown}
      onMouseUp={handleMouseUpAnywhere}
      onMouseLeave={handleMouseUpAnywhere}
      className={cn(
        'relative flex-1 touch-pan-x touch-pan-y overflow-auto bg-white focus:outline-hidden dark:bg-[#070D1F]',
        tourHighlighted && 'ring-2 ring-inset ring-[#2563eb]'
      )}
      style={{
        maxHeight: isFullscreen
          ? 'calc(100dvh - 210px)'
          : 'calc(100dvh - 340px)',
        minHeight: '320px',
        scrollPaddingRight: '44px',
        WebkitOverflowScrolling: 'touch',
        ...scaleStyle,
      }}
    >
      <table
        dir="rtl"
        className="w-max border-collapse table-fixed select-none text-xs"
      >
        <thead className="sticky top-0 z-20">
          <tr>
            <th
              onClick={() =>
                onSelect(
                  { row: 0, col: 0 },
                  {
                    start: { row: 0, col: 0 },
                    end: {
                      row: sheet.rowCount - 1,
                      col: sheet.colCount - 1,
                    },
                  }
                )
              }
              title="تحديد كامل الورقة"
              className="sticky right-0 top-0 z-30 h-7 w-11 cursor-pointer border border-[#cbd5e1] bg-[#e2e8f0] text-center text-[10px] font-bold text-[#475569] hover:bg-[#cbd5e1] dark:border-[#1e325c] dark:bg-[#0f1f42] dark:text-[#94a3b8]"
            >
              ◢
            </th>

            {Array.from({ length: sheet.colCount }).map((_, colIdx) => {
              const width = sheet.colWidths[colIdx] ?? DEFAULT_COL_WIDTH;
              const isColSelected =
                colIdx >= normSel.startCol && colIdx <= normSel.endCol;

              return (
                <th
                  key={`col-head-${colIdx}`}
                  onClick={() =>
                    onSelect(
                      { row: 0, col: colIdx },
                      {
                        start: { row: 0, col: colIdx },
                        end: { row: sheet.rowCount - 1, col: colIdx },
                      }
                    )
                  }
                  style={{ width: `${width}px`, minWidth: `${width}px` }}
                  className={cn(
                    'font-tabular relative h-7 cursor-pointer border border-[#cbd5e1] text-center text-[11px] font-bold transition-colors dark:border-[#1e325c]',
                    isColSelected
                      ? 'border-b-2 border-b-[#2563eb] bg-[#dbeafe] text-[#1e40af] dark:bg-[#1e3a8a]/50 dark:text-[#93c5fd]'
                      : 'bg-[#f1f5f9] text-[#334155] hover:bg-[#e2e8f0] dark:bg-[#0A1630] dark:text-[#cbd5e1]'
                  )}
                >
                  <span>{colIndexToLetter(colIdx)}</span>
                  <span
                    onMouseDown={(e) => handleColResizeStart(e, colIdx)}
                    onClick={(e) => e.stopPropagation()}
                    title="اسحب لتغيير عرض العمود"
                    className="absolute left-0 top-0 h-full w-1.5 cursor-col-resize hover:bg-[#2563eb]/60"
                  />
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {Array.from({ length: sheet.rowCount }).map((_, rowIdx) => {
            const isRowSelected =
              rowIdx >= normSel.startRow && rowIdx <= normSel.endRow;

            return (
              <tr key={`row-${rowIdx}`} className="h-7">
                <th
                  onClick={() =>
                    onSelect(
                      { row: rowIdx, col: 0 },
                      {
                        start: { row: rowIdx, col: 0 },
                        end: { row: rowIdx, col: sheet.colCount - 1 },
                      }
                    )
                  }
                  className={cn(
                    'font-tabular sticky right-0 z-10 h-7 w-11 cursor-pointer border border-[#cbd5e1] text-center text-[11px] font-bold transition-colors dark:border-[#1e325c]',
                    isRowSelected
                      ? 'border-l-2 border-l-[#2563eb] bg-[#dbeafe] text-[#1e40af] dark:bg-[#1e3a8a]/50 dark:text-[#93c5fd]'
                      : 'bg-[#f1f5f9] text-[#334155] hover:bg-[#e2e8f0] dark:bg-[#0A1630] dark:text-[#cbd5e1]'
                  )}
                >
                  {rowIdx + 1}
                </th>

                {Array.from({ length: sheet.colCount }).map((__, colIdx) => {
                  const key = cellKey(rowIdx, colIdx);
                  if (mergeLookup.covered.has(key)) {
                    return null;
                  }

                  const merge = mergeLookup.origins.get(key);
                  const colSpan = merge ? merge.endCol - merge.startCol + 1 : 1;
                  const rowSpan = merge ? merge.endRow - merge.startRow + 1 : 1;

                  const cellData = sheet.cells[key];
                  const cellStyle = cellData?.style;
                  const ev = evaluated.get(key);
                  const warningMsg = warningCells[key];

                  const isActive =
                    activeCell.row === rowIdx && activeCell.col === colIdx;
                  const isEditingThis =
                    editingCell?.row === rowIdx && editingCell?.col === colIdx;

                  const inSelection =
                    rowIdx >= normSel.startRow &&
                    rowIdx <= normSel.endRow &&
                    colIdx >= normSel.startCol &&
                    colIdx <= normSel.endCol;

                  const inFillPreview =
                    fillTargetRange &&
                    (() => {
                      const fn = normalizeRange(fillTargetRange);
                      return (
                        rowIdx >= fn.startRow &&
                        rowIdx <= fn.endRow &&
                        colIdx >= fn.startCol &&
                        colIdx <= fn.endCol
                      );
                    })();

                  const isNumericDisplay =
                    ev && ev.numericValue !== null && !ev.error;
                  const resolvedAlign =
                    cellStyle?.align ?? (isNumericDisplay ? 'left' : 'right');

                  const inlineBorders: React.CSSProperties = {
                    backgroundColor: warningMsg
                      ? '#fef3c7'
                      : cellStyle?.bgColor || undefined,
                    color: cellStyle?.textColor || undefined,
                    fontSize: cellStyle?.fontSize
                      ? `${cellStyle.fontSize}px`
                      : '12px',
                    borderTop: borderCss(cellStyle?.borderTop),
                    borderRight: borderCss(cellStyle?.borderRight),
                    borderBottom: borderCss(cellStyle?.borderBottom),
                    borderLeft: borderCss(cellStyle?.borderLeft),
                  };

                  const showFillHandle =
                    rowIdx === normSel.endRow &&
                    colIdx === normSel.endCol &&
                    !isEditingThis;

                  return (
                    <td
                      key={key}
                      colSpan={colSpan}
                      rowSpan={rowSpan}
                      data-cell={key}
                      title={
                        warningMsg ||
                        (ev?.isFormula
                          ? `${ev.raw} = ${ev.displayText}`
                          : undefined)
                      }
                      onMouseDown={(e) =>
                        handleCellMouseDown(e, rowIdx, colIdx)
                      }
                      onMouseEnter={() => handleCellMouseEnter(rowIdx, colIdx)}
                      onDoubleClick={() =>
                        onStartEdit({ row: rowIdx, col: colIdx })
                      }
                      style={inlineBorders}
                      className={cn(
                        'relative h-7 border border-[#e2e8f0] px-1.5 py-0.5 align-middle transition-none dark:border-[#1e325c]',
                        !cellStyle?.bgColor &&
                          !warningMsg &&
                          'bg-white dark:bg-[#070D1F]',
                        inSelection &&
                          !isActive &&
                          'bg-[#2563eb]/10 dark:bg-[#2563eb]/25',
                        inFillPreview &&
                          'outline-1 outline-dashed outline-[#2563eb]',
                        isActive &&
                          'z-10 outline-2 outline-[#2563eb] -outline-offset-2',
                        warningMsg && 'ring-1 ring-inset ring-amber-500',
                        cellStyle?.bold && 'font-bold',
                        cellStyle?.italic && 'italic',
                        cellStyle?.underline && 'underline',
                        resolvedAlign === 'center' && 'text-center',
                        resolvedAlign === 'left' && 'font-tabular text-left',
                        resolvedAlign === 'right' && 'text-right'
                      )}
                    >
                      {isEditingThis ? (
                        <input
                          type="text"
                          autoFocus
                          dir="auto"
                          aria-label={`تعديل الخلية ${key}`}
                          value={editDraft}
                          onChange={(e) => onChangeDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.stopPropagation();
                              onCommitEdit('down');
                              gridContainerRef.current?.focus();
                            } else if (e.key === 'Tab') {
                              e.preventDefault();
                              e.stopPropagation();
                              onCommitEdit('next');
                              gridContainerRef.current?.focus();
                            } else if (e.key === 'Escape') {
                              e.preventDefault();
                              e.stopPropagation();
                              onCancelEdit();
                              gridContainerRef.current?.focus();
                            }
                          }}
                          className="h-full w-full bg-white px-0.5 text-xs font-medium text-[#0f172a] focus:outline-hidden dark:bg-[#0A1630] dark:text-white"
                        />
                      ) : (
                        <div
                          className={cn(
                            'truncate leading-tight',
                            ev?.error && 'font-bold text-rose-600'
                          )}
                        >
                          {ev ? ev.displayText : ''}
                        </div>
                      )}

                      {showFillHandle && (
                        <span
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            setDraggingFillEnd({ row: rowIdx, col: colIdx });
                          }}
                          title="اسحب لنسخ وتعبئة الخلايا"
                          className="absolute -bottom-[3px] -left-[3px] z-20 h-2 w-2 cursor-crosshair border border-white bg-[#2563eb]"
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
