/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { ordersForDeliveryDay, type DeliveryOrder } from "./deliveries";

const base: DeliveryOrder = {
  id: "1",
  nome_cliente: "Ana",
  data_entrega: "2026-12-01",
  hora_entrega: "14:30",
  tipo_entrega: "Entrega",
  status: "novo",
};

describe("ordersForDeliveryDay", () => {
  test("lista somente entregas do dia escolhido", () => {
    const result = ordersForDeliveryDay(
      [
        base,
        { ...base, id: "2", data_entrega: "2026-12-02" },
        { ...base, id: "3", tipo_entrega: "Retirada" },
      ],
      "2026-12-01",
      "entrega",
    );
    expect(result.map((order) => order.id)).toEqual(["1"]);
  });

  test("um pedido editado de retirada para entrega muda de lista", () => {
    const original = { ...base, tipo_entrega: "Retirada" };
    const edited = { ...original, tipo_entrega: "Entrega" };
    expect(ordersForDeliveryDay([original], "2026-12-01", "entrega")).toHaveLength(0);
    expect(ordersForDeliveryDay([edited], "2026-12-01", "entrega")).toHaveLength(1);
  });

  test("o alternador mostra retiradas sem incluir entregas", () => {
    const result = ordersForDeliveryDay(
      [base, { ...base, id: "2", tipo_entrega: "Retirada" }],
      "2026-12-01",
      "retirada",
    );
    expect(result.map((order) => order.id)).toEqual(["2"]);
  });

  test("cancelados não entram na lista operacional", () => {
    expect(
      ordersForDeliveryDay([{ ...base, status: "cancelado" }], "2026-12-01", "entrega"),
    ).toHaveLength(0);
  });

  test("ordena pelo horário e deixa pedidos sem horário por último", () => {
    const result = ordersForDeliveryDay(
      [
        { ...base, id: "sem-horario", hora_entrega: null },
        { ...base, id: "tarde", hora_entrega: "18:00" },
        { ...base, id: "cedo", hora_entrega: "09:15" },
      ],
      "2026-12-01",
      "entrega",
    );
    expect(result.map((order) => order.id)).toEqual(["cedo", "tarde", "sem-horario"]);
  });
});
