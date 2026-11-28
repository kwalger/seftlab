import { getAccountById, getAccountNameAr } from './chart-of-accounts';
import type {
  JournalEntry,
  JournalEntryType,
  JournalEntryValidation,
  JournalLine,
  LedgerSideRow,
  TAccountBalancing,
  TAccountLedger,
  TrialBalanceReport,
  TrialBalanceRow,
} from './types';

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(value: number): string {
  const rounded = roundMoney(value);
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export function createEmptyLine(
  overrides?: Partial<Omit<JournalLine, 'id'>>
): JournalLine {
  const uid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  return {
    id: `line-${uid}`,
    accountId: overrides?.accountId ?? '',
    debit: overrides?.debit ?? 0,
    credit: overrides?.credit ?? 0,
  };
}

export function formatAcademicEntryLines(
  lines: Array<{ accountId: string; debit: number; credit: number }>
): string[] {
  const debitLines = lines.filter((l) => roundMoney(l.debit) > 0);
  const creditLines = lines.filter((l) => roundMoney(l.credit) > 0);
  const out: string[] = [];

  if (debitLines.length === 1) {
    const line = debitLines[0];
    out.push(
      `من حـ/ ${getAccountNameAr(line.accountId)} (${formatMoney(line.debit)})`
    );
  } else if (debitLines.length > 1) {
    out.push('من مذكورين:');
    for (const line of debitLines) {
      out.push(
        `  حـ/ ${getAccountNameAr(line.accountId)} (${formatMoney(line.debit)})`
      );
    }
  }

  if (creditLines.length === 1) {
    const line = creditLines[0];
    out.push(
      `  إلى حـ/ ${getAccountNameAr(line.accountId)} (${formatMoney(line.credit)})`
    );
  } else if (creditLines.length > 1) {
    out.push('  إلى مذكورين:');
    for (const line of creditLines) {
      out.push(
        `    حـ/ ${getAccountNameAr(line.accountId)} (${formatMoney(line.credit)})`
      );
    }
  }

  return out;
}

export function validateJournalEntry(
  entry: JournalEntry
): JournalEntryValidation {
  let totalDebit = 0;
  let totalCredit = 0;
  let debitCount = 0;
  let creditCount = 0;
  let hasEmptyAccount = false;
  let hasDualSidedLine = false;
  let hasZeroOnlyLines = false;

  for (const line of entry.lines) {
    const debit = Math.max(0, roundMoney(line.debit));
    const credit = Math.max(0, roundMoney(line.credit));

    if (debit > 0 && credit > 0) {
      hasDualSidedLine = true;
    }
    if (debit === 0 && credit === 0) {
      hasZeroOnlyLines = true;
    }
    if (!line.accountId || !getAccountById(line.accountId)) {
      hasEmptyAccount = true;
    }

    if (debit > 0) {
      debitCount += 1;
      totalDebit = roundMoney(totalDebit + debit);
    }
    if (credit > 0) {
      creditCount += 1;
      totalCredit = roundMoney(totalCredit + credit);
    }
  }

  const difference = roundMoney(Math.abs(totalDebit - totalCredit));
  const hasBothSides = debitCount > 0 && creditCount > 0;
  const isBalanced = hasBothSides && totalDebit > 0 && difference === 0;
  const resolvedType: JournalEntryType =
    debitCount > 1 || creditCount > 1 ? 'compound' : 'simple';

  const errors: string[] = [];
  if (entry.lines.length < 2) {
    errors.push('يجب أن يحتوي القيد على سطرين على الأقل (طرف مدين وطرف دائن).');
  }
  if (hasDualSidedLine) {
    errors.push('لا يجوز إدخال مبلغ في خانتي المدين والدائن للسطر نفسه.');
  }
  if (hasEmptyAccount) {
    errors.push('يرجى اختيار اسم الحساب من شجرة الحسابات لكل سطر.');
  }
  if (hasZeroOnlyLines) {
    errors.push(
      'توجد أسطر بمبلغ صفر؛ أدخل قيمة موجبة في الطرف المطلوب أو احذف السطر.'
    );
  }
  if (!hasBothSides) {
    errors.push('يجب أن يتضمن القيد طرفاً مديناً (من حـ/) وطرفاً دائناً (إلى حـ/).');
  } else if (difference > 0) {
    errors.push(
      `القيد غير متزن: مجموع المدين (${formatMoney(totalDebit)}) ≠ مجموع الدائن (${formatMoney(totalCredit)}) — الفرق: ${formatMoney(difference)}.`
    );
  }

  return {
    isValid: errors.length === 0 && isBalanced,
    isBalanced,
    hasEmptyAccount,
    hasDualSidedLine,
    hasZeroOnlyLines,
    hasBothSides,
    totalDebit,
    totalCredit,
    difference,
    resolvedType,
    errors,
    academicLines: formatAcademicEntryLines(entry.lines),
  };
}

function buildBalancing(
  debitTotalRaw: number,
  creditTotalRaw: number
): TAccountBalancing {
  const debitTotal = roundMoney(debitTotalRaw);
  const creditTotal = roundMoney(creditTotalRaw);
  const grandTotal = roundMoney(Math.max(debitTotal, creditTotal));

  if (debitTotal > creditTotal) {
    const diff = roundMoney(debitTotal - creditTotal);
    return {
      debitTotal,
      creditTotal,
      grandTotal,
      carriedBalanceAmount: diff,
      carriedBalanceSide: 'credit',
      broughtBalanceAmount: diff,
      broughtBalanceSide: 'debit',
      balanceType: 'رصيد مدين',
    };
  }

  if (creditTotal > debitTotal) {
    const diff = roundMoney(creditTotal - debitTotal);
    return {
      debitTotal,
      creditTotal,
      grandTotal,
      carriedBalanceAmount: diff,
      carriedBalanceSide: 'debit',
      broughtBalanceAmount: diff,
      broughtBalanceSide: 'credit',
      balanceType: 'رصيد دائن',
    };
  }

  return {
    debitTotal,
    creditTotal,
    grandTotal,
    carriedBalanceAmount: 0,
    carriedBalanceSide: 'none',
    broughtBalanceAmount: 0,
    broughtBalanceSide: 'none',
    balanceType: 'حساب مقفل',
  };
}

export function postEntriesToTAccounts(
  entries: JournalEntry[]
): TAccountLedger[] {
  const accountBuckets = new Map<
    string,
    { debitRows: LedgerSideRow[]; creditRows: LedgerSideRow[] }
  >();

  const ensureBucket = (accountId: string) => {
    let bucket = accountBuckets.get(accountId);
    if (!bucket) {
      bucket = { debitRows: [], creditRows: [] };
      accountBuckets.set(accountId, bucket);
    }
    return bucket;
  };

  for (const entry of entries) {
    if (!entry.posted) continue;
    const validation = validateJournalEntry(entry);
    if (!validation.isValid) continue;

    const debitLines = entry.lines.filter((l) => roundMoney(l.debit) > 0);
    const creditLines = entry.lines.filter((l) => roundMoney(l.credit) > 0);

    const counterLabelForDebit =
      creditLines.length > 1
        ? 'إلى مذكورين'
        : `إلى حـ/ ${getAccountNameAr(creditLines[0]?.accountId ?? '')}`;

    const counterLabelForCredit =
      debitLines.length > 1
        ? 'من مذكورين'
        : `من حـ/ ${getAccountNameAr(debitLines[0]?.accountId ?? '')}`;

    for (const dLine of debitLines) {
      const bucket = ensureBucket(dLine.accountId);
      bucket.debitRows.push({
        id: `${entry.id}-${dLine.id}-d`,
        entryId: entry.id,
        date: entry.date,
        amount: roundMoney(dLine.debit),
        counterLabel: counterLabelForDebit,
        description: entry.description,
      });
    }

    for (const cLine of creditLines) {
      const bucket = ensureBucket(cLine.accountId);
      bucket.creditRows.push({
        id: `${entry.id}-${cLine.id}-c`,
        entryId: entry.id,
        date: entry.date,
        amount: roundMoney(cLine.credit),
        counterLabel: counterLabelForCredit,
        description: entry.description,
      });
    }
  }

  const ledgers: TAccountLedger[] = [];

  for (const [accountId, bucket] of accountBuckets.entries()) {
    const account = getAccountById(accountId);
    if (!account) continue;

    const debitTotal = bucket.debitRows.reduce((s, r) => s + r.amount, 0);
    const creditTotal = bucket.creditRows.reduce((s, r) => s + r.amount, 0);

    ledgers.push({
      account,
      debitRows: bucket.debitRows,
      creditRows: bucket.creditRows,
      balancing: buildBalancing(debitTotal, creditTotal),
    });
  }

  ledgers.sort((a, b) => a.account.code.localeCompare(b.account.code, 'en'));
  return ledgers;
}

export function generateTrialBalance(
  ledgers: TAccountLedger[],
  entries: JournalEntry[] = []
): TrialBalanceReport {
  const rows: TrialBalanceRow[] = ledgers.map((ledger) => {
    const debitBalance =
      ledger.balancing.broughtBalanceSide === 'debit'
        ? ledger.balancing.broughtBalanceAmount
        : 0;
    const creditBalance =
      ledger.balancing.broughtBalanceSide === 'credit'
        ? ledger.balancing.broughtBalanceAmount
        : 0;

    return {
      accountId: ledger.account.id,
      accountCode: ledger.account.code,
      accountNameAr: ledger.account.nameAr,
      category: ledger.account.category,
      totalDebit: ledger.balancing.debitTotal,
      totalCredit: ledger.balancing.creditTotal,
      debitBalance,
      creditBalance,
    };
  });

  const sumTotalDebit = roundMoney(
    rows.reduce((sum, r) => sum + r.totalDebit, 0)
  );
  const sumTotalCredit = roundMoney(
    rows.reduce((sum, r) => sum + r.totalCredit, 0)
  );
  const sumDebitBalance = roundMoney(
    rows.reduce((sum, r) => sum + r.debitBalance, 0)
  );
  const sumCreditBalance = roundMoney(
    rows.reduce((sum, r) => sum + r.creditBalance, 0)
  );

  const postedEntriesCount = entries.filter(
    (e) => e.posted && validateJournalEntry(e).isValid
  ).length;
  const unpostedEntriesCount = entries.filter((e) => !e.posted).length;

  return {
    rows,
    sumTotalDebit,
    sumTotalCredit,
    sumDebitBalance,
    sumCreditBalance,
    isTotalsBalanced:
      rows.length > 0 && sumTotalDebit > 0 && sumTotalDebit === sumTotalCredit,
    isBalancesBalanced:
      rows.length > 0 && sumDebitBalance === sumCreditBalance,
    postedEntriesCount,
    unpostedEntriesCount,
  };
}
