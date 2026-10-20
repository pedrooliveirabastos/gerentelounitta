type Receipt = { valor: number | string; data: string; pedido_id: string | null };
type Order = { id: string; status: string };
type Transaction = { tipo: string; valor: number | string; data: string };

/** Cash receipts are assigned to their payment date, never the delivery date. */
export function cashRevenue(
  payments: readonly Receipt[],
  transactions: readonly Transaction[],
  orders: readonly Order[],
  inRange: (date: string) => boolean = () => true,
): number {
  const cancelled = new Set(orders.filter((p) => p.status === "cancelado").map((p) => p.id));
  const receipts = payments
    .filter((p) => inRange(p.data) && (!p.pedido_id || !cancelled.has(p.pedido_id)))
    .reduce((sum, p) => sum + Number(p.valor), 0);
  const extras = transactions
    .filter((t) => t.tipo === "entrada" && inRange(t.data))
    .reduce((sum, t) => sum + Number(t.valor), 0);
  return Math.round((receipts + extras) * 100) / 100;
}