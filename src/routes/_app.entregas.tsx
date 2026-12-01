import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Clock3, MapPin, Truck } from "lucide-react";
import { usePedidos } from "@/lib/queries";
import { ordersForDeliveryDay, type DeliveryMode } from "@/lib/deliveries";
import { formatDateLong, toISODate } from "@/lib/format";
import { PedidoModalTrigger } from "@/components/PedidoModal";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_app/entregas")({
  head: () => ({
    meta: [
      { title: "Entregas · Lounitta" },
      { name: "description", content: "Roteiro diário de entregas e retiradas dos pedidos da Lounitta." },
      { property: "og:title", content: "Entregas · Lounitta" },
      { property: "og:description", content: "Roteiro diário de entregas e retiradas dos pedidos da Lounitta." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EntregasPage,
});

function shiftDay(date: string, amount: number) {
  const next = new Date(`${date}T12:00:00`);
  next.setDate(next.getDate() + amount);
  return toISODate(next);
}

function EntregasPage() {
  const { data: pedidos = [], isLoading, isError } = usePedidos();
  const [selectedDate, setSelectedDate] = useState(() => toISODate(new Date()));
  const [mode, setMode] = useState<DeliveryMode>("entrega");

  const orders = useMemo(
    () => ordersForDeliveryDay(pedidos, selectedDate, mode),
    [pedidos, selectedDate, mode],
  );
  const isPickup = mode === "retirada";
  const modeLabel = isPickup ? "retiradas" : "entregas";

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="label-mono">Logística</p>
          <h1 className="font-display text-4xl md:text-5xl mt-2">Entregas</h1>
          <p className="mt-3 font-serif text-lg italic text-muted-foreground">
            O roteiro do dia, endereço por endereço.
          </p>
        </div>
        <div className="flex items-center gap-3 surface-card px-4 py-3">
          <Switch
            id="mostrar-retiradas"
            checked={isPickup}
            onCheckedChange={(checked) => setMode(checked ? "retirada" : "entrega")}
          />
          <Label htmlFor="mostrar-retiradas" className="cursor-pointer font-mono text-[0.7rem] uppercase tracking-[0.14em]">
            Mostrar retiradas
          </Label>
        </div>
      </header>

      <section className="surface-card p-4 space-y-4" aria-label="Filtro de entregas por dia">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={() => setSelectedDate((date) => shiftDay(date, -1))}
              aria-label="Dia anterior"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </Button>
            <Input
              type="date"
              aria-label="Filtrar por dia"
              value={selectedDate}
              onChange={(event) => {
                if (event.target.value) setSelectedDate(event.target.value);
              }}
              className="h-10 w-auto bg-card font-mono text-sm"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={() => setSelectedDate((date) => shiftDay(date, 1))}
              aria-label="Próximo dia"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </Button>
            <button
              type="button"
              onClick={() => setSelectedDate(toISODate(new Date()))}
              className="px-2 font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground transition-colors"
            >
              Hoje
            </button>
          </div>
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground">
            {orders.length} {orders.length === 1 ? "pedido" : "pedidos"}
          </p>
        </div>
        <div className="border-t border-border pt-3">
          <p className="font-display text-2xl capitalize">{formatDateLong(selectedDate)}</p>
          <p className="mt-1 font-serif text-sm text-muted-foreground">
            {isPickup ? "Pedidos que serão retirados" : "Pedidos que serão levados até o cliente"}
          </p>
        </div>
      </section>

      {isLoading ? (
        <p className="font-serif italic text-muted-foreground">carregando…</p>
      ) : isError ? (
        <div className="surface-card p-10 text-center">
          <p className="font-serif text-base text-destructive">Não foi possível carregar os pedidos.</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <Truck className="mx-auto h-6 w-6 text-muted-foreground" strokeWidth={1.25} />
          <h2 className="mt-4 font-display text-2xl">Nenhuma {isPickup ? "retirada" : "entrega"} neste dia</h2>
          <p className="mt-2 font-serif text-base text-muted-foreground">
            Escolha outra data{isPickup ? " ou desative o alternador para ver entregas" : " ou ative o alternador para ver retiradas"}.
          </p>
        </div>
      ) : (
        <ul className="surface-card divide-y divide-border" aria-label={`Pedidos para ${modeLabel}`}>
          {orders.map((pedido) => (
            <li key={pedido.id}>
              <PedidoModalTrigger
                pedidoId={pedido.id}
                className="w-full flex items-start gap-4 px-5 py-5 text-left hover:bg-secondary/40 transition-colors"
              >
                <div className="flex w-20 shrink-0 items-center gap-2 pt-0.5 text-muted-foreground">
                  <Clock3 className="h-4 w-4 shrink-0" strokeWidth={1.5} />
                  <span className="font-mono text-sm text-foreground">
                    {pedido.hora_entrega?.slice(0, 5) ?? "—"}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h2 className="font-display text-xl">{pedido.nome_cliente}</h2>
                    {pedido.status === "entregue" && (
                      <span className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">
                        Concluído
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate font-serif text-sm text-muted-foreground">
                    {pedido.nome_produto}
                  </p>
                  <div className="mt-3 flex items-start gap-2 text-muted-foreground">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.5} />
                    <p className="font-serif text-base leading-snug text-foreground">
                      {isPickup
                        ? "Pedido para retirada"
                        : pedido.endereco_entrega?.trim() || "Endereço não informado"}
                    </p>
                  </div>
                </div>
              </PedidoModalTrigger>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
