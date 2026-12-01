export type DeliveryMode = "entrega" | "retirada";

export interface DeliveryOrder {
  id: string;
  nome_cliente: string;
  data_entrega: string;
  hora_entrega: string | null;
  tipo_entrega: string | null;
  status: string;
}

/** Uses the order's current delivery type, so edits move it between lists immediately. */
export function ordersForDeliveryDay<T extends DeliveryOrder>(
  orders: readonly T[],
  date: string,
  mode: DeliveryMode,
): T[] {
  return orders
    .filter(
      (order) =>
        order.status !== "cancelado" &&
        order.data_entrega === date &&
        order.tipo_entrega?.trim().toLowerCase() === mode,
    )
    .sort((a, b) => {
      const byTime = (a.hora_entrega ?? "99:99").localeCompare(b.hora_entrega ?? "99:99");
      return byTime || a.nome_cliente.localeCompare(b.nome_cliente, "pt-BR");
    });
}
