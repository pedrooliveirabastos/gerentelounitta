import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { usePedidos, usePagamentos, useTransacoes } from "@/lib/queries";
import { cashRevenue } from "@/lib/revenue";
import { brl, endOfWeek, formatDateLong, startOfWeek, toISODate } from "@/lib/format";
import { CalendarDays, Coins, Hourglass, Sparkles, Plus } from "lucide-react";
import { PedidoModalTrigger } from "@/components/PedidoModal";

export const Route = createFileRoute("/_app/dashboard")({
  head: () => ({ meta: [
    { title: "Resumo · Lounitta" },
    { name: "description", content: "Resumo de pedidos, recebimentos e entregas da Lounitta." },
    { property: "og:title", content: "Resumo · Lounitta" },
    { property: "og:description", content: "Resumo de pedidos, recebimentos e entregas da Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: DashboardPage,
});

const FRASES = [
  "Boa, hoje é dia de criar.",
  "Cada pedido é um pedacinho do seu talento.",
  "Rebeca, o que você faz com as mãos vira alegria na vida dos outros.",
  "Um dia de cada vez, uma entrega de cada vez.",
  "Capricho é o seu ingrediente secreto.",
  "Hoje vai ser lindo, e vai dar certo.",
  "Seu trabalho tem alma, e as pessoas sentem.",
  "Comece pequeno, termine incrível. Como sempre.",
  "Quem cria com amor, colhe com fartura.",
  "Respire fundo: você já fez isso antes e fez bem.",
  "Que seu dia seja doce e cheio de encomendas.",
  "O que nasce das suas mãos conta histórias.",
  "Você não vende só produtos, você entrega carinho.",
  "Grandes negócios começam com um sonho e muita dedicação.",
  "Confie no seu processo. Está dando certo.",
  "Mais um dia para fazer a Lounitta brilhar.",
];

// Dia cheio: mais de 8 encomendas para entregar hoje
const FRASES_DIA_CHEIO = [
  "Hoje vai ser lindo, e vai dar certo.",
  "Dia cheio? Você nasceu pra isso. Vai com calma e com capricho.",
  "Muitas encomendas, e todas vão sair perfeitas.",
  "Um pedido de cada vez, e no fim do dia tudo entregue.",
  "Dia de casa cheia: prova de que seu trabalho é amado.",
  "Respire, organize e brilhe. Você dá conta!",
];

// Dia sem entregas agendadas
const FRASES_DIA_VAZIO = [
  "Dia tranquilo: aproveite para criar, planejar e descansar.",
  "Sem entregas hoje. Que tal inventar algo novo?",
  "Calmaria também faz parte. Recarregue as energias.",
];

const LIMITE_DIA_CHEIO = 8;

function fraseDoDia(entregasHoje: number | null, d = new Date()) {
  const dia = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
  if (entregasHoje !== null) {
    if (entregasHoje > LIMITE_DIA_CHEIO) return FRASES_DIA_CHEIO[dia % FRASES_DIA_CHEIO.length];
    if (entregasHoje === 0) return FRASES_DIA_VAZIO[dia % FRASES_DIA_VAZIO.length];
  }
  return FRASES[dia % FRASES.length];
}

function DashboardPage() {
  const { data: pedidos = [], isLoading } = usePedidos();
  const { data: transacoes = [], isLoading: isLoadingTransacoes } = useTransacoes();
  const { data: pagamentos = [], isLoading: isLoadingPagamentos, isError: pagamentosError } = usePagamentos();

  const { weekOrders, next, totalReceber, faturamentoTotal, entregasHoje } = useMemo(() => {
    const ws = toISODate(startOfWeek());
    const we = toISODate(endOfWeek());
    const today = toISODate(new Date());

    const ativos = pedidos.filter((p) => p.status !== "cancelado");
    const wk = ativos.filter((p) => p.data_entrega >= ws && p.data_entrega <= we);

    const next = [...ativos]
      .filter((p) => p.data_entrega >= today)
      .sort((a, b) => (a.data_entrega + (a.hora_entrega ?? "")).localeCompare(b.data_entrega + (b.hora_entrega ?? "")))[0];

    const totalReceber = ativos.reduce(
      (s, p) => s + Math.max(0, Number(p.valor_total) - Number(p.valor_recebido)),
      0,
    );
    const faturamentoTotal = cashRevenue(pagamentos, transacoes, pedidos);

    const entregasHoje = ativos.filter((p) => p.data_entrega === today).length;

    return { weekOrders: wk, next, totalReceber, faturamentoTotal, entregasHoje };
  }, [pedidos, pagamentos, transacoes]);

  const frase = fraseDoDia(isLoading ? null : entregasHoje);

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="label-mono">Painel</p>
          <h1 className="font-display text-4xl md:text-5xl mt-2">{frase}</h1>
          <p className="mt-3 font-serif text-lg text-muted-foreground italic">
            {formatDateLong(new Date())}
          </p>
        </div>
        <Link
          to="/pedidos/novo"
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-xs font-mono uppercase tracking-[0.18em] text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          Novo pedido
        </Link>
      </header>

      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<CalendarDays className="h-4 w-4" strokeWidth={1.5} />}
          label="Pedidos da semana"
          value={isLoading ? "…" : String(weekOrders.length)}
        />
        <StatCard
          icon={<Sparkles className="h-4 w-4" strokeWidth={1.5} />}
          label="Próximo pedido"
          value={isLoading ? "…" : next ? formatDateLong(next.data_entrega) : "—"}
          hint={next?.nome_produto}
        />
        <StatCard
          icon={<Hourglass className="h-4 w-4" strokeWidth={1.5} />}
          label="Total a receber"
          value={isLoading ? "…" : brl(totalReceber)}
        />
        <StatCard
          icon={<Coins className="h-4 w-4" strokeWidth={1.5} />}
          label="Faturamento total"
          value={pagamentosError ? "Indisponível" : isLoading || isLoadingTransacoes || isLoadingPagamentos ? "…" : brl(faturamentoTotal)}
        />
      </section>

      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-2xl">Esta semana</h2>
          <p className="label-mono">{weekOrders.length} pedidos</p>
        </div>

        {isLoading ? (
          <p className="font-serif italic text-muted-foreground">carregando…</p>
        ) : weekOrders.length === 0 ? (
          <div className="surface-card p-10 text-center">
            <p className="label-mono">vazio</p>
            <h3 className="mt-3 font-display text-2xl">Semana em silêncio</h3>
            <p className="mt-2 font-serif text-base text-muted-foreground">
              Nenhuma encomenda agendada para os próximos dias.
            </p>
          </div>
        ) : (
          <ul className="surface-card divide-y divide-border">
            {weekOrders.map((p) => (
              <li key={p.id}>
                <PedidoModalTrigger
                  pedidoId={p.id}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 hover:bg-secondary/40 transition-colors text-left"
                >
                  <div className="min-w-0">
                    <p className="font-display text-lg truncate">{p.nome_produto}</p>
                    <p className="font-serif text-base text-muted-foreground truncate">
                      {p.nome_cliente}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                      {formatDateLong(p.data_entrega)}
                      {p.hora_entrega ? ` · ${p.hora_entrega.slice(0, 5)}` : ""}
                    </p>
                    <p className="font-display text-base mt-1">{brl(p.valor_total)}</p>
                  </div>
                </PedidoModalTrigger>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatCard({
  icon, label, value, hint,
}: { icon: React.ReactNode; label: string; value: string; hint?: string }) {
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
