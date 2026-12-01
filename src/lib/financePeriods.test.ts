/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { financeRange, financeYears } from "./financePeriods";

describe("períodos de Finanças", () => {
  test("oferece todos os anos do histórico e também o ano seguinte", () => {
    expect(financeYears(["2024-03-10", "2026-11-30"], 2026)).toEqual([2027, 2026, 2025, 2024]);
  });

  test("permite consultar um mês passado com seus limites completos", () => {
    expect(financeRange("mes", 2025, 4)).toEqual({ start: "2025-05-01", end: "2025-05-31" });
  });

  test("permite consultar janeiro do ano seguinte", () => {
    expect(financeRange("mes", 2027, 0)).toEqual({ start: "2027-01-01", end: "2027-01-31" });
  });

  test("o filtro anual cobre todo o ano selecionado", () => {
    expect(financeRange("ano", 2027, 0)).toEqual({ start: "2027-01-01", end: "2027-12-31" });
  });
});
