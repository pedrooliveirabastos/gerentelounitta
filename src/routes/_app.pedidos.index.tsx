import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { usePedidos } from "@/lib/queries";
import { brl, formatDate } from "@/lib/format";
import { Plus, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/pedidos/")({
  head: () => ({ meta: [{ title: "Pedidos · Lounitta" }] }),
  component: PedidosListPage,
});

const STATUS_LABEL: Record<string, string> = {
  novo: "Novo",
  producao: "Produção",
  pronto: "Pronto",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

const PAGAMENTO_LABEL: Record<string, string> = {
  pendente: "Pendente",
  parcial: "Parcial",
  pago: "Pago",
};

function PedidosListPage() {
  const { data: pedidos = [], isLoading } = usePedidos();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"todos" | "ativos" | "cancelados">("ativos");

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return pedidos.filter((p) => {
      if (filter === "ativos" && p.status === "cancelado") return false;
      if (filter === "cancelados" && p.status !== "cancelado") return false;
      if (!term) return true;
      return (
        p.nome_cliente.toLowerCase().includes(term) ||
        p.nome_produto.toLowerCase().includes(term) ||
        (p.telefone_cliente ?? "").toLowerCase().includes(term)
      );
    });
  }, [pedidos, q, filter]);

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-mono">Encomendas</p>
          <h1 className="font-display text-4xl md:text-5xl mt-2">Pedidos</h1>
        </div>
        <Link
          to="/pedidos/novo"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-mono uppercase tracking-[0.18em] text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          Novo pedido
        </Link>
      </header>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por cliente, produto ou telefone…"
            className="pl-9 bg-card font-serif text-base h-11"
          />
        </div>
        <div className="flex gap-1 p-1 bg-secondary rounded-md">
          {(["ativos", "todos", "cancelados"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-3 py-1.5 text-[0.7rem] font-mono uppercase tracking-[0.14em] rounded-sm transition-colors",
                filter === f ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {f === "ativos" ? "Ativos" : f === "todos" ? "Todos" : "Cancelados"}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <p className="font-serif italic text-muted-foreground">carregando…</p>
      ) : list.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <p className="label-mono">vazio</p>
          <h3 className="mt-3 font-display text-2xl">Nada por aqui</h3>
          <p className="mt-2 font-serif text-base text-muted-foreground">
            {q ? "Ajuste a busca ou os filtros." : "Crie sua primeira encomenda."}
          </p>
        </div>
      ) : (
        <ul className="surface-card divide-y divide-border">
          {list.map((p) => {
            const restante = Math.max(0, Number(p.valor_total) - Number(p.valor_recebido));
            return (
              <li key={p.id}>
                <Link
                  to="/pedidos/$id"
                  params={{ id: p.id }}
                  className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-secondary/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-lg truncate">{p.nome_produto}</p>
                    <p className="font-serif text-base text-muted-foreground truncate">
                      {p.nome_cliente}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <Badge tone={p.status === "cancelado" ? "muted" : "ink"}>
                        {STATUS_LABEL[p.status] ?? p.status}
                      </Badge>
                      <Badge
                        tone={
                          p.status_pagamento === "pago"
                            ? "accent"
                            : p.status_pagamento === "parcial"
                              ? "muted"
                              : "warn"
                        }
                      >
                        {PAGAMENTO_LABEL[p.status_pagamento] ?? p.status_pagamento}
                      </Badge>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                      {formatDate(p.data_entrega)}
                      {p.hora_entrega ? ` · ${p.hora_entrega.slice(0, 5)}` : ""}
                    </p>
                    <p className="font-display text-base mt-1">{brl(p.valor_total)}</p>
                    {restante > 0 && p.status !== "cancelado" ? (
                      <p className="font-mono text-[0.65rem] uppercase tracking-wider text-muted-foreground mt-0.5">
                        falta {brl(restante)}
                      </p>
                    ) : null}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Badge({ children, tone }: { children: React.ReactNode; tone: "ink" | "accent" | "muted" | "warn" }) {
  const cls = {
    ink: "bg-primary/10 text-foreground border-primary/20",
    accent: "bg-accent/30 text-foreground border-accent/40",
    muted: "bg-muted text-muted-foreground border-border",
    warn: "bg-destructive/10 text-destructive border-destructive/20",
  }[tone];
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-sm border text-[0.65rem] font-mono uppercase tracking-wider", cls)}>
      {children}
    </span>
  );
}
