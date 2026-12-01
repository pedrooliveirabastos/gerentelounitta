export type FinancePeriod = "mes" | "ano" | "tudo";

export type FinanceRange = { start: string; end: string } | null;

/** Includes every year in the history, the current year and the next year. */
export function financeYears(
  dates: readonly string[],
  referenceYear = new Date().getFullYear(),
): number[] {
  const recordedYears = dates
    .map((date) => Number(date.slice(0, 4)))
    .filter((year) => Number.isInteger(year) && year >= 1900 && year <= 9999);
  const firstYear = Math.min(referenceYear, ...recordedYears);
  const lastYear = Math.max(referenceYear + 1, ...recordedYears);

  return Array.from({ length: lastYear - firstYear + 1 }, (_, index) => lastYear - index);
}

/** Returns inclusive ISO date bounds; null means the unfiltered "Tudo" period. */
export function financeRange(period: FinancePeriod, year: number, month: number): FinanceRange {
  if (period === "tudo") return null;
  if (period === "ano") return { start: `${year}-01-01`, end: `${year}-12-31` };

  const start = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  const end = new Date(Date.UTC(year, month + 1, 0)).toISOString().slice(0, 10);
  return { start, end };
}
