import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { usePedidos } from "@/lib/queries";
import {
  gerarTarefas,
  ETAPA_LABEL,
  ETAPA_ORDEM,
  todayISO,
  diffDias,
  labelDia,
  tarefaFeita,
  origemFeita,
  chavesDaTarefa,
  type Etapa,
  type Tarefa,
} from "@/lib/todo";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { Plus, ChevronDown, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";


export const Route = createFileRoute("/_app/todo")({
  head: () => ({ meta: [
    { title: "To Do · Lounitta" },
    { name: "description", content: "Produção e tarefas diárias da Lounitta." },
    { property: "og:title", content: "To Do · Lounitta" },
    { property: "og:description", content: "Produção e tarefas diárias da Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: TodoPage,
  errorComponent: TodoError,
});

function TodoError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const message = error instanceof Error ? error.message : String(error);
  useEffect(() => {
    // Auto-retry uma vez — costuma ser corrida de auth/sessão
    const t = setTimeout(() => {
      router.invalidate();
      reset();
    }, 300);
    return () => clearTimeout(t);
  }, [router, reset]);
  return (
    <div className="py-10 text-center space-y-2">
      <p className="label-mono text-muted-foreground">recarregando…</p>
      <p className="font-serif italic text-muted-foreground text-sm">{message}</p>
    </div>
  );
}

type StatusRow = {
  id: string;
  tarefa_id: string;
  feito: boolean;
  feito_em: string | null;
};

type ManualRow = {
  id: string;
  titulo: string;
  etapa: string;
  data: string;
  feito: boolean;
  feito_em: string | null;
  ordem: number;
};

function useTarefasStatus() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["pedido_tarefas_status", "completo", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<StatusRow[]> => {
      // O backend limita cada resposta a 1000 linhas: buscamos em páginas.
      const pageSize = 1000;
      const todas: StatusRow[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from("pedido_tarefas_status")
          .select("id, tarefa_id, feito, feito_em")
          .order("created_at", { ascending: true })
          .range(from, from + pageSize - 1);
        if (error) throw error;
        const lote = (data ?? []) as StatusRow[];
        todas.push(...lote);
        if (lote.length < pageSize) break;
      }
      return todas;
    },
  });
}

function useTarefasManuais() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["tarefas_manuais", "completo", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<ManualRow[]> => {
      const { data, error } = await supabase
        .from("tarefas_manuais")
        .select("*")
        .order("data", { ascending: true })
        .order("ordem", { ascending: true });
      if (error) throw error;
      return (data ?? []) as ManualRow[];
    },
  });
}

function useToggleStatus() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({
      chaves,
      feito,
    }: {
      chaves: ReturnType<typeof chavesDaTarefa>;
      feito: boolean;
    }) => {
      if (!user) throw new Error("Não autenticado");
      const feito_em = feito ? new Date().toISOString() : null;
      const { error } = await supabase.from("pedido_tarefas_status").upsert(
        chaves.map((c) => ({ user_id: user.id, ...c, feito, feito_em })),
        { onConflict: "user_id,tarefa_id" },
      );
      if (error) throw error;
    },
    onMutate: async ({ chaves, feito }) => {
      const queryKey = ["pedido_tarefas_status", "completo", user?.id] as const;
      await qc.cancelQueries({ queryKey });
      const anterior = qc.getQueryData<StatusRow[]>(queryKey) ?? [];
      const feito_em = feito ? new Date().toISOString() : null;
      const novas = new Map(chaves.map((c) => [c.tarefa_id, { id: `optimistic:${c.tarefa_id}`, tarefa_id: c.tarefa_id, feito, feito_em }]));
      qc.setQueryData<StatusRow[]>(queryKey, [
        ...anterior.filter((item) => !novas.has(item.tarefa_id)),
        ...novas.values(),
      ]);
      return { queryKey, anterior };
    },
    onError: (error, _variables, context) => {
      if (context) qc.setQueryData(context.queryKey, context.anterior);
      toast.error("Não foi possível atualizar a tarefa", { description: error.message });
    },
    onSettled: async (_data, _error, _variables, context) => {
      await qc.invalidateQueries({ queryKey: ["pedido_tarefas_status"], refetchType: "all" });
    },
  });
}

function useToggleManual() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, feito }: { id: string; feito: boolean }) => {
      const { error } = await supabase
        .from("tarefas_manuais")
        .update({ feito, feito_em: feito ? new Date().toISOString() : null })
        .eq("id", id);
      if (error) throw error;
    },
    onMutate: async ({ id, feito }) => {
      const queryKey = ["tarefas_manuais", "completo", user?.id] as const;
      await qc.cancelQueries({ queryKey });
      const anterior = qc.getQueryData<ManualRow[]>(queryKey) ?? [];
      qc.setQueryData<ManualRow[]>(queryKey, anterior.map((item) =>
        item.id === id
          ? { ...item, feito, feito_em: feito ? new Date().toISOString() : null }
          : item,
      ));
      return { queryKey, anterior };
    },
    onError: (error, _variables, context) => {
      if (context) qc.setQueryData(context.queryKey, context.anterior);
      toast.error("Não foi possível atualizar a tarefa", { description: error.message });
    },
    onSettled: async (_data, _error, _variables, context) => {
      await qc.invalidateQueries({ queryKey: ["tarefas_manuais"], refetchType: "all" });
    },
  });
}

function useAddManual() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: { titulo: string; etapa: Etapa; data: string }) => {
      if (!user) throw new Error("Não autenticado");
      const { error } = await supabase.from("tarefas_manuais").insert({
        user_id: user.id,
        titulo: input.titulo,
        etapa: input.etapa,
        data: input.data,
      });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["tarefas_manuais"], refetchType: "all" });
    },
  });
}

function useDeleteManual() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tarefas_manuais").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tarefas_manuais"] }),
  });
}

function manualToTarefa(m: ManualRow): Tarefa {
  const etapa = (ETAPA_ORDEM as string[]).includes(m.etapa) ? (m.etapa as Etapa) : "outro";
  return {
    id: `manual:${m.id}`,
    etapa,
    data: m.data,
    titulo: m.titulo,
    manual_id: m.id,
    manual_ordem: m.ordem,
  };
}

function TodoPage() {
  const { data: pedidos = [] } = usePedidos();
  const { data: status = [] } = useTarefasStatus();
  const { data: manuais = [] } = useTarefasManuais();

  const tarefas = useMemo<Tarefa[]>(() => {
    try {
      const auto = gerarTarefas(pedidos);
      const mans = manuais.map(manualToTarefa);
      return [...auto, ...mans];
    } catch (e) {
      console.error("[todo] gerarTarefas failed", e);
      return manuais.map(manualToTarefa);
    }
  }, [pedidos, manuais]);

  const statusMap = useMemo(() => {
    const m = new Map<string, StatusRow>();
    for (const s of status) m.set(s.tarefa_id, s);
    return m;
  }, [status]);

  const manualMap = useMemo(() => {
    const m = new Map<string, ManualRow>();
    for (const x of manuais) m.set(x.id, x);
    return m;
  }, [manuais]);

  function isFeita(t: Tarefa) {
    if (t.manual_id) return !!manualMap.get(t.manual_id)?.feito;
    return tarefaFeita(t, statusMap);
  }

  // Filtro
  type Filtro = "todas" | "pendentes" | "hoje" | "semana" | `etapa:${Etapa}`;
  const [filtro, setFiltro] = useState<Filtro>("pendentes");

  const today = todayISO();
  const visiveis = useMemo(() => {
    return tarefas.filter((t) => {
      const diff = diffDias(t.data);
      // janela base: atrasados + próximos 7 dias
      const naJanela = diff <= 6;
      if (!naJanela) return false;
      if (filtro === "todas") return true;
      if (filtro === "pendentes") {
        return diff < 0 ? !isFeita(t) : diff === 0;
      }
      if (filtro === "hoje") return diff === 0;
      if (filtro === "semana") return diff >= 0 && diff <= 6;
      if (filtro.startsWith("etapa:")) {
        const e = filtro.slice(6) as Etapa;
        return t.etapa === e;
      }
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tarefas, filtro, statusMap, manualMap]);


  // Agrupar por dia, depois etapa
  const grupos = useMemo(() => {
    const byDia = new Map<string, Tarefa[]>();
    for (const t of visiveis) {
      const arr = byDia.get(t.data) ?? [];
      arr.push(t);
      byDia.set(t.data, arr);
    }
    const sortedDias = Array.from(byDia.keys()).sort();
    return sortedDias.map((dia) => {
      const list = byDia.get(dia)!;
      const byEtapa = new Map<Etapa, Tarefa[]>();
      for (const t of list) {
        const arr = byEtapa.get(t.etapa) ?? [];
        arr.push(t);
        byEtapa.set(t.etapa, arr);
      }
      const etapas = ETAPA_ORDEM.filter((e) => byEtapa.has(e)).map((e) => ({
        etapa: e,
        tarefas: byEtapa.get(e)!.sort((a, b) => (a.titulo ?? "").localeCompare(b.titulo ?? "")),
      }));
      return { dia, etapas };
    });
  }, [visiveis]);

  // KPIs por etapa — hoje + atrasados
  const kpis = useMemo(() => {
    const hojeTarefas = visiveis.filter((t) => diffDias(t.data) <= 0);
    const counters = new Map<Etapa, { total: number; feito: number }>();
    for (const e of ETAPA_ORDEM) counters.set(e, { total: 0, feito: 0 });
    for (const t of hojeTarefas) {
      const c = counters.get(t.etapa)!;
      c.total += 1;
      if (isFeita(t)) c.feito += 1;
    }
    return ETAPA_ORDEM.filter((e) => counters.get(e)!.total > 0).map((e) => ({
      etapa: e,
      ...counters.get(e)!,
    }));
  }, [visiveis, statusMap, manualMap]);

  const totalAtrasado = visiveis.filter((t) => diffDias(t.data) < 0 && !isFeita(t)).length;

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="label-mono">Produção</p>
        <h1 className="font-display text-4xl md:text-5xl tracking-tight">To Do</h1>
        <p className="text-muted-foreground font-serif">
          Checklist diário de produção
        </p>
      </header>

      {/* KPIs */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpis.length === 0 && (
          <p className="col-span-full text-muted-foreground font-serif italic">
            Nenhuma tarefa para hoje.
          </p>
        )}
        {kpis.map((k) => {
          const pct = k.total === 0 ? 0 : Math.round((k.feito / k.total) * 100);
          return (
            <div
              key={k.etapa}
              className="rounded-md border border-border bg-card p-4 space-y-2"
            >
              <p className="label-mono text-[0.6rem]">{ETAPA_LABEL[k.etapa]}</p>
              <p className="font-display text-2xl">
                {k.feito}
                <span className="text-muted-foreground text-lg">/{k.total}</span>
              </p>
              <div className="h-1 w-full bg-muted rounded">
                <div
                  className="h-full bg-foreground rounded transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </section>

      {/* Action bar */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="text-sm font-serif text-muted-foreground">
          {totalAtrasado > 0 ? (
            <span className="inline-flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" />
              {totalAtrasado} tarefa{totalAtrasado > 1 ? "s" : ""} atrasada
              {totalAtrasado > 1 ? "s" : ""}
            </span>
          ) : (
            <span>Tudo em dia.</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Select value={filtro} onValueChange={(v) => setFiltro(v as Filtro)}>
            <SelectTrigger className="h-8 w-[220px] text-xs">
              <SelectValue placeholder="Filtrar tarefas…" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas as tarefas</SelectItem>
              <SelectItem value="pendentes">Hoje + atrasados pendentes</SelectItem>
              <SelectItem value="hoje">Apenas hoje</SelectItem>
              <SelectItem value="semana">Próximos 7 dias</SelectItem>
              {ETAPA_ORDEM.map((e) => (
                <SelectItem key={e} value={`etapa:${e}`}>
                  Apenas {ETAPA_LABEL[e].toLowerCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <AddManualDialog today={today} />
        </div>
      </div>




      {/* Lista por dia */}
      <section className="space-y-6">
        {grupos.map((g) => {
          const atrasado = diffDias(g.dia) < 0;
          return (
            <div
              key={g.dia}
              className={cn(
                "rounded-md border bg-card",
                atrasado ? "border-destructive/40" : "border-border",
              )}
            >
              <div
                className={cn(
                  "px-4 py-3 border-b flex items-center justify-between",
                  atrasado ? "border-destructive/40 bg-destructive/5" : "border-border",
                )}
              >
                <p
                  className={cn(
                    "font-display text-lg capitalize",
                    atrasado && "text-destructive",
                  )}
                >
                  {labelDia(g.dia)}
                </p>
              </div>
              <div className="divide-y divide-border">
                {g.etapas.map(({ etapa, tarefas: ts }) => (
                  <div key={etapa} className="px-4 py-3 space-y-2">
                    <p className="label-mono text-[0.6rem]">{ETAPA_LABEL[etapa]}</p>
                    <ul className="space-y-1">
                      {ts.map((t) => (
                        <TarefaItem
                          key={t.id}
                          tarefa={t}
                          feito={isFeita(t)}
                          status={statusMap}
                          atrasado={diffDias(t.data) < 0}
                        />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

function TarefaItem({
  tarefa,
  feito,
  atrasado,
  status,
}: {
  tarefa: Tarefa;
  status: Map<string, StatusRow>;
  feito: boolean;
  atrasado: boolean;
}) {
  const toggleStatus = useToggleStatus();
  const toggleManual = useToggleManual();
  const deleteManual = useDeleteManual();
  const [open, setOpen] = useState(false);

  const onToggle = (next: boolean) => {
    if (tarefa.manual_id) {
      toggleManual.mutate({ id: tarefa.manual_id, feito: next });
    } else {
      toggleStatus.mutate({ chaves: chavesDaTarefa(tarefa), feito: next });
    }
  };

  const podeExpandir = !!tarefa.origens && tarefa.origens.length > 0;
  const jaFeitos = (tarefa.origens ?? [])
    .filter((o) => origemFeita(o, status))
    .reduce((soma, o) => soma + o.quantidade, 0);
  const faltam = (tarefa.origens ?? []).reduce((soma, o) => soma + o.quantidade, 0) - jaFeitos;

  return (
    <li
      className={cn(
        "rounded-md px-2 py-2 transition-colors",
        feito && "opacity-60",
        !feito && atrasado && "bg-destructive/5",
      )}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          checked={feito}
          onCheckedChange={(v) => onToggle(!!v)}
          className="mt-1"
        />
        <div className="flex-1 min-w-0">
          <p
            className={cn(
              "font-serif text-base",
              feito && "line-through",
              !feito && atrasado && "text-destructive",
            )}
          >
            {tarefa.titulo}
          </p>
          {tarefa.descricao && (
            <p className="text-sm text-muted-foreground font-serif">{tarefa.descricao}</p>
          )}
          {jaFeitos > 0 && faltam > 0 && (
            <p className="text-sm font-serif text-foreground">
              Já feitos: {jaFeitos} · faltam {faltam}
            </p>
          )}
          {tarefa.cliente && (
            <p className="text-xs text-muted-foreground mt-0.5">{tarefa.cliente}</p>
          )}
          {podeExpandir && (
            <Collapsible open={open} onOpenChange={setOpen}>
              <CollapsibleTrigger className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 mt-1">
                <ChevronDown
                  className={cn("h-3 w-3 transition-transform", open && "rotate-180")}
                />
                {tarefa.origens!.length} pedido{tarefa.origens!.length > 1 ? "s" : ""}
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-1 ml-4 space-y-0.5">
                {tarefa.origens!.map((o, i) => (
                  <p key={i} className="text-xs text-muted-foreground">
                    {o.cliente}: {o.quantidade} · entrega {formatBR(o.data_entrega)}
                    {origemFeita(o, status) && " · feito"}
                  </p>
                ))}
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>
        {tarefa.manual_id && (
          <button
            onClick={() => {
              if (confirm("Excluir esta tarefa?")) deleteManual.mutate(tarefa.manual_id!);
            }}
            className="text-muted-foreground hover:text-destructive"
            aria-label="Excluir"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </li>
  );
}

function AddManualDialog({ today }: { today: string }) {
  const [open, setOpen] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [etapa, setEtapa] = useState<Etapa>("outro");
  const [data, setData] = useState(today);
  const add = useAddManual();

  const submit = async () => {
    if (!titulo.trim()) {
      toast.error("Informe o título");
      return;
    }
    await add.mutateAsync({ titulo: titulo.trim(), etapa, data });
    toast.success("Tarefa adicionada");
    setTitulo("");
    setEtapa("outro");
    setData(today);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2">
          <Plus className="h-4 w-4" /> Adicionar tarefa
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova tarefa</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1">
            <Label>Título</Label>
            <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Etapa</Label>
              <Select value={etapa} onValueChange={(v) => setEtapa(v as Etapa)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ETAPA_ORDEM.map((e) => (
                    <SelectItem key={e} value={e}>
                      {ETAPA_LABEL[e]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Data</Label>
              <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>
            Cancelar
          </Button>
          <Button onClick={submit} disabled={add.isPending}>
            Adicionar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function formatBR(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(d);
}
