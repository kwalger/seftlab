import { cellKey, colIndexToLetter, parseCellKey } from './formula-engine';
import type {
  EvaluatedCell,
  IntegratedStatementsSummary,
  JournalBalanceAudit,
  WorksheetData,
} from './types';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveXlsxStyleIndex(cellData?: WorksheetData['cells'][string]): string {
  const bg = (cellData?.style?.bgColor || '').toLowerCase();
  const isBold = Boolean(cellData?.style?.bold);

  if (bg === '#1e40af' || bg === '#1e3a8a' || bg === '#0f172a' || bg === '#1d4ed8') {
    return '2'; // Royal Blue header (white bold text)
  }
  if (bg === '#eff6ff' || bg === '#dbeafe') {
    return '3'; // Soft Royal Blue banner/total
  }
  if (bg === '#ecfdf5' || bg === '#d1fae5') {
    return '4'; // Semantic Balanced / Debit emerald highlight
  }
  if (bg === '#fffbeb' || bg === '#fef3c7') {
    return '5'; // Amber warning / carried balance highlight
  }
  return isBold ? '1' : '0';
}

function buildWorksheetXml(
  sheet: WorksheetData,
  evaluated: Map<string, EvaluatedCell>
): string {
  const rowMap = new Map<
    number,
    Array<{ col: number; ref: string; cell: EvaluatedCell }>
  >();

  for (const [ref, cellData] of Object.entries(sheet.cells)) {
    const addr = parseCellKey(ref);
    if (!addr) continue;
    const ev = evaluated.get(ref);
    if (!ev || (ev.raw === '' && !cellData.style)) continue;

    const list = rowMap.get(addr.row) ?? [];
    list.push({ col: addr.col, ref, cell: ev });
    rowMap.set(addr.row, list);
  }

  const colXmlParts: string[] = [];
  for (const [colIdxStr, widthPx] of Object.entries(sheet.colWidths)) {
    const colIdx = Number(colIdxStr);
    if (!Number.isFinite(colIdx)) continue;
    const excelCol = colIdx + 1;
    const charWidth = Math.max(8, Math.round(widthPx / 7));
    colXmlParts.push(
      `<col min="${excelCol}" max="${excelCol}" width="${charWidth}" customWidth="1"/>`
    );
  }

  const rowXmlParts: string[] = [];
  const sortedRows = Array.from(rowMap.keys()).sort((a, b) => a - b);

  for (const r of sortedRows) {
    const rowCells = (rowMap.get(r) ?? []).sort((a, b) => a.col - b.col);
    const cellXmls: string[] = [];

    for (const item of rowCells) {
      const { ref, cell } = item;
      const styleIdx = resolveXlsxStyleIndex(sheet.cells[ref]);

      if (cell.raw.startsWith('=')) {
        const formulaBody = escapeXml(cell.raw.slice(1));
        if (cell.numericValue !== null) {
          cellXmls.push(
            `<c r="${ref}" s="${styleIdx}"><f>${formulaBody}</f><v>${cell.numericValue}</v></c>`
          );
        } else {
          cellXmls.push(
            `<c r="${ref}" s="${styleIdx}" t="str"><f>${formulaBody}</f><v>${escapeXml(String(cell.value))}</v></c>`
          );
        }
      } else if (cell.numericValue !== null && typeof cell.value === 'number') {
        cellXmls.push(
          `<c r="${ref}" s="${styleIdx}"><v>${cell.numericValue}</v></c>`
        );
      } else if (cell.raw !== '') {
        cellXmls.push(
          `<c r="${ref}" s="${styleIdx}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.raw)}</t></is></c>`
        );
      }
    }

    if (cellXmls.length > 0) {
      rowXmlParts.push(`<row r="${r + 1}">${cellXmls.join('')}</row>`);
    }
  }

  const mergeXml =
    sheet.merges.length > 0
      ? `<mergeCells count="${sheet.merges.length}">${sheet.merges
          .map(
            (m) =>
              `<mergeCell ref="${cellKey(m.startRow, m.startCol)}:${cellKey(
                m.endRow,
                m.endCol
              )}"/>`
          )
          .join('')}</mergeCells>`
      : '';

  const colsXml = colXmlParts.length > 0 ? `<cols>${colXmlParts.join('')}</cols>` : '';

  return [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    '<sheetViews><sheetView workbookViewId="0" rightToLeft="1"/></sheetViews>',
    '<sheetFormatPr defaultRowHeight="22"/>',
    colsXml,
    `<sheetData>${rowXmlParts.join('')}</sheetData>`,
    mergeXml,
    '</worksheet>',
  ].join('');
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildStoreZip(
  entries: Array<{ name: string; data: Uint8Array }>
): Uint8Array {
  const encoder = new TextEncoder();
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  const centralSize = centralChunks.reduce((s, c) => s + c.length, 0);
  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalLen = offset + centralSize + endRecord.length;
  const archive = new Uint8Array(totalLen);
  let pos = 0;

  for (const chunk of localChunks) {
    archive.set(chunk, pos);
    pos += chunk.length;
  }
  for (const chunk of centralChunks) {
    archive.set(chunk, pos);
    pos += chunk.length;
  }
  archive.set(endRecord, pos);

  return archive;
}

export function exportWorkbookToXlsx(
  sheets: WorksheetData[],
  evaluatedBySheetId: Map<string, Map<string, EvaluatedCell>>,
  filename = 'SeftLab-Smart-Accounting-Lab.xlsx'
) {
  const enc = new TextEncoder();

  const contentTypesXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    ...sheets.map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    ),
    '</Types>',
  ].join('');

  const rootRelsXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',
    '</Relationships>',
  ].join('');

  const workbookXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
    '<sheets>',
    ...sheets.map((s, idx) => {
      const safeName = escapeXml(s.name.slice(0, 31) || `Sheet${idx + 1}`);
      return `<sheet name="${safeName}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`;
    }),
    '</sheets>',
    '</workbook>',
  ].join('');

  const workbookRelsXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    ...sheets.map(
      (_, idx) =>
        `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`
    ),
    `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`,
    '</Relationships>',
  ].join('');

  // Royal Blue & Academic Styles (0..5)
  const stylesXml = [
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
    '<fonts count="3">',
    '<font><sz val="11"/><name val="Calibri"/><color rgb="FF0F172A"/></font>',
    '<font><b/><sz val="11"/><name val="Calibri"/><color rgb="FF0F172A"/></font>',
    '<font><b/><sz val="11"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>',
    '</fonts>',
    '<fills count="7">',
    '<fill><patternFill patternType="none"/></fill>',
    '<fill><patternFill patternType="gray125"/></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FF1E40AF"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFEFF6FF"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFECFDF5"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFFFBEB"/></patternFill></fill>',
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFFFFFF"/></patternFill></fill>',
    '</fills>',
    '<borders count="2">',
    '<border><left/><right/><top/><bottom/><diagonal/></border>',
    '<border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>',
    '</borders>',
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>',
    '<cellXfs count="6">',
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>',
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"/>',
    '<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>',
    '<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>',
    '<xf numFmtId="0" fontId="1" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>',
    '<xf numFmtId="0" fontId="1" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>',
    '</cellXfs>',
    '</styleSheet>',
  ].join('');

  const zipEntries: Array<{ name: string; data: Uint8Array }> = [
    { name: '[Content_Types].xml', data: enc.encode(contentTypesXml) },
    { name: '_rels/.rels', data: enc.encode(rootRelsXml) },
    { name: 'xl/workbook.xml', data: enc.encode(workbookXml) },
    { name: 'xl/_rels/workbook.xml.rels', data: enc.encode(workbookRelsXml) },
    { name: 'xl/styles.xml', data: enc.encode(stylesXml) },
  ];

  sheets.forEach((sheet, idx) => {
    const evMap =
      evaluatedBySheetId.get(sheet.id) ?? new Map<string, EvaluatedCell>();
    zipEntries.push({
      name: `xl/worksheets/sheet${idx + 1}.xml`,
      data: enc.encode(buildWorksheetXml(sheet, evMap)),
    });
  });

  const bytes = buildStoreZip(zipEntries);
  const blob = new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportSheetToCsv(
  sheet: WorksheetData,
  evaluated: Map<string, EvaluatedCell>
) {
  let maxRow = 0;
  let maxCol = 0;
  for (const key of Object.keys(sheet.cells)) {
    const addr = parseCellKey(key);
    if (!addr) continue;
    if (addr.row > maxRow) maxRow = addr.row;
    if (addr.col > maxCol) maxCol = addr.col;
  }

  const lines: string[] = [];
  for (let r = 0; r <= maxRow; r += 1) {
    const rowVals: string[] = [];
    for (let c = 0; c <= maxCol; c += 1) {
      const k = `${colIndexToLetter(c)}${r + 1}`;
      const val = String(evaluated.get(k)?.value ?? '');
      const escaped = `"${val.replace(/"/g, '""')}"`;
      rowVals.push(escaped);
    }
    lines.push(rowVals.join(','));
  }

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${sheet.name || 'worksheet'}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function buildHtmlTableForSheet(
  sheet: WorksheetData,
  evaluated: Map<string, EvaluatedCell>,
  maxLogicalCols?: number
): string {
  const populatedRows = new Set<number>();
  let maxCol = 0;

  for (const [ref, cellData] of Object.entries(sheet.cells)) {
    const addr = parseCellKey(ref);
    if (!addr) continue;
    const ev = evaluated.get(ref);
    const txt = (ev?.displayText || cellData.raw || '').trim();
    if (!txt) continue;
    populatedRows.add(addr.row);
    if (addr.col > maxCol) maxCol = addr.col;
  }

  const finalCols = maxLogicalCols ? Math.min(maxLogicalCols - 1, Math.max(maxCol, maxLogicalCols - 1)) : maxCol;
  const rowsSorted = Array.from(populatedRows).sort((a, b) => a - b);
  if (rowsSorted.length === 0) {
    return '<p class="empty">لا توجد بيانات مسجلة في هذه الورقة.</p>';
  }

  const htmlRows: string[] = [];
  for (const r of rowsSorted) {
    const tds: string[] = [];
    for (let c = 0; c <= finalCols; c += 1) {
      const k = cellKey(r, c);
      const cell = sheet.cells[k];
      const ev = evaluated.get(k);
      const text = ev?.displayText || '';
      const bg = cell?.style?.bgColor || '';
      const fg = cell?.style?.textColor || '';
      const fw = cell?.style?.bold ? 'font-weight:700;' : '';
      const ta = cell?.style?.align ? `text-align:${cell.style.align};` : '';
      const bgStyle = bg ? `background:${escapeHtml(bg)};` : '';
      const fgStyle = fg ? `color:${escapeHtml(fg)};` : '';
      tds.push(
        `<td style="${bgStyle}${fgStyle}${fw}${ta}">${escapeHtml(text)}</td>`
      );
    }
    htmlRows.push(`<tr>${tds.join('')}</tr>`);
  }

  return `<table><tbody>${htmlRows.join('')}</tbody></table>`;
}

export function exportWorkbookToOfficialPdf(params: {
  studentName: string;
  studentOrg: string;
  sheets: WorksheetData[];
  evaluatedBySheetId: Map<string, Map<string, EvaluatedCell>>;
  audit: JournalBalanceAudit | null;
  summary: IntegratedStatementsSummary;
}): boolean {
  const { studentName, studentOrg, sheets, evaluatedBySheetId, audit, summary } = params;
  const dateLabel = new Intl.DateTimeFormat('ar-JO', {
    dateStyle: 'full',
    timeStyle: 'short',
  }).format(new Date());

  const journal = sheets.find((s) => s.kind === 'journal');
  const trial = sheets.find((s) => s.kind === 'trial-balance');
  const income = sheets.find((s) => s.kind === 'income-statement');
  const balance = sheets.find((s) => s.kind === 'balance-sheet');

  const formatNum = (v: number) =>
    new Intl.NumberFormat('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(v);

  const sectionsHtml = [
    journal
      ? `<section class="card"><h2>1. دفتر اليومية العامة</h2>${buildHtmlTableForSheet(
          journal,
          evaluatedBySheetId.get(journal.id) ?? new Map(),
          6
        )}</section>`
      : '',
    trial
      ? `<section class="card"><h2>2. ميزان المراجعة بالمجاميع والأرصدة</h2>${buildHtmlTableForSheet(
          trial,
          evaluatedBySheetId.get(trial.id) ?? new Map(),
          7
        )}</section>`
      : '',
    income
      ? `<section class="card"><h2>3. قائمة الدخل الشاملة</h2>${buildHtmlTableForSheet(
          income,
          evaluatedBySheetId.get(income.id) ?? new Map(),
          4
        )}</section>`
      : '',
    balance
      ? `<section class="card"><h2>4. قائمة المركز المالي (الميزانية العمومية)</h2>${buildHtmlTableForSheet(
          balance,
          evaluatedBySheetId.get(balance.id) ?? new Map(),
          7
        )}</section>`
      : '',
  ].join('');

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>التقرير المحاسبي الرسمي — ${escapeHtml(studentName)}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      line-height: 1.5;
      font-size: 11px;
    }
    .masthead {
      background: linear-gradient(135deg, #0f172a 0%, #1e40af 100%);
      color: #ffffff;
      padding: 16px 20px;
      border-radius: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .masthead h1 { margin: 0; font-size: 17px; }
    .masthead p { margin: 2px 0 0; font-size: 11px; opacity: 0.9; }
    .badge {
      background: rgba(255,255,255,0.16);
      border: 1px solid rgba(255,255,255,0.3);
      padding: 4px 10px;
      border-radius: 999px;
      font-weight: 700;
      font-size: 10px;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 8px;
      margin-bottom: 14px;
    }
    .meta-box {
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 8px 10px;
      background: #f8fafc;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .meta-box span { display: block; font-size: 9.5px; color: #64748b; }
    .meta-box strong { font-size: 11.5px; color: #0f172a; }
    .card {
      margin-bottom: 14px;
      page-break-inside: avoid;
    }
    .card h2 {
      font-size: 13px;
      color: #1e3a8a;
      margin: 0 0 6px;
      border-right: 4px solid #1e40af;
      padding-right: 8px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 10px;
    }
    td {
      border: 1px solid #cbd5e1;
      padding: 4px 6px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .footer-sign {
      margin-top: 18px;
      padding-top: 10px;
      border-top: 1px dashed #cbd5e1;
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      color: #475569;
    }
  </style>
</head>
<body>
  <header class="masthead">
    <div>
      <h1>التقرير المالي والمحاسبي الرسمي — مختبر المحاسبة الذكي</h1>
      <p>منصة SEFT Lab للتدريب الأكاديمي والمحاسبة العملية (seftlab.com)</p>
    </div>
    <div class="badge">${
      audit?.isAllBalanced && summary.isBalanceSheetBalanced
        ? 'متزن 100% ومطابق ✓'
        : 'مسودة قيد المراجعة'
    }</div>
  </header>

  <section class="meta-grid">
    <div class="meta-box">
      <span>اسم الطالب / المعدّ</span>
      <strong>${escapeHtml(studentName)}</strong>
    </div>
    <div class="meta-box">
      <span>الجامعة / الجهة</span>
      <strong>${escapeHtml(studentOrg)}</strong>
    </div>
    <div class="meta-box">
      <span>صافي الربح / (الخسارة)</span>
      <strong>${formatNum(summary.netIncome)} د.أ</strong>
    </div>
    <div class="meta-box">
      <span>إجمالي الأصول بالميزانية</span>
      <strong>${formatNum(summary.totalAssets)} د.أ</strong>
    </div>
  </section>

  ${sectionsHtml}

  <footer class="footer-sign">
    <span>تاريخ الإصدار: ${escapeHtml(dateLabel)}</span>
    <span>اعتماد المختبر الرقمي · نظام المعالجة المحلي بالمتصفح (Zero Server Load)</span>
  </footer>
</body>
</html>`;

  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    iframe.srcdoc = html;
    document.body.appendChild(iframe);

    let printed = false;
    const triggerPrint = () => {
      if (printed) return;
      printed = true;
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        // fallback ignored
      }
      window.setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 2500);
    };

    iframe.onload = triggerPrint;
    window.setTimeout(triggerPrint, 450);
    return true;
  } catch {
    return false;
  }
}
