import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { usePedidos } from "@/lib/queries";
import { brl, formatDate } from "@/lib/format";
import { Plus, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { PedidoModalTrigger } from "@/components/PedidoModal";

export const Route = createFileRoute("/_app/pedidos/")({
  head: () => ({ meta: [
    { title: "Pedidos · Lounitta" },
    { name: "description", content: "Pedidos, entregas e pagamentos da Lounitta." },
    { property: "og:title", content: "Pedidos · Lounitta" },
    { property: "og:description", content: "Pedidos, entregas e pagamentos da Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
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

const MESES_PT = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function PedidosListPage() {
  const { data: pedidos = [], isLoading } = usePedidos();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [pagamentoFilter, setPagamentoFilter] = useState<string>("todos");
  const [periodoFilter, setPeriodoFilter] = useState<string>("todos");
  const [mesFilter, setMesFilter] = useState<string>("todos"); // formato YYYY-MM

  // Lista de meses disponíveis (com base nos pedidos)
  const mesesDisponiveis = useMemo(() => {
    const set = new Set<string>();
    for (const p of pedidos) {
      const [y, m] = p.data_entrega.split("-");
      set.add(`${y}-${m}`);
    }
    return Array.from(set).sort().reverse();
  }, [pedidos]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    return pedidos.filter((p) => {
      // Status
      if (statusFilter === "ativos" && (p.status === "cancelado" || p.status === "entregue")) return false;
      if (statusFilter !== "ativos" && statusFilter !== "todos" && p.status !== statusFilter) return false;

      // Pagamento
      if (pagamentoFilter !== "todos" && p.status_pagamento !== pagamentoFilter) return false;

      // Mês específico
      if (mesFilter !== "todos") {
        if (!p.data_entrega.startsWith(mesFilter)) return false;
      }

      // Período (data_entrega)
      if (periodoFilter !== "todos") {
        const entrega = new Date(p.data_entrega + "T00:00:00");
        if (periodoFilter === "hoje") {
          if (entrega.getTime() !== hoje.getTime()) return false;
        } else if (periodoFilter === "semana") {
          const inicio = new Date(hoje);
          const dow = hoje.getDay();
          const diff = dow === 0 ? -6 : 1 - dow;
          inicio.setDate(hoje.getDate() + diff);
          const fim = new Date(inicio);
          fim.setDate(inicio.getDate() + 6);
          if (entrega < inicio || entrega > fim) return false;
        } else if (periodoFilter === "mes") {
          if (entrega.getMonth() !== hoje.getMonth() || entrega.getFullYear() !== hoje.getFullYear()) return false;
        } else if (periodoFilter === "atrasados") {
          if (entrega >= hoje || p.status === "entregue" || p.status === "cancelado") return false;
        } else if (periodoFilter === "futuros") {
          if (entrega <= hoje) return false;
        }
      }

      if (!term) return true;
      return (
        p.nome_cliente.toLowerCase().includes(term) ||
        p.nome_produto.toLowerCase().includes(term) ||
        (p.telefone_cliente ?? "").toLowerCase().includes(term)
      );
    });
  }, [pedidos, q, statusFilter, pagamentoFilter, periodoFilter, mesFilter]);

  const kpi = useMemo(() => {
    let total = 0;
    let recebido = 0;
    for (const p of list) {
      if (p.status === "cancelado") continue;
      total += Number(p.valor_total);
      recebido += Number(p.valor_recebido);
    }
    return { count: list.length, total, recebido, falta: Math.max(0, total - recebido) };
  }, [list]);

  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);
  useEffect(() => {
    setPage(1);
  }, [q, statusFilter, pagamentoFilter, periodoFilter, mesFilter]);
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const pageSafe = Math.min(page, totalPages);
  const pageItems = list.slice((pageSafe - 1) * PAGE_SIZE, pageSafe * PAGE_SIZE);

  const hasActiveFilters =
    statusFilter !== "todos" || pagamentoFilter !== "todos" || periodoFilter !== "todos" || mesFilter !== "todos";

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

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KpiCard label="Pedidos" value={String(kpi.count)} />
        <KpiCard label="Total" value={brl(kpi.total)} />
        <KpiCard label="Recebido" value={brl(kpi.recebido)} />
        <KpiCard label="A receber" value={brl(kpi.falta)} />
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por cliente, produto ou telefone…"
            className="pl-9 bg-card font-serif text-base h-11"
          />
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <FilterSelect
            label="Status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "ativos", label: "Ativos" },
              { value: "todos", label: "Todos" },
              { value: "novo", label: "Novo" },
              { value: "producao", label: "Produção" },
              { value: "pronto", label: "Pronto" },
              { value: "entregue", label: "Entregue" },
              { value: "cancelado", label: "Cancelado" },
            ]}
          />
          <FilterSelect
            label="Pagamento"
            value={pagamentoFilter}
            onChange={setPagamentoFilter}
            options={[
              { value: "todos", label: "Todos" },
              { value: "pendente", label: "Pendente" },
              { value: "parcial", label: "Parcial" },
              { value: "pago", label: "Pago" },
            ]}
          />
          <FilterSelect
            label="Período"
            value={periodoFilter}
            onChange={setPeriodoFilter}
            options={[
              { value: "todos", label: "Todos" },
              { value: "hoje", label: "Hoje" },
              { value: "semana", label: "Esta semana" },
              { value: "mes", label: "Este mês" },
              { value: "atrasados", label: "Atrasados" },
              { value: "futuros", label: "Futuros" },
            ]}
          />
          <FilterSelect
            label="Mês"
            value={mesFilter}
            onChange={setMesFilter}
            options={[
              { value: "todos", label: "Todos" },
              ...mesesDisponiveis.map((ym) => {
                const [y, m] = ym.split("-");
                return { value: ym, label: `${MESES_PT[Number(m) - 1]}/${y.slice(2)}` };
              }),
            ]}
          />
          {hasActiveFilters ? (
            <button
              onClick={() => {
                setStatusFilter("todos");
                setPagamentoFilter("todos");
                setPeriodoFilter("todos");
                setMesFilter("todos");
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[0.65rem] font-mono uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-3 w-3" strokeWidth={1.5} />
              Limpar
            </button>
          ) : null}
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
        <>
        <ul className="surface-card divide-y divide-border">
          {pageItems.map((p) => {
            const restante = Math.max(0, Number(p.valor_total) - Number(p.valor_recebido));
            return (
              <li key={p.id}>
                <PedidoModalTrigger
                  pedidoId={p.id}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 hover:bg-secondary/40 transition-colors text-left"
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
                </PedidoModalTrigger>
              </li>
            );
          })}
        </ul>
        <Pager page={pageSafe} totalPages={totalPages} total={list.length} onChange={setPage} />
        </>
      )}
    </div>
  );
}

function Pager({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onChange: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 pt-1">
      <p className="font-mono text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
        Página {page} de {totalPages} · {total} no total
      </p>
      <div className="flex gap-2">
        <button
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="rounded-md border border-border px-3 py-1.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] disabled:opacity-40 hover:bg-secondary/40 transition-colors"
        >
          Anterior
        </button>
        <button
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="rounded-md border border-border px-3 py-1.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] disabled:opacity-40 hover:bg-secondary/40 transition-colors"
        >
          Próxima
        </button>
      </div>
    </div>
  );
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface-card px-4 py-3">
      <p className="label-mono">{label}</p>
      <p className="font-display text-2xl mt-1 truncate">{value}</p>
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

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  const current = options.find((o) => o.value === value)?.label ?? "";
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-auto min-w-[160px] gap-2 bg-card font-mono text-[0.7rem] uppercase tracking-[0.14em]">
        <span className="text-muted-foreground">{label}:</span>
        <span className="text-foreground">{current}</span>
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="font-serif">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
