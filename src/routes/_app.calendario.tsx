import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { usePedidos, useSetPedidoStatus, type Pedido } from "@/lib/queries";
import { brl, formatDateLong, toISODate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { PedidoModalTrigger } from "@/components/PedidoModal";

export const Route = createFileRoute("/_app/calendario")({
  head: () => ({ meta: [
    { title: "Calendário · Lounitta" },
    { name: "description", content: "Agenda de entregas e encomendas da Lounitta." },
    { property: "og:title", content: "Calendário · Lounitta" },
    { property: "og:description", content: "Agenda de entregas e encomendas da Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: CalendarioPage,
});

type ViewMode = "mes" | "semana" | "ano";

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];
const MESES_CURTO = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const DIAS_SEMANA = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

function parseISODate(iso: string) {
  return new Date(iso + "T00:00:00");
}

function startOfMondayWeek(d: Date) {
  const date = new Date(d);
  const day = date.getDay();
  const diff = (day === 0 ? -6 : 1) - day;
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
}

function CalendarioPage() {
  const { data: pedidos = [], isLoading } = usePedidos();
  const [view, setView] = useState<ViewMode>("mes");
  const [cursor, setCursor] = useState(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  });

  // Index pedidos by date string
  const byDate = useMemo(() => {
    const map = new Map<string, Pedido[]>();
    for (const p of pedidos) {
      if (p.status === "cancelado") continue;
      const list = map.get(p.data_entrega) ?? [];
      list.push(p);
      map.set(p.data_entrega, list);
    }
    return map;
  }, [pedidos]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();

  function navigate(direction: -1 | 1) {
    const d = new Date(cursor);
    if (view === "mes") d.setMonth(d.getMonth() + direction);
    else if (view === "semana") d.setDate(d.getDate() + 7 * direction);
    else d.setFullYear(d.getFullYear() + direction);
    setCursor(d);
  }

  function goToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    setCursor(d);
  }

  const headerLabel = useMemo(() => {
    if (view === "ano") return String(year);
    if (view === "mes") return `${MESES[month]} ${year}`;
    const start = startOfMondayWeek(cursor);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    const sameMonth = start.getMonth() === end.getMonth();
    if (sameMonth) {
      return `${start.getDate()}–${end.getDate()} ${MESES[end.getMonth()]} ${end.getFullYear()}`;
    }
    return `${start.getDate()} ${MESES_CURTO[start.getMonth()]} – ${end.getDate()} ${MESES_CURTO[end.getMonth()]} ${end.getFullYear()}`;
  }, [cursor, view, month, year]);

  return (
    <div className="space-y-6 md:space-y-8 min-w-0">
      <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="label-mono">Agenda</p>
          <h1 className="font-display text-4xl md:text-5xl mt-2">Calendário</h1>
          <p className="mt-3 font-serif text-lg italic text-muted-foreground">
            Suas entregas, organizadas pelo tempo.
          </p>
        </div>

        <div className="grid grid-cols-3 md:flex items-center gap-1 surface-card p-1 w-full md:w-auto">
          {(["semana", "mes", "ano"] as ViewMode[]).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-4 py-2.5 md:py-2 font-mono text-[0.7rem] uppercase tracking-wider transition-colors ${
                view === v
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {v === "semana" ? "Semana" : v === "mes" ? "Mês" : "Ano"}
            </button>
          ))}
        </div>
      </header>

      {/* Navigation bar */}
      <div className="surface-card px-3 py-3 md:px-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="flex items-center justify-between md:justify-start gap-2">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)} className="h-10 w-10 md:h-9 md:w-9" aria-label="Anterior">
              <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => navigate(1)} className="h-10 w-10 md:h-9 md:w-9" aria-label="Próximo">
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </div>
          <h2 className="md:hidden flex-1 min-w-0 text-center font-display text-lg capitalize leading-tight">{headerLabel}</h2>
          <button
            onClick={goToday}
            className="md:ml-2 px-2 py-2 font-mono text-[0.7rem] uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
          >
            Hoje
          </button>
        </div>

        <h2 className="hidden md:block font-display text-2xl capitalize">{headerLabel}</h2>

        <div className="grid grid-cols-[1fr_auto] md:flex items-center gap-2">
          <select
            value={month}
            onChange={(e) => {
              const d = new Date(cursor);
              d.setDate(1);
              d.setMonth(Number(e.target.value));
              setCursor(d);
            }}
            disabled={view === "ano"}
            className="min-w-0 bg-card border border-border px-2 py-2 md:py-1.5 font-serif text-sm disabled:opacity-40"
          >
            {MESES.map((m, i) => (
              <option key={m} value={i}>{m}</option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => {
              const d = new Date(cursor);
              d.setFullYear(Number(e.target.value));
              setCursor(d);
            }}
            className="bg-card border border-border px-2 py-2 md:py-1.5 font-serif text-sm"
          >
            {Array.from({ length: 7 }, (_, i) => year - 3 + i).map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>

      {isLoading ? (
        <p className="font-serif italic text-muted-foreground">carregando…</p>
      ) : view === "mes" ? (
        <MonthView cursor={cursor} byDate={byDate} />
      ) : view === "semana" ? (
        <WeekView cursor={cursor} byDate={byDate} />
      ) : (
        <YearView year={year} byDate={byDate} onPickMonth={(m) => {
          const d = new Date(year, m, 1);
          setCursor(d);
          setView("mes");
        }} />
      )}
    </div>
  );
}

// ============ MONTH VIEW ============
function MonthView({ cursor, byDate }: { cursor: Date; byDate: Map<string, Pedido[]> }) {
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const today = toISODate(new Date());
  const [selected, setSelected] = useState<string>(today);
  const selectedItems = byDate.get(selected) ?? [];

  const cells = useMemo(() => {
    const first = new Date(year, month, 1);
    const start = startOfMondayWeek(first);
    const arr: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, [year, month]);

  return (
    <>
    {/* Mobile: grade compacta + lista do dia selecionado */}
    <div className="md:hidden space-y-4">
      <div className="surface-card overflow-hidden">
        <div className="grid grid-cols-7 border-b border-border">
          {DIAS_SEMANA.map((d) => (
            <div key={d} className="py-2 label-mono text-center !text-[0.6rem]">{d.slice(0, 3)}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d, i) => {
            const iso = toISODate(d);
            const inMonth = d.getMonth() === month;
            const isToday = iso === today;
            const isSel = iso === selected;
            const items = byDate.get(iso) ?? [];
            const pendentes = items.filter((p) => p.status !== "entregue").length;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setSelected(iso)}
                className={`h-14 flex flex-col items-center justify-center gap-1 border-b border-r border-border ${
                  (i + 1) % 7 === 0 ? "border-r-0" : ""
                } ${i >= 35 ? "border-b-0" : ""} ${inMonth ? "bg-background" : "bg-muted/20"} ${
                  isSel ? "bg-foreground text-background" : ""
                }`}
              >
                <span
                  className={`font-mono text-xs ${
                    !isSel && isToday ? "underline underline-offset-4 font-bold" : ""
                  } ${!isSel && !inMonth ? "text-muted-foreground/50" : ""}`}
                >
                  {d.getDate()}
                </span>
                <span className="flex h-1.5 gap-0.5">
                  {items.length > 0 && (
                    <>
                      <span className={`h-1.5 w-1.5 rounded-full ${isSel ? "bg-background" : pendentes > 0 ? "bg-foreground" : "bg-muted-foreground/40"}`} />
                      {items.length > 1 && (
                        <span className={`h-1.5 w-1.5 rounded-full ${isSel ? "bg-background" : pendentes > 1 ? "bg-foreground" : "bg-muted-foreground/40"}`} />
                      )}
                      {items.length > 2 && (
                        <span className={`font-mono text-[0.5rem] leading-none ${isSel ? "text-background" : "text-muted-foreground"}`}>+</span>
                      )}
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="surface-card p-4">
        <div className="flex items-baseline justify-between mb-3">
          <p className="label-mono">{formatDateLong(selected)}</p>
          <span className="font-mono text-[0.65rem] text-muted-foreground">
            {selectedItems.length} {selectedItems.length === 1 ? "pedido" : "pedidos"}
          </span>
        </div>
        {selectedItems.length === 0 ? (
          <p className="font-serif italic text-sm text-muted-foreground">nenhuma entrega neste dia</p>
        ) : (
          <ul className="space-y-3">
            {selectedItems.map((p) => {
              const entregue = p.status === "entregue";
              return (
                <li key={p.id} className="flex items-center gap-3">
                  <PedidoModalTrigger pedidoId={p.id} className="flex-1 min-w-0 block text-left">
                    <p className={`font-serif text-base leading-tight truncate ${entregue ? "line-through text-muted-foreground" : ""}`}>
                      {p.hora_entrega ? `${p.hora_entrega.slice(0, 5)} · ` : ""}{p.nome_produto}
                    </p>
                    <p className="font-mono text-[0.65rem] text-muted-foreground truncate">{p.nome_cliente}</p>
                  </PedidoModalTrigger>
                  <DeliveredCheck pedido={p} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>

    <div className="hidden md:block surface-card overflow-hidden">
      <div className="grid grid-cols-7 border-b border-border">
        {DIAS_SEMANA.map((d) => (
          <div key={d} className="px-3 py-2 label-mono text-center">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((d, i) => {
          const iso = toISODate(d);
          const inMonth = d.getMonth() === month;
          const isToday = iso === today;
          const items = byDate.get(iso) ?? [];
          return (
            <div
              key={i}
              className={`min-h-[110px] border-b border-r border-border p-2 ${
                (i + 1) % 7 === 0 ? "border-r-0" : ""
              } ${i >= 35 ? "border-b-0" : ""} ${
                inMonth ? "bg-background" : "bg-muted/20"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className={`font-mono text-xs ${
                    isToday
                      ? "bg-foreground text-background w-6 h-6 flex items-center justify-center rounded-full"
                      : inMonth
                      ? "text-foreground"
                      : "text-muted-foreground/50"
                  }`}
                >
                  {d.getDate()}
                </span>
                {items.length > 0 && (
                  <span className="font-mono text-[0.6rem] text-muted-foreground">
                    {items.length}
                  </span>
                )}
              </div>
              <div className="space-y-1">
                {items.slice(0, 3).map((p) => {
                  const entregue = p.status === "entregue";
                  return (
                    <div key={p.id} className="flex items-stretch gap-1 group/item">
                      <PedidoModalTrigger
                        pedidoId={p.id}
                        className={`flex-1 block truncate font-serif text-[0.7rem] leading-tight px-1.5 py-0.5 transition-colors text-left ${
                          entregue
                            ? "bg-secondary/40 text-muted-foreground line-through"
                            : "bg-secondary hover:bg-foreground hover:text-background"
                        }`}
                      >
                        {p.hora_entrega ? `${p.hora_entrega.slice(0, 5)} ` : ""}{p.nome_produto}
                      </PedidoModalTrigger>
                      <DeliveredCheck pedido={p} compact />
                    </div>
                  );
                })}
                {items.length > 3 && (
                  <p className="font-mono text-[0.6rem] text-muted-foreground px-1.5">
                    +{items.length - 3}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </>
  );
}

// ============ WEEK VIEW ============
function WeekView({ cursor, byDate }: { cursor: Date; byDate: Map<string, Pedido[]> }) {
  const today = toISODate(new Date());
  const days = useMemo(() => {
    const start = startOfMondayWeek(cursor);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  return (
    <div className="grid gap-3 md:grid-cols-7">
      {days.map((d) => {
        const iso = toISODate(d);
        const items = byDate.get(iso) ?? [];
        const isToday = iso === today;
        const total = items.reduce((s, p) => s + Number(p.valor_total), 0);
        return (
          <div key={iso} className={`surface-card p-4 min-w-0 ${isToday ? "ring-1 ring-foreground" : ""}`}>
            <div className="flex items-baseline justify-between mb-3">
              <div>
                <p className="label-mono">{DIAS_SEMANA[(d.getDay() + 6) % 7]}</p>
                <p className="font-display text-2xl mt-0.5">{d.getDate()}</p>
              </div>
              <span className="font-mono text-[0.65rem] text-muted-foreground">
                {MESES_CURTO[d.getMonth()]}
              </span>
            </div>
            {items.length === 0 ? (
              <p className="font-serif italic text-sm text-muted-foreground">vazio</p>
            ) : (
              <>
                <ul className="space-y-2">
                  {items.map((p) => {
                    const entregue = p.status === "entregue";
                    return (
                      <li key={p.id} className="flex items-start gap-2">
                        <PedidoModalTrigger
                          pedidoId={p.id}
                          className="flex-1 min-w-0 block group text-left"
                        >
                          <p
                            className={`font-serif text-sm leading-tight group-hover:underline truncate ${
                              entregue ? "line-through text-muted-foreground" : ""
                            }`}
                          >
                            {p.hora_entrega ? `${p.hora_entrega.slice(0, 5)} · ` : ""}{p.nome_produto}
                          </p>
                          <p className="font-mono text-[0.65rem] text-muted-foreground truncate">
                            {p.nome_cliente}
                          </p>
                        </PedidoModalTrigger>
                        <DeliveredCheck pedido={p} />
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 pt-3 border-t border-border flex justify-between items-baseline">
                  <span className="font-mono text-[0.6rem] uppercase tracking-wider text-muted-foreground">
                    {items.length} {items.length === 1 ? "pedido" : "pedidos"}
                  </span>
                  <span className="font-display text-sm">{brl(total)}</span>
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ============ YEAR VIEW ============
function YearView({
  year,
  byDate,
  onPickMonth,
}: {
  year: number;
  byDate: Map<string, Pedido[]>;
  onPickMonth: (month: number) => void;
}) {
  const monthsStats = useMemo(() => {
    return Array.from({ length: 12 }, (_, m) => {
      let count = 0;
      let total = 0;
      for (const [iso, list] of byDate.entries()) {
        const d = parseISODate(iso);
        if (d.getFullYear() === year && d.getMonth() === m) {
          count += list.length;
          total += list.reduce((s, p) => s + Number(p.valor_total), 0);
        }
      }
      return { count, total };
    });
  }, [year, byDate]);

  return (
    <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {MESES.map((m, i) => {
        const stats = monthsStats[i];
        return (
          <button
            key={m}
            onClick={() => onPickMonth(i)}
            className="surface-card p-5 text-left hover:bg-secondary/40 transition-colors"
          >
            <p className="label-mono">{MESES_CURTO[i]}</p>
            <h3 className="font-display text-2xl mt-1">{m}</h3>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="font-mono text-xs text-muted-foreground">
                {stats.count} {stats.count === 1 ? "pedido" : "pedidos"}
              </span>
              <span className="font-display text-base">{brl(stats.total)}</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}

// ============ DELIVERED CHECK ============
function DeliveredCheck({ pedido, compact = false }: { pedido: Pedido; compact?: boolean }) {
  const setStatus = useSetPedidoStatus();
  const entregue = pedido.status === "entregue";

  const handleClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = entregue ? "novo" : "entregue";
    try {
      await setStatus.mutateAsync({ id: pedido.id, status: next });
      toast.success(entregue ? "Marcado como pendente" : "Pedido entregue");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar");
    }
  };

  const size = compact ? "h-5 w-5" : "h-6 w-6";
  const icon = compact ? "h-3 w-3" : "h-3.5 w-3.5";

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={setStatus.isPending}
      aria-label={entregue ? "Desmarcar entregue" : "Marcar como entregue"}
      title={entregue ? "Desmarcar entregue" : "Marcar como entregue"}
      className={`shrink-0 ${size} flex items-center justify-center border transition-colors ${
        entregue
          ? "bg-foreground border-foreground text-background"
          : "border-border bg-background text-transparent hover:border-foreground hover:text-muted-foreground"
      } disabled:opacity-50`}
    >
      <Check className={icon} strokeWidth={2.5} />
    </button>
  );
}
