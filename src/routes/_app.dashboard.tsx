import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { brl, endOfMonth, endOfWeek, formatDateLong, startOfMonth, startOfWeek, toISODate } from "@/lib/format";
import { CalendarDays, Coins, Hourglass, Sparkles } from "lucide-react";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [{ title: "Resumo · Lounitta" }] }),
  component: DashboardPage,
});

interface PedidoRow {
  id: string;
  nome_cliente: string;
  nome_produto: string;
  data_entrega: string;
  hora_entrega: string | null;
  valor_total: number;
  valor_recebido: number;
  valor_custo: number;
  status: string;
}

function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [weekOrders, setWeekOrders] = useState<PedidoRow[]>([]);
  const [monthOrders, setMonthOrders] = useState<PedidoRow[]>([]);
  const [allActive, setAllActive] = useState<PedidoRow[]>([]);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      setLoading(true);
      const ws = toISODate(startOfWeek());
      const we = toISODate(endOfWeek());
      const ms = toISODate(startOfMonth());
      const me = toISODate(endOfMonth());

      const [wk, mo, all] = await Promise.all([
        supabase
          .from("pedidos")
          .select("id, nome_cliente, nome_produto, data_entrega, hora_entrega, valor_total, valor_recebido, valor_custo, status")
          .gte("data_entrega", ws)
          .lte("data_entrega", we)
          .neq("status", "cancelado")
          .order("data_entrega", { ascending: true })
          .order("hora_entrega", { ascending: true, nullsFirst: true }),
        supabase
          .from("pedidos")
          .select("id, nome_cliente, nome_produto, data_entrega, hora_entrega, valor_total, valor_recebido, valor_custo, status")
          .gte("data_entrega", ms)
          .lte("data_entrega", me)
          .neq("status", "cancelado"),
        supabase
          .from("pedidos")
          .select("id, nome_cliente, nome_produto, data_entrega, hora_entrega, valor_total, valor_recebido, valor_custo, status")
          .neq("status", "cancelado"),
      ]);

      setWeekOrders((wk.data ?? []) as PedidoRow[]);
      setMonthOrders((mo.data ?? []) as PedidoRow[]);
      setAllActive((all.data ?? []) as PedidoRow[]);
      setLoading(false);
    };
    load();
  }, [user]);

  const today = toISODate(new Date());
  const next = [...allActive]
    .filter((p) => p.data_entrega >= today)
    .sort((a, b) => (a.data_entrega + (a.hora_entrega ?? "")).localeCompare(b.data_entrega + (b.hora_entrega ?? "")))[0];

  const totalReceber = allActive.reduce(
    (s, p) => s + Math.max(0, Number(p.valor_total) - Number(p.valor_recebido)),
    0,
  );

  const lucroMes = monthOrders.reduce(
    (s, p) => s + (Number(p.valor_total) - Number(p.valor_custo)),
    0,
  );

  return (
    <div className="space-y-10">
      <header>
        <p className="label-mono">Painel</p>
        <h1 className="font-display text-4xl md:text-5xl mt-2">Boa, hoje é dia de criar.</h1>
        <p className="mt-3 font-serif text-lg text-muted-foreground italic">
          {formatDateLong(new Date())}
        </p>
      </header>

      {/* Stats */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<CalendarDays className="h-4 w-4" strokeWidth={1.5} />}
          label="Pedidos da semana"
          value={loading ? "…" : String(weekOrders.length)}
        />
        <StatCard
          icon={<Sparkles className="h-4 w-4" strokeWidth={1.5} />}
          label="Próximo pedido"
          value={loading ? "…" : next ? formatDateLong(next.data_entrega) : "—"}
          hint={next?.nome_produto}
        />
        <StatCard
          icon={<Hourglass className="h-4 w-4" strokeWidth={1.5} />}
          label="Total a receber"
          value={loading ? "…" : brl(totalReceber)}
        />
        <StatCard
          icon={<Coins className="h-4 w-4" strokeWidth={1.5} />}
          label="Lucro do mês"
          value={loading ? "…" : brl(lucroMes)}
        />
      </section>

      {/* Week list */}
      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-2xl">Esta semana</h2>
          <p className="label-mono">{weekOrders.length} pedidos</p>
        </div>

        {loading ? (
          <p className="font-serif italic text-muted-foreground">carregando…</p>
        ) : weekOrders.length === 0 ? (
          <EmptyState
            title="Semana em silêncio"
            text="Nenhuma encomenda agendada para os próximos dias."
          />
        ) : (
          <ul className="surface-card divide-y divide-border">
            {weekOrders.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 px-5 py-4">
                <div>
                  <p className="font-display text-lg">{p.nome_produto}</p>
                  <p className="font-serif text-base text-muted-foreground">
                    {p.nome_cliente}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                    {formatDateLong(p.data_entrega)}
                    {p.hora_entrega ? ` · ${p.hora_entrega.slice(0, 5)}` : ""}
                  </p>
                  <p className="font-display text-base mt-1">{brl(p.valor_total)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="surface-card p-5">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="label-mono">{label}</span>
      </div>
      <p className="mt-3 font-display text-2xl leading-tight">{value}</p>
      {hint ? (
        <p className="mt-1 font-serif text-sm text-muted-foreground truncate">{hint}</p>
      ) : null}
    </div>
  );
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="surface-card p-10 text-center">
      <p className="label-mono">vazio</p>
      <h3 className="mt-3 font-display text-2xl">{title}</h3>
      <p className="mt-2 font-serif text-base text-muted-foreground">{text}</p>
    </div>
  );
}
