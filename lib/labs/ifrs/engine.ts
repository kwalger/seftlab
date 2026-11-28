import type { JournalLine } from './types';

/** كل الحسابات هنا نقية (بدون واجهة أو شبكة) وتعمل على جهاز المستخدم. */

export const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

/* ---------- دفتر الأستاذ وميزان المراجعة ---------- */

export interface LedgerRow {
  debit: number;
  credit: number;
  /** مدين − دائن */
  balance: number;
}

export function buildLedger(entries: JournalLine[][]): Record<string, LedgerRow> {
  const ledger: Record<string, LedgerRow> = {};
  for (const entry of entries) {
    for (const line of entry) {
      const row = (ledger[line.account] ??= { debit: 0, credit: 0, balance: 0 });
      row.debit = round2(row.debit + line.debit);
      row.credit = round2(row.credit + line.credit);
      row.balance = round2(row.debit - row.credit);
    }
  }
  return ledger;
}

export function trialBalance(ledger: Record<string, LedgerRow>) {
  let totalDebit = 0;
  let totalCredit = 0;
  for (const row of Object.values(ledger)) {
    if (row.balance > 0) totalDebit += row.balance;
    else totalCredit += -row.balance;
  }
  totalDebit = round2(totalDebit);
  totalCredit = round2(totalCredit);
  return { totalDebit, totalCredit, balanced: totalDebit === totalCredit };
}

export function isEntryBalanced(lines: JournalLine[]): boolean {
  const d = round2(lines.reduce((s, l) => s + l.debit, 0));
  const c = round2(lines.reduce((s, l) => s + l.credit, 0));
  return d === c && d > 0;
}

/* ---------- الإهلاك (IAS 16) ---------- */

export const straightLine = (cost: number, residual: number, lifeYears: number): number =>
  (cost - residual) / lifeYears;

export interface DepRow {
  year: number;
  depreciation: number;
  accumulated: number;
  carrying: number;
}

/** القسط المتناقص: الإهلاك = القيمة الدفترية × المعدل، دون النزول تحت القيمة التخريدية. */
export function decliningBalanceSchedule(
  cost: number,
  residual: number,
  lifeYears: number,
  rate: number
): DepRow[] {
  const rows: DepRow[] = [];
  let carrying = cost;
  let accumulated = 0;
  for (let y = 1; y <= lifeYears; y++) {
    let dep = carrying * rate;
    if (carrying - dep < residual || y === lifeYears) dep = Math.max(0, carrying - residual);
    carrying -= dep;
    accumulated += dep;
    rows.push({ year: y, depreciation: round2(dep), accumulated: round2(accumulated), carrying: round2(carrying) });
  }
  return rows;
}

export function straightLineSchedule(cost: number, residual: number, lifeYears: number): DepRow[] {
  const annual = straightLine(cost, residual, lifeYears);
  const rows: DepRow[] = [];
  for (let y = 1; y <= lifeYears; y++) {
    rows.push({
      year: y,
      depreciation: round2(annual),
      accumulated: round2(annual * y),
      carrying: round2(cost - annual * y),
    });
  }
  return rows;
}

/** ربح (+) أو خسارة (−) الاستبعاد = صافي المتحصلات − القيمة الدفترية */
export const disposalGainLoss = (proceeds: number, carrying: number): number =>
  round2(proceeds - carrying);

/* ---------- المخزون (IAS 2) ---------- */

export interface CostLayer {
  units: number;
  unitCost: number;
}

export interface CostingResult {
  cogs: number;
  endingUnits: number;
  endingValue: number;
}

export function fifo(layers: CostLayer[], unitsSold: number): CostingResult {
  let remainingToSell = unitsSold;
  let cogs = 0;
  let endingUnits = 0;
  let endingValue = 0;
  for (const l of layers) {
    const sold = Math.min(l.units, remainingToSell);
    remainingToSell -= sold;
    cogs += sold * l.unitCost;
    const left = l.units - sold;
    endingUnits += left;
    endingValue += left * l.unitCost;
  }
  return { cogs: round2(cogs), endingUnits, endingValue: round2(endingValue) };
}

/** المتوسط المرجح (فترة دورية): تكلفة الوحدة = إجمالي التكلفة ÷ إجمالي الوحدات */
export function weightedAverage(layers: CostLayer[], unitsSold: number) {
  const totalUnits = layers.reduce((s, l) => s + l.units, 0);
  const totalCost = layers.reduce((s, l) => s + l.units * l.unitCost, 0);
  const unitCost = totalUnits === 0 ? 0 : totalCost / totalUnits;
  return {
    unitCost: round2(unitCost),
    cogs: round2(unitsSold * unitCost),
    endingUnits: totalUnits - unitsSold,
    endingValue: round2((totalUnits - unitsSold) * unitCost),
  };
}

/** الأقل من التكلفة وصافي القيمة القابلة للتحقق: مبلغ التخفيض (≥ 0) */
export const nrvWriteDown = (cost: number, nrv: number): number => round2(Math.max(0, cost - nrv));

/* ---------- الذمم والخسائر الائتمانية المتوقعة (IFRS 9) ---------- */

export interface AgeBucket {
  label: string;
  balance: number;
  /** نسبة الخسارة المئوية */
  ratePct: number;
}

export const eclAllowance = (buckets: AgeBucket[]): number =>
  round2(buckets.reduce((s, b) => s + (b.balance * b.ratePct) / 100, 0));

/* ---------- عقود الإيجار (IFRS 16) ---------- */

/** القيمة الحالية لدفعات سنوية في نهاية كل سنة */
export function presentValueAnnuity(payment: number, ratePct: number, years: number): number {
  const r = ratePct / 100;
  if (r === 0) return round2(payment * years);
  return round2(payment * ((1 - Math.pow(1 + r, -years)) / r));
}

export interface LeaseRow {
  year: number;
  opening: number;
  interest: number;
  payment: number;
  closing: number;
}

export function leaseSchedule(payment: number, ratePct: number, years: number): LeaseRow[] {
  const r = ratePct / 100;
  let opening = presentValueAnnuity(payment, ratePct, years);
  const rows: LeaseRow[] = [];
  for (let y = 1; y <= years; y++) {
    const interest = round2(opening * r);
    const closing = round2(opening + interest - payment);
    rows.push({ year: y, opening, interest, payment, closing });
    opening = closing;
  }
  return rows;
}

/* ---------- الإيراد (IFRS 15) ---------- */

/** تخصيص سعر المعاملة على التزامات الأداء حسب أسعار البيع المستقلة النسبية */
export function allocateTransactionPrice(price: number, standalone: number[]): number[] {
  const total = standalone.reduce((s, v) => s + v, 0);
  return standalone.map((v) => round2((price * v) / total));
}

/* ---------- القوائم المالية والتدفقات النقدية (IAS 1 / IAS 7) ---------- */

export interface IncomeInputs {
  revenue: number;
  cogs: number;
  operatingExpenses: number;
  depreciation: number;
  financeCost: number;
  taxRatePct: number;
}

export function incomeStatement(i: IncomeInputs) {
  const grossProfit = round2(i.revenue - i.cogs);
  const operatingProfit = round2(grossProfit - i.operatingExpenses - i.depreciation);
  const profitBeforeTax = round2(operatingProfit - i.financeCost);
  const tax = round2(Math.max(0, (profitBeforeTax * i.taxRatePct) / 100));
  const netProfit = round2(profitBeforeTax - tax);
  return { grossProfit, operatingProfit, profitBeforeTax, tax, netProfit };
}

export interface CashFlowInputs {
  netProfit: number;
  depreciation: number;
  receivablesOpening: number;
  receivablesClosing: number;
  inventoryOpening: number;
  inventoryClosing: number;
  payablesOpening: number;
  payablesClosing: number;
  capex: number;
  loanProceeds: number;
  drawingsOrDividends: number;
}

/** الطريقة غير المباشرة (IAS 7): الزيادة في الأصول المتداولة تخفض النقد، والزيادة في الالتزامات ترفعه. */
export function cashFlowIndirect(c: CashFlowInputs) {
  const operating = round2(
    c.netProfit +
      c.depreciation -
      (c.receivablesClosing - c.receivablesOpening) -
      (c.inventoryClosing - c.inventoryOpening) +
      (c.payablesClosing - c.payablesOpening)
  );
  const investing = round2(-c.capex);
  const financing = round2(c.loanProceeds - c.drawingsOrDividends);
  return { operating, investing, financing, netChange: round2(operating + investing + financing) };
}

/* ---------- النسب المالية ---------- */

export interface RatioInputs {
  cash: number;
  receivables: number;
  inventory: number;
  currentLiabilities: number;
  totalDebt: number;
  equity: number;
  revenue: number;
  cogs: number;
  netProfit: number;
}

export function ratios(i: RatioInputs) {
  const currentAssets = i.cash + i.receivables + i.inventory;
  return {
    currentRatio: round2(currentAssets / i.currentLiabilities),
    quickRatio: round2((i.cash + i.receivables) / i.currentLiabilities),
    grossMarginPct: round2(((i.revenue - i.cogs) / i.revenue) * 100),
    netMarginPct: round2((i.netProfit / i.revenue) * 100),
    debtToEquity: round2(i.totalDebt / i.equity),
    roePct: round2((i.netProfit / i.equity) * 100),
    inventoryTurnover: round2(i.cogs / i.inventory),
    dso: round2((i.receivables / i.revenue) * 365),
  };
}

/* ---------- التكاليف والتحليل الإداري ---------- */

export function cvp(price: number, variableCost: number, fixedCosts: number) {
  const cmPerUnit = round2(price - variableCost);
  const cmRatioPct = round2((cmPerUnit / price) * 100);
  const breakEvenUnits = round2(fixedCosts / cmPerUnit);
  const breakEvenRevenue = round2(breakEvenUnits * price);
  return { cmPerUnit, cmRatioPct, breakEvenUnits, breakEvenRevenue };
}

export const unitsForTargetProfit = (fixed: number, cmPerUnit: number, target: number): number =>
  round2((fixed + target) / cmPerUnit);

export const marginOfSafetyPct = (actualUnits: number, breakEvenUnits: number): number =>
  round2(((actualUnits - breakEvenUnits) / actualUnits) * 100);
