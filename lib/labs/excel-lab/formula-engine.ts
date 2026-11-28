import type {
  CellAddress,
  CellNumberFormat,
  CellPrimitive,
  CellRange,
  EvaluatedCell,
  SelectionStats,
  WorksheetData,
} from './types';

export function roundNum(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 10000) / 10000;
}

export function colIndexToLetter(col: number): string {
  let n = col;
  let result = '';
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function letterToColIndex(letters: string): number {
  const clean = letters.toUpperCase().trim();
  if (!/^[A-Z]+$/.test(clean)) return -1;
  let col = 0;
  for (let i = 0; i < clean.length; i += 1) {
    col = col * 26 + (clean.charCodeAt(i) - 64);
  }
  return col - 1;
}

export function cellKey(row: number, col: number): string {
  return `${colIndexToLetter(col)}${row + 1}`;
}

export function parseCellKey(ref: string): CellAddress | null {
  const clean = ref.replace(/\$/g, '').trim().toUpperCase();
  const match = clean.match(/^([A-Z]+)([1-9][0-9]*)$/);
  if (!match) return null;
  const col = letterToColIndex(match[1]);
  const row = parseInt(match[2], 10) - 1;
  if (col < 0 || row < 0) return null;
  return { row, col };
}

export function normalizeRange(range: CellRange): {
  startRow: number;
  endRow: number;
  startCol: number;
  endCol: number;
} {
  return {
    startRow: Math.min(range.start.row, range.end.row),
    endRow: Math.max(range.start.row, range.end.row),
    startCol: Math.min(range.start.col, range.end.col),
    endCol: Math.max(range.start.col, range.end.col),
  };
}

export function expandRangeKeys(range: CellRange): string[] {
  const { startRow, endRow, startCol, endCol } = normalizeRange(range);
  const keys: string[] = [];
  for (let r = startRow; r <= endRow; r += 1) {
    for (let c = startCol; c <= endCol; c += 1) {
      keys.push(cellKey(r, c));
    }
  }
  return keys;
}

export function formatRangeRef(range: CellRange): string {
  const { startRow, endRow, startCol, endCol } = normalizeRange(range);
  const startRef = cellKey(startRow, startCol);
  const endRef = cellKey(endRow, endCol);
  return startRef === endRef ? startRef : `${startRef}:${endRef}`;
}

export function parseNumericCandidate(val: CellPrimitive): number | null {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  if (typeof val === 'boolean') {
    return val ? 1 : 0;
  }
  const trimmed = val.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;
  const normalized = trimmed.replace(/,/g, '');
  if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatCellValue(
  value: CellPrimitive,
  numberFormat: CellNumberFormat = 'general'
): string {
  if (typeof value === 'string' && value.startsWith('#')) {
    return value;
  }
  if (value === '') return '';

  const num = parseNumericCandidate(value);
  if (num === null) {
    return String(value);
  }

  const rounded = Math.round((num + Number.EPSILON) * 100) / 100;
  const formattedNum = rounded.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  });

  switch (numberFormat) {
    case 'jod':
      return `${formattedNum} د.أ`;
    case 'usd':
      return `$${formattedNum}`;
    case 'number':
      return formattedNum;
    case 'percent': {
      const pct = Math.round((num * 100 + Number.EPSILON) * 10) / 10;
      return `${pct}%`;
    }
    case 'general':
    default:
      return String(rounded);
  }
}

type Token =
  | { type: 'number'; value: number }
  | { type: 'string'; value: string }
  | { type: 'ref'; sheetName?: string; ref: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' }
  | { type: 'colon' };

function tokenizeFormula(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }
    if (ch === ',' || ch === ';') {
      tokens.push({ type: 'comma' });
      i += 1;
      continue;
    }
    if (ch === ':') {
      tokens.push({ type: 'colon' });
      i += 1;
      continue;
    }

    // Two-char comparison operators
    const two = expr.slice(i, i + 2);
    if (two === '<>' || two === '!=' || two === '<=' || two === '>=') {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }

    if ('+-*/=<>'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    // Quoted string literal
    if (ch === '"') {
      i += 1;
      let str = '';
      while (i < expr.length && expr[i] !== '"') {
        str += expr[i];
        i += 1;
      }
      if (expr[i] === '"') i += 1;
      tokens.push({ type: 'string', value: str });
      continue;
    }

    // Quoted sheet reference: 'Sheet Name'!A1
    if (ch === "'") {
      i += 1;
      let sheetName = '';
      while (i < expr.length && expr[i] !== "'") {
        sheetName += expr[i];
        i += 1;
      }
      if (expr[i] === "'") i += 1;
      if (expr[i] === '!') {
        i += 1;
        let refStr = '';
        while (i < expr.length && /[A-Za-z0-9$]/.test(expr[i])) {
          refStr += expr[i];
          i += 1;
        }
        tokens.push({ type: 'ref', sheetName, ref: refStr });
        continue;
      }
      tokens.push({ type: 'string', value: sheetName });
      continue;
    }

    // Numbers
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < expr.length && /[0-9.]/.test(expr[i])) {
        numStr += expr[i];
        i += 1;
      }
      const parsed = Number(numStr);
      if (!Number.isFinite(parsed)) {
        throw new Error('#ERROR!');
      }
      tokens.push({ type: 'number', value: parsed });
      continue;
    }

    // Identifiers, Function names, or Cell references (A1 / Sheet!A1)
    if (/[A-Za-z_$\u0600-\u06FF]/.test(ch)) {
      let word = '';
      while (i < expr.length && /[A-Za-z0-9_$\u0600-\u06FF]/.test(expr[i])) {
        word += expr[i];
        i += 1;
      }
      if (expr[i] === '!') {
        i += 1;
        let refStr = '';
        while (i < expr.length && /[A-Za-z0-9$]/.test(expr[i])) {
          refStr += expr[i];
          i += 1;
        }
        tokens.push({ type: 'ref', sheetName: word, ref: refStr });
        continue;
      }
      if (parseCellKey(word)) {
        tokens.push({ type: 'ref', ref: word });
      } else {
        tokens.push({ type: 'ident', value: word.toUpperCase() });
      }
      continue;
    }

    throw new Error('#ERROR!');
  }

  return tokens;
}

class FormulaEvaluator {
  private sheetsById: Map<string, WorksheetData>;
  private sheetsByName: Map<string, WorksheetData>;
  private cache = new Map<string, EvaluatedCell>();
  private visiting = new Set<string>();

  constructor(sheets: WorksheetData[]) {
    this.sheetsById = new Map(sheets.map((s) => [s.id, s]));
    this.sheetsByName = new Map(
      sheets.map((s) => [s.name.trim().toLowerCase(), s])
    );
  }

  evaluateSheetCells(sheetId: string): Map<string, EvaluatedCell> {
    const sheet = this.sheetsById.get(sheetId);
    const out = new Map<string, EvaluatedCell>();
    if (!sheet) return out;

    for (const key of Object.keys(sheet.cells)) {
      out.set(key, this.evaluateCell(sheet.id, key));
    }
    return out;
  }

  evaluateCell(sheetId: string, keyRaw: string): EvaluatedCell {
    const key = keyRaw.replace(/\$/g, '').toUpperCase();
    const cacheId = `${sheetId}!${key}`;
    const cached = this.cache.get(cacheId);
    if (cached) return cached;

    const sheet = this.sheetsById.get(sheetId);
    const cell = sheet?.cells[key];
    const raw = cell?.raw ?? '';
    const numberFormat = cell?.style?.numberFormat ?? 'general';

    if (!raw.startsWith('=')) {
      const numericValue = parseNumericCandidate(raw);
      const val: CellPrimitive = numericValue !== null ? numericValue : raw;
      const evaluated: EvaluatedCell = {
        raw,
        value: val,
        numericValue,
        displayText: raw === '' ? '' : formatCellValue(val, numberFormat),
        isFormula: false,
      };
      this.cache.set(cacheId, evaluated);
      return evaluated;
    }

    if (this.visiting.has(cacheId)) {
      return {
        raw,
        value: '#CYCLE!',
        numericValue: null,
        displayText: '#CYCLE!',
        isFormula: true,
        error: 'مرجع دائري',
      };
    }

    this.visiting.add(cacheId);
    try {
      const expr = raw.slice(1).trim();
      const tokens = tokenizeFormula(expr);
      let cursor = 0;

      const peek = () => tokens[cursor];
      const consume = () => tokens[cursor++];

      const resolveTargetSheetId = (sheetName?: string): string => {
        if (!sheetName) return sheetId;
        const found = this.sheetsByName.get(sheetName.trim().toLowerCase());
        if (!found) throw new Error('#REF!');
        return found.id;
      };

      const collectRangeCells = (
        targetSheetId: string,
        startRef: string,
        endRef: string
      ): EvaluatedCell[] => {
        const start = parseCellKey(startRef);
        const end = parseCellKey(endRef);
        if (!start || !end) throw new Error('#REF!');

        const minR = Math.min(start.row, end.row);
        const maxR = Math.max(start.row, end.row);
        const minC = Math.min(start.col, end.col);
        const maxC = Math.max(start.col, end.col);
        const items: EvaluatedCell[] = [];

        for (let r = minR; r <= maxR; r += 1) {
          for (let c = minC; c <= maxC; c += 1) {
            items.push(this.evaluateCell(targetSheetId, cellKey(r, c)));
          }
        }
        return items;
      };

      const toNumberStrict = (val: CellPrimitive): number => {
        if (typeof val === 'string' && val.startsWith('#')) {
          throw new Error(val);
        }
        if (val === '') return 0;
        const num = parseNumericCandidate(val);
        if (num === null) throw new Error('#VALUE!');
        return num;
      };

      const parseComparison = (): CellPrimitive => {
        let left = parseAdditive();
        while (
          peek()?.type === 'op' &&
          ['=', '<>', '!=', '<', '>', '<=', '>='].includes(
            (peek() as { type: 'op'; value: string }).value
          )
        ) {
          const op = (consume() as { type: 'op'; value: string }).value;
          const right = parseAdditive();
          const leftNum = parseNumericCandidate(left);
          const rightNum = parseNumericCandidate(right);

          const eq =
            leftNum !== null && rightNum !== null
              ? roundNum(leftNum) === roundNum(rightNum)
              : String(left).trim() === String(right).trim();

          if (op === '=') left = eq;
          else if (op === '<>' || op === '!=') left = !eq;
          else {
            const a = toNumberStrict(left);
            const b = toNumberStrict(right);
            if (op === '<') left = a < b;
            else if (op === '>') left = a > b;
            else if (op === '<=') left = a <= b;
            else left = a >= b;
          }
        }
        return left;
      };

      const parseAdditive = (): CellPrimitive => {
        let left = parseMultiplicative();
        while (
          peek()?.type === 'op' &&
          ((peek() as { type: 'op'; value: string }).value === '+' ||
            (peek() as { type: 'op'; value: string }).value === '-')
        ) {
          const op = (consume() as { type: 'op'; value: string }).value;
          const right = parseMultiplicative();
          const a = toNumberStrict(left);
          const b = toNumberStrict(right);
          left = roundNum(op === '+' ? a + b : a - b);
        }
        return left;
      };

      const parseMultiplicative = (): CellPrimitive => {
        let left = parseUnary();
        while (
          peek()?.type === 'op' &&
          ((peek() as { type: 'op'; value: string }).value === '*' ||
            (peek() as { type: 'op'; value: string }).value === '/')
        ) {
          const op = (consume() as { type: 'op'; value: string }).value;
          const right = parseUnary();
          const a = toNumberStrict(left);
          const b = toNumberStrict(right);
          if (op === '/' && b === 0) throw new Error('#DIV/0!');
          left = roundNum(op === '*' ? a * b : a / b);
        }
        return left;
      };

      const parseUnary = (): CellPrimitive => {
        const tok = peek();
        if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
          consume();
          const inner = parseUnary();
          const num = toNumberStrict(inner);
          return tok.value === '-' ? roundNum(-num) : num;
        }
        return parsePrimary();
      };

      const parseFunctionArgsAsNumbers = (): number[] => {
        const nums: number[] = [];
        if (peek()?.type === 'rparen') return nums;

        while (true) {
          const tok = peek();
          if (
            tok?.type === 'ref' &&
            tokens[cursor + 1]?.type === 'colon' &&
            tokens[cursor + 2]?.type === 'ref'
          ) {
            const startTok = consume() as {
              type: 'ref';
              sheetName?: string;
              ref: string;
            };
            consume(); // colon
            const endTok = consume() as {
              type: 'ref';
              sheetName?: string;
              ref: string;
            };
            const targetId = resolveTargetSheetId(
              startTok.sheetName || endTok.sheetName
            );
            const rangeCells = collectRangeCells(
              targetId,
              startTok.ref,
              endTok.ref
            );
            for (const c of rangeCells) {
              if (c.error) throw new Error(String(c.value));
              if (c.numericValue !== null) {
                nums.push(c.numericValue);
              }
            }
          } else {
            const val = parseComparison();
            if (typeof val === 'string' && val.startsWith('#')) {
              throw new Error(val);
            }
            const parsed = parseNumericCandidate(val);
            if (parsed !== null) {
              nums.push(parsed);
            }
          }

          if (peek()?.type === 'comma') {
            consume();
            continue;
          }
          break;
        }
        return nums;
      };

      const parsePrimary = (): CellPrimitive => {
        const tok = peek();
        if (!tok) throw new Error('#ERROR!');

        if (tok.type === 'number') {
          consume();
          return tok.value;
        }

        if (tok.type === 'string') {
          consume();
          return tok.value;
        }

        if (tok.type === 'ref') {
          consume();
          const targetId = resolveTargetSheetId(tok.sheetName);
          const evaluated = this.evaluateCell(targetId, tok.ref);
          if (evaluated.error) throw new Error(String(evaluated.value));
          return evaluated.value;
        }

        if (tok.type === 'lparen') {
          consume();
          const val = parseComparison();
          if (peek()?.type !== 'rparen') throw new Error('#ERROR!');
          consume();
          return val;
        }

        if (tok.type === 'ident') {
          const fnName = tok.value;
          consume();

          if (peek()?.type !== 'lparen') {
            if (fnName === 'TRUE') return true;
            if (fnName === 'FALSE') return false;
            throw new Error('#NAME?');
          }

          consume(); // '('

          if (fnName === 'IF') {
            const cond = parseComparison();
            if (peek()?.type !== 'comma') throw new Error('#ERROR!');
            consume();
            const whenTrue = parseComparison();
            let whenFalse: CellPrimitive = '';
            if (peek()?.type === 'comma') {
              consume();
              whenFalse = parseComparison();
            }
            if (peek()?.type !== 'rparen') throw new Error('#ERROR!');
            consume();
            const truthy =
              typeof cond === 'boolean'
                ? cond
                : typeof cond === 'number'
                ? cond !== 0
                : cond.trim().length > 0 && cond.toUpperCase() !== 'FALSE';
            return truthy ? whenTrue : whenFalse;
          }

          const nums = parseFunctionArgsAsNumbers();
          if (peek()?.type !== 'rparen') throw new Error('#ERROR!');
          consume();

          switch (fnName) {
            case 'SUM':
              return roundNum(nums.reduce((acc, n) => acc + n, 0));
            case 'AVERAGE':
            case 'AVG':
              return nums.length === 0
                ? 0
                : roundNum(nums.reduce((acc, n) => acc + n, 0) / nums.length);
            case 'COUNT':
              return nums.length;
            case 'MIN':
              return nums.length === 0 ? 0 : Math.min(...nums);
            case 'MAX':
              return nums.length === 0 ? 0 : Math.max(...nums);
            case 'ABS':
              return nums.length === 0 ? 0 : Math.abs(nums[0]);
            default:
              throw new Error('#NAME?');
          }
        }

        throw new Error('#ERROR!');
      };

      const result = parseComparison();
      if (cursor < tokens.length) {
        throw new Error('#ERROR!');
      }

      const numericValue = parseNumericCandidate(result);
      const evaluated: EvaluatedCell = {
        raw,
        value: result,
        numericValue,
        displayText: formatCellValue(result, numberFormat),
        isFormula: true,
      };
      this.cache.set(cacheId, evaluated);
      return evaluated;
    } catch (err) {
      const code =
        err instanceof Error && err.message.startsWith('#')
          ? err.message
          : '#ERROR!';
      const evaluated: EvaluatedCell = {
        raw,
        value: code,
        numericValue: null,
        displayText: code,
        isFormula: true,
        error: code,
      };
      this.cache.set(cacheId, evaluated);
      return evaluated;
    } finally {
      this.visiting.delete(cacheId);
    }
  }
}

export function evaluateSheet(
  sheetId: string,
  allSheets: WorksheetData[]
): Map<string, EvaluatedCell> {
  const evaluator = new FormulaEvaluator(allSheets);
  return evaluator.evaluateSheetCells(sheetId);
}

export function computeSelectionStats(
  range: CellRange,
  evaluated: Map<string, EvaluatedCell>
): SelectionStats {
  const keys = expandRangeKeys(range);
  let count = 0;
  let numericCount = 0;
  let sum = 0;

  for (const k of keys) {
    const cell = evaluated.get(k);
    if (!cell || cell.raw === '') continue;
    count += 1;
    if (cell.numericValue !== null) {
      numericCount += 1;
      sum = roundNum(sum + cell.numericValue);
    }
  }

  return {
    count,
    numericCount,
    sum,
    average: numericCount > 0 ? roundNum(sum / numericCount) : 0,
  };
}
