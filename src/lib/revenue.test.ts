/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { cashRevenue } from "./revenue";

describe("faturamento por recebimento", () => {
  const orders = [{ id: "bolo-novembro", status: "novo", data_entrega: "2026-11-15", valor_total: 200 }];
  const payments = [
    { pedido_id: "bolo-novembro", valor: 100, data: "2026-10-18" },
    { pedido_id: "bolo-novembro", valor: 100, data: "2026-11-15" },
  ];

  test("R$ 100 de entrada de bolo de R$ 200 para novembro contam em outubro", () => {
    expect(cashRevenue(payments, [], orders, d => d.startsWith("2026-10"))).toBe(100);
  });
  test("os R$ 100 restantes recebidos em novembro contam apenas em novembro", () => {
    expect(cashRevenue(payments, [], orders, d => d.startsWith("2026-11"))).toBe(100);
  });
  test("o total do painel soma R$ 200 sem duplicar o valor do pedido", () => {
    expect(cashRevenue(payments, [], orders)).toBe(200);
  });
  test("os R$ 587,50 migrados de novembro mantêm a data acordada de 18/outubro", () => {
    expect(cashRevenue([{ pedido_id: "bolo-novembro", valor: 587.5, data: "2026-10-18" }], [], orders, d => d.startsWith("2026-10"))).toBe(587.5);
  });
  test("recebidos antigos mantêm seu mês histórico e entradas manuais são somadas", () => {
    expect(cashRevenue([{ pedido_id: "antigo", valor: 200, data: "2026-07-12" }], [{ tipo: "entrada", valor: 50, data: "2026-07-01" }], [], d => d.startsWith("2026-07"))).toBe(250);
  });
});