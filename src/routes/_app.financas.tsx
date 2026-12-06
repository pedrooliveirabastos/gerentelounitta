import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, TrendingUp, TrendingDown, Wallet, Trash2, ShoppingBag, Receipt } from "lucide-react";
import { usePedidos, usePagamentos, useTransacoes, useUpsertTransacao, useDeleteTransacao } from "@/lib/queries";
import { cashRevenue } from "@/lib/revenue";
import { financeRange, financeYears, type FinancePeriod } from "@/lib/financePeriods";
import { brl, toISODate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CurrencyInput } from "@/components/CurrencyInput";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Bar, BarChart, CartesianGrid, Cell, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export const Route = createFileRoute("/_app/financas")({
  head: () => ({ meta: [
    { title: "Finanças · Lounitta" },
    { name: "description", content: "Faturamento por recebimento, despesas e saldos da Lounitta." },
    { property: "og:title", content: "Finanças · Lounitta" },
    { property: "og:description", content: "Faturamento por recebimento, despesas e saldos da Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: FinancasPage,
});

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** Variação percentual do mês em relação ao anterior, em texto para o card. */
const variacao = (atual: number, anterior: number | undefined, mesAnterior: string | null | undefined) => {
  if (anterior === undefined || !mesAnterior) return "Sem mês anterior no ano";
  if (anterior === 0) return `Sem base em ${mesAnterior}`;
  const pct = ((atual - anterior) / Math.abs(anterior)) * 100;
  const sinal = pct > 0 ? "+" : pct < 0 ? "−" : "";
  return `${sinal}${Math.abs(pct).toFixed(0)}% vs ${mesAnterior}`;
};

const percentualDoFaturamento = (valor: number, faturamento: number) => {
  if (faturamento <= 0) return "—";
  return `${((valor / faturamento) * 100).toFixed(1).replace(".", ",")}% do faturamento`;
};

function usePeriodFilter() {
  const [periodo, setPeriodo] = useState<FinancePeriod>("mes");
  const [ano, setAno] = useState(() => new Date().getFullYear());
  const [mes, setMes] = useState(() => new Date().getMonth());
  return { periodo, setPeriodo, ano, setAno, mes, setMes };
}
type PeriodFilterState = ReturnType<typeof usePeriodFilter>;

function useAnosDisponiveis() {
  const { data: pedidos = [] } = usePedidos();
  const { data: pagamentos = [] } = usePagamentos();
  const { data: transacoes = [] } = useTransacoes();
  return useMemo(() => financeYears([
    ...pedidos.map((p) => p.data_entrega),
    ...pagamentos.map((p) => p.data),
    ...transacoes.map((t) => t.data),
  ]), [pedidos, pagamentos, transacoes]);
}

/** Filtro Mês / Ano / Tudo, com seus seletores. Cada aba tem o seu próprio estado. */
function PeriodFilter({ filter, children }: { filter: PeriodFilterState; children?: React.ReactNode }) {
  const anosDisponiveis = useAnosDisponiveis();
  const { periodo, setPeriodo, ano, setAno, mes, setMes } = filter;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1 surface-card p-1">
        {(["mes", "ano", "tudo"] as const).map((p) => (
          <button
            key={p}
            onClick={() => setPeriodo(p)}
            className={`px-3 py-1.5 font-mono text-[0.65rem] uppercase tracking-wider transition-colors ${
              periodo === p ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {p === "mes" ? "Mês" : p === "ano" ? "Ano" : "Tudo"}
          </button>
        ))}
      </div>
      {periodo !== "tudo" && (
        <Select value={String(ano)} onValueChange={(value) => setAno(Number(value))}>
          <SelectTrigger className="w-24" aria-label="Ano de referência">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {anosDisponiveis.map((a) => (
              <SelectItem key={a} value={String(a)}>{a}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {periodo === "mes" && (
        <Select value={String(mes)} onValueChange={(value) => setMes(Number(value))}>
          <SelectTrigger className="w-28" aria-label="Mês de referência">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MESES.map((m, index) => (
              <SelectItem key={m} value={String(index)}>{m}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {children}
    </div>
  );
}

function FinancasPage() {
  return (
    <div className="space-y-8">
      <header>
        <p className="label-mono">Números</p>
        <h1 className="font-display text-4xl md:text-5xl mt-2">Finanças</h1>
        <p className="mt-3 font-serif text-lg italic text-muted-foreground">
          Faturamento, despesa e lucro com clareza.
        </p>
      </header>

      <Tabs defaultValue="lancamentos" className="space-y-8">
        <TabsList>
          <TabsTrigger value="lancamentos">Lançamentos</TabsTrigger>
          <TabsTrigger value="resumo">Resumo</TabsTrigger>
        </TabsList>
        <TabsContent value="lancamentos" className="space-y-8 mt-0">
          <LancamentosTab />
        </TabsContent>
        <TabsContent value="resumo" className="space-y-10 mt-0">
          <ResumoTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function LancamentosTab() {
  const { data: transacoes = [], isLoading } = useTransacoes();
  const filter = usePeriodFilter();

  const lista = useMemo(() => {
    const range = financeRange(filter.periodo, filter.ano, filter.mes);
    return transacoes.filter((t) => !range || (t.data >= range.start && t.data <= range.end));
  }, [transacoes, filter.periodo, filter.ano, filter.mes]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PeriodFilter filter={filter} />
        <NovaTransacaoDialog />
      </div>

      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-2xl">Lançamentos manuais</h2>
          <p className="label-mono">{lista.length} no período</p>
        </div>

        {isLoading ? (
          <p className="font-serif italic text-muted-foreground">carregando…</p>
        ) : lista.length === 0 ? (
          <div className="surface-card p-10 text-center">
            <p className="label-mono">vazio</p>
            <h3 className="mt-3 font-display text-2xl">Sem lançamentos manuais</h3>
            <p className="mt-2 font-serif text-base text-muted-foreground">
              Adicione despesas (insumos, taxas) ou entradas extras.
            </p>
          </div>
        ) : (
          <ul className="surface-card divide-y divide-border">
            {lista.map((t) => (
              <TransacaoItem key={t.id} transacao={t} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function ResumoTab() {
  const { data: pedidos = [] } = usePedidos();
  const { data: pagamentos = [], isLoading: pagamentosLoading, isError: pagamentosError } = usePagamentos();
  const { data: transacoes = [] } = useTransacoes();
  const filter = usePeriodFilter();
  const { periodo, ano: anoSelecionado, mes: mesSelecionado } = filter;

  const { recebido, despesas, lucro, custoProducao, aReceber, monthlyChart } = useMemo(() => {
    const year = anoSelecionado;
    const month = mesSelecionado;
    const range = financeRange(periodo, year, month);
    const inRange = (data: string) => !range || (data >= range.start && data <= range.end);

    const ativos = pedidos.filter((p) => p.status !== "cancelado");
    const pedidosNoPeriodo = ativos.filter((p) => inRange(p.data_entrega));

    const custoProducao = pedidosNoPeriodo.reduce((s, p) => s + Number(p.valor_custo), 0);

    const despesasManuais = transacoes
      .filter((t) => t.tipo === "saida" && inRange(t.data))
      .reduce((s, t) => s + Number(t.valor), 0);

    const recebido = cashRevenue(pagamentos, transacoes, pedidos, inRange);
    const despesas = custoProducao + despesasManuais;
    const lucro = recebido - despesas;

    const aReceber = ativos.filter((p) => inRange(p.data_entrega)).reduce(
      (s, p) => s + Math.max(0, Number(p.valor_total) - Number(p.valor_recebido)),
      0,
    );

    // Gráfico mensal do ano selecionado
    const monthlyChart = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(year, i, 1);
      const ms2 = toISODate(d);
      const me2 = toISODate(new Date(year, i + 1, 0));
      const inM = (data: string) => data >= ms2 && data <= me2;
      const r = cashRevenue(pagamentos, transacoes, pedidos, inM);
      const d2 = ativos.filter((p) => inM(p.data_entrega)).reduce((s, p) => s + Number(p.valor_custo), 0)
        + transacoes.filter((t) => t.tipo === "saida" && inM(t.data)).reduce((s, t) => s + Number(t.valor), 0);
      const pedidosMes = ativos.filter((p) => inM(p.data_entrega));
      const vendido = pedidosMes.reduce((s, p) => s + Number(p.valor_total), 0);
      return {
        mes: MESES[i],
        receita: r,
        despesa: d2,
        lucro: Math.round((r - d2) * 100) / 100,
        pedidos: pedidosMes.length,
        ticket: pedidosMes.length ? Math.round((vendido / pedidosMes.length) * 100) / 100 : 0,
      };
    });

    return { recebido, despesas, lucro, custoProducao, aReceber, monthlyChart };
  }, [pedidos, pagamentos, transacoes, periodo, anoSelecionado, mesSelecionado]);

  const mesAtual = monthlyChart[mesSelecionado];
  const mesAnterior = mesSelecionado > 0 ? monthlyChart[mesSelecionado - 1] : undefined;

  return (
    <>
      <PeriodFilter filter={filter} />

      {/* Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<TrendingUp className="h-4 w-4" strokeWidth={1.5} />}
          label="Faturamento"
          value={pagamentosError ? "Indisponível" : pagamentosLoading ? "…" : brl(recebido)}
          tone="positive"
        />
        <StatCard
          icon={<TrendingDown className="h-4 w-4" strokeWidth={1.5} />}
          label="Despesa"
          value={brl(despesas)}
          hint={`${percentualDoFaturamento(despesas, recebido)} · Produção: ${brl(custoProducao)}`}
        />
        <StatCard
          icon={<Wallet className="h-4 w-4" strokeWidth={1.5} />}
          label="Lucro"
          value={pagamentosError ? "Indisponível" : pagamentosLoading ? "…" : brl(lucro)}
          hint={percentualDoFaturamento(lucro, recebido)}
          tone={lucro >= 0 ? "positive" : "negative"}
        />
        <StatCard
          icon={<Wallet className="h-4 w-4" strokeWidth={1.5} />}
          label="A receber"
          value={brl(aReceber)}
          hint="Pendente em pedidos"
        />
      </section>

      {/* Chart mensal */}
      <section>
        <div className="flex items-baseline justify-between mb-4">
          <h2 className="font-display text-2xl">Por mês — {anoSelecionado}</h2>
          <p className="label-mono">Faturamento vs Despesa</p>
        </div>
        {pagamentosError ? <p role="alert" className="text-destructive">Não foi possível carregar os pagamentos. Tente novamente.</p> : pagamentosLoading ? <p className="text-muted-foreground">carregando…</p> : <MonthlyChart data={monthlyChart} />}
      </section>

      {/* Desempenho do mês + evolução do ano */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl">Desempenho — {MESES[mesSelecionado]}/{anoSelecionado}</h2>
          <p className="label-mono">Mês selecionado vs anterior</p>
        </div>
        {pagamentosError ? (
          <p role="alert" className="text-destructive">Não foi possível carregar os pagamentos. Tente novamente.</p>
        ) : pagamentosLoading ? (
          <p className="text-muted-foreground">carregando…</p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard
                icon={<ShoppingBag className="h-4 w-4" strokeWidth={1.5} />}
                label="Pedidos no mês"
                value={String(mesAtual.pedidos)}
                hint={variacao(mesAtual.pedidos, mesAnterior?.pedidos, mesAnterior && MESES[mesSelecionado - 1])}
              />
              <StatCard
                icon={<Receipt className="h-4 w-4" strokeWidth={1.5} />}
                label="Ticket médio do mês"
                value={brl(mesAtual.ticket)}
                hint={variacao(mesAtual.ticket, mesAnterior?.ticket, mesAnterior && MESES[mesSelecionado - 1])}
              />
            </div>
            <ChartCard title="Lucro por mês">
              <MiniChart data={monthlyChart} dataKey="lucro" name="Lucro" kind="bar" selected={mesSelecionado} money />
            </ChartCard>
            <ChartCard title="Pedidos por mês">
              <MiniChart data={monthlyChart} dataKey="pedidos" name="Pedidos" kind="bar" selected={mesSelecionado} money={false} />
            </ChartCard>
            <ChartCard title="Ticket médio por mês">
              <MiniChart data={monthlyChart} dataKey="ticket" name="Ticket médio" kind="line" selected={mesSelecionado} money />
            </ChartCard>
          </>
        )}
      </section>
    </>
  );
}

function StatCard({
  icon, label, value, hint, tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
  tone?: "positive" | "negative";
}) {
  return (
    <div className="surface-card p-5">
      <div className="flex items-center gap-2 text-muted-foreground">
        {icon}
        <span className="label-mono">{label}</span>
      </div>
      <p className={`mt-3 font-display text-2xl leading-tight ${
        tone === "positive" ? "text-foreground" : tone === "negative" ? "text-destructive" : ""
      }`}>
        {value}
      </p>
      {hint && <p className="mt-1 font-serif text-sm text-muted-foreground truncate">{hint}</p>}
    </div>
  );
}

/** Rótulo compacto para caber no gráfico: 1.250 → "1,3k"; zeros ficam em branco. */
function compactValor(v: unknown) {
  const n = Number(v);
  if (!Number.isFinite(n) || n === 0) return "";
  const abs = Math.abs(n);
  const txt = abs >= 1000
    ? `${(abs / 1000).toFixed(1).replace(".", ",").replace(",0", "")}k`
    : String(Math.round(abs));
  return n < 0 ? `-${txt}` : txt;
}

function MonthlyChart({ data }: { data: { mes: string; receita: number; despesa: number }[] }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.receita, d.despesa]));
  return (
    <div className="surface-card p-6">
      {/* No celular o gráfico rola na horizontal para os valores caberem sem se sobrepor */}
      <div className="overflow-x-auto -mx-2 px-2">
      <div className="flex items-end justify-between gap-2 h-56 pt-5 max-lg:min-w-[560px]">
        {data.map((d) => (
          <div key={d.mes} className="flex-1 flex flex-col items-center gap-1.5 h-full">
            <div className="flex-1 w-full flex items-end justify-center gap-0.5">
              <div
                className="relative w-1/2 bg-foreground transition-all"
                style={{ height: `${(d.receita / max) * 100}%` }}
                title={`Faturamento: ${brl(d.receita)}`}
              >
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-0.5 font-mono text-[0.55rem] leading-none text-foreground whitespace-nowrap">
                  {compactValor(d.receita)}
                </span>
              </div>
              <div
                className="relative w-1/2 bg-muted-foreground/40 transition-all"
                style={{ height: `${(d.despesa / max) * 100}%` }}
                title={`Despesa: ${brl(d.despesa)}`}
              >
                <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-0.5 font-mono text-[0.55rem] leading-none text-muted-foreground whitespace-nowrap">
                  {compactValor(d.despesa)}
                </span>
              </div>
            </div>
            <span className="font-mono text-[0.6rem] uppercase tracking-wider text-muted-foreground">
              {d.mes}
            </span>
          </div>
        ))}
      </div>
      </div>
        <div className="flex items-center justify-center gap-6 mt-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-foreground" />
            <span className="font-mono text-[0.65rem] uppercase tracking-wider text-muted-foreground">Faturamento</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-muted-foreground/40" />
            <span className="font-mono text-[0.65rem] uppercase tracking-wider text-muted-foreground">Despesa</span>
          </div>
        </div>
    </div>
  );
}

type PerformancePoint = { mes: string; lucro: number; pedidos: number; ticket: number };

const labelStyle = { fontSize: 9, fontFamily: "var(--font-mono, monospace)" };

/** Gráfico pequeno de um indicador, com os 12 meses e o valor escrito em cada ponto. */
function MiniChart({
  data, dataKey, name, kind, selected, money,
}: {
  data: PerformancePoint[];
  dataKey: "lucro" | "pedidos" | "ticket";
  name: string;
  kind: "bar" | "line";
  selected: number;
  money: boolean;
}) {
  const tooltip = (
    <Tooltip
      cursor={{ fill: "var(--secondary)", opacity: 0.4 }}
      contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 4, fontSize: 12 }}
      formatter={(value: number) => [money ? brl(value) : value, name]}
    />
  );
  const margin = { top: 20, right: 8, bottom: 4, left: 8 };
  return (
    // No celular o gráfico rola na horizontal para os valores caberem sem se sobrepor
    <div className="overflow-x-auto">
      <div className="h-44 max-md:min-w-[480px]">
        <ResponsiveContainer width="100%" height="100%">
          {kind === "bar" ? (
            <BarChart data={data} margin={margin}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="mes" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
              <YAxis hide domain={[(min: number) => Math.min(0, min), (max: number) => Math.max(1, max)]} />
              <ReferenceLine y={0} stroke="var(--border)" />
              {tooltip}
              <Bar dataKey={dataKey} name={name} radius={[2, 2, 0, 0]}>
                {data.map((d, i) => (
                  <Cell
                    key={d.mes}
                    fill={d[dataKey] < 0 ? "var(--destructive)" : dataKey === "lucro" ? "var(--foreground)" : "var(--accent)"}
                    fillOpacity={i === selected ? 1 : 0.6}
                  />
                ))}
                <LabelList dataKey={dataKey} position="top" formatter={compactValor} style={{ ...labelStyle, fill: "var(--foreground)" }} />
              </Bar>
            </BarChart>
          ) : (
            <LineChart data={data} margin={margin}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="mes" tickLine={false} axisLine={false} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} />
              <YAxis hide domain={[(min: number) => Math.min(0, min), (max: number) => Math.max(1, max)]} />
              <ReferenceLine y={0} stroke="var(--border)" />
              {tooltip}
              <Line dataKey={dataKey} name={name} type="monotone" stroke="var(--foreground)" strokeWidth={2} dot={{ r: 2.5 }}>
                <LabelList dataKey={dataKey} position="top" formatter={compactValor} style={{ ...labelStyle, fill: "var(--foreground)" }} />
              </Line>
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="surface-card p-6 min-w-0">
      <p className="label-mono mb-2">{title}</p>
      {children}
    </div>
  );
}

function TransacaoItem({ transacao }: { transacao: ReturnType<typeof useTransacoes>["data"] extends (infer U)[] | undefined ? U : never }) {
  const del = useDeleteTransacao();
  const isEntrada = transacao.tipo === "entrada";

  const handleDelete = async () => {
    if (!confirm("Excluir este lançamento?")) return;
    try {
      await del.mutateAsync(transacao.id);
      toast.success("Lançamento excluído");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao excluir");
    }
  };

  return (
    <li className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <p className="font-display text-lg truncate">
          {transacao.descricao || (isEntrada ? "Entrada" : "Despesa")}
        </p>
        <p className="font-mono text-[0.65rem] uppercase tracking-wider text-muted-foreground mt-0.5">
          {transacao.categoria || "—"} · {new Date(transacao.data + "T00:00:00").toLocaleDateString("pt-BR")}
        </p>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <p className={`font-display text-lg ${isEntrada ? "text-foreground" : "text-destructive"}`}>
          {isEntrada ? "+" : "−"} {brl(transacao.valor)}
        </p>
        <button
          onClick={handleDelete}
          className="text-muted-foreground hover:text-destructive transition-colors p-1"
          aria-label="Excluir"
        >
          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
    </li>
  );
}

function NovaTransacaoDialog() {
  const [open, setOpen] = useState(false);
  const [tipo, setTipo] = useState<"entrada" | "saida">("saida");
  const [valor, setValor] = useState<number>(0);
  const [descricao, setDescricao] = useState("");
  const [categoria, setCategoria] = useState("");
  const [data, setData] = useState(toISODate(new Date()));
  const upsert = useUpsertTransacao();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(valor) || valor <= 0) {
      toast.error("Informe um valor válido");
      return;
    }
    try {
      await upsert.mutateAsync({
        tipo,
        valor,
        descricao: descricao || null,
        categoria: categoria || null,
        data,
      });
      toast.success("Lançamento adicionado");
      setOpen(false);
      setValor(0); setDescricao(""); setCategoria("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary text-primary-foreground hover:bg-primary/90 font-mono text-xs uppercase tracking-[0.18em]">
          <Plus className="h-3.5 w-3.5 mr-2" strokeWidth={2} />
          Lançamento
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Novo lançamento</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="label-mono">Tipo</Label>
              <Select value={tipo} onValueChange={(v) => setTipo(v as "entrada" | "saida")}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="saida">Despesa</SelectItem>
                  <SelectItem value="entrada">Entrada</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="label-mono">Valor</Label>
              <CurrencyInput
                value={valor}
                onChange={setValor}
                className="mt-1.5"
                required
              />
            </div>
          </div>
          <div>
            <Label className="label-mono">Data</Label>
            <Input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="mt-1.5"
              required
            />
          </div>
          <div>
            <Label className="label-mono">Categoria</Label>
            <Input
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              placeholder="ex.: Insumos, Embalagens, Taxa…"
              className="mt-1.5"
            />
          </div>
          <div>
            <Label className="label-mono">Descrição</Label>
            <Textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              rows={2}
              className="mt-1.5"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" disabled={upsert.isPending}>
              {upsert.isPending ? "Salvando…" : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
