import { DOCES_POR_RECEITA_PADRAO, PRAZOS_PADRAO, type Prazos } from "./catalogo";
import type { Pedido } from "./queries";

export type Etapa =
  | "massa"
  | "recheio"
  | "montagem"
  | "finalizacao"
  | "doce_fazer"
  | "doce_enrolar"
  | "outro";

export const ETAPA_LABEL: Record<Etapa, string> = {
  massa: "Massa",
  recheio: "Recheio",
  montagem: "Montagem",
  finalizacao: "Finalização",
  doce_fazer: "Doces — Fazer",
  doce_enrolar: "Doces — Enrolar",
  outro: "Outros",
};

export const ETAPA_ORDEM: Etapa[] = [
  "massa",
  "recheio",
  "montagem",
  "finalizacao",
  "doce_fazer",
  "doce_enrolar",
  "outro",
];

export type Origem = {
  pedido_id: string;
  cliente: string;
  quantidade: number;
  data_entrega: string;
  /** Chave da marcação: muda quando a data ou a quantidade do pedido muda. */
  chave: string;
  pedido_criado_em: string;
  /** Id usado pelas marcações antigas, com o nome do sabor como estava no pedido. */
  id_antigo: string;
};

export type StatusTarefa = { feito: boolean; feito_em: string | null };

export type Tarefa = {
  id: string; // deterministic
  etapa: Etapa;
  data: string; // YYYY-MM-DD
  titulo: string;
  descricao?: string;
  cliente?: string;
  pedido_id?: string | null;
  /** Para tarefas agregadas (doces) — lista de origens */
  origens?: Origem[];
  /** Chave da marcação das tarefas de bolo: muda quando o conteúdo do pedido muda. */
  chave?: string;
  /** Se for tarefa manual, traz o id da linha em tarefas_manuais */
  manual_id?: string;
  manual_ordem?: number;
};

const ADICIONAL_REGEX = /(nutella|geleia)/i;

function isAdicional(recheio: string) {
  return ADICIONAL_REGEX.test(recheio);
}

function normalizaTamanhoBolo(tamanho: string | null | undefined, tipo: string | null | undefined): "BENTO" | "P" | "M" | "G" | null {
  if (!tamanho) return null;
  const t = tamanho.trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (t.includes("BENTO")) return "BENTO";
  if (t.endsWith("P")) return "P";
  if (t.endsWith("M")) return "M";
  if (t.endsWith("G")) return "G";
  // tipo combo without explicit size = P
  if (tipo === "combo") return "P";
  return null;
}

function receitasPorTamanho(tamanho: "BENTO" | "P" | "M" | "G"): number {
  if (tamanho === "BENTO") return 0.5;
  if (tamanho === "P") return 1;
  if (tamanho === "M") return 2;
  return 4;
}

function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00");
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function descreveRecheio(
  recheios: string[] | null | undefined,
  totalReceitas: number,
  ehAdicional: (recheio: string) => boolean,
): string {
  const lista = recheios ?? [];
  const base = lista.filter((r) => !ehAdicional(r));
  const adicionais = lista.filter((r) => ehAdicional(r));
  const fmtRec = (n: number) => (Number.isInteger(n) ? String(n) : n.toString().replace(".", ","));
  let txt = "";
  if (base.length === 0) {
    txt = `${fmtRec(totalReceitas)} receita${totalReceitas > 1 ? "s" : ""}`;
  } else if (base.length === 1) {
    txt = `${fmtRec(totalReceitas)} receita${totalReceitas > 1 ? "s" : ""} de ${base[0]}`;
  } else {
    const por = totalReceitas / base.length;
    txt = base.map((s) => `${fmtRec(por)} receita${por > 1 ? "s" : ""} de ${s}`).join(" + ");
  }
  if (adicionais.length > 0) {
    txt += " + adicional " + adicionais.join(", ");
  }
  return txt;
}


const BRIGADEIRO_AO_LEITE = "Brigadeiro chocolate ao leite";

/** Pedidos antigos foram gravados como "Brigadeiro tradicional". */
export function nomeDoce(sabor: string): string {
  return /^brigadeiro tradicional$/i.test(sabor.trim()) ? BRIGADEIRO_AO_LEITE : sabor;
}

type ItemDoceParsed = { sabor: string; quantidade: number };

function parseSaborDoces(saborDoces: string | null | undefined, quantidade: number | null | undefined): ItemDoceParsed[] {
  const s = (saborDoces ?? "").trim();
  if (!s) return [];
  const parts = s.split(/\s*[,+]\s*|\s+e\s+(?=\d)/i).map((p) => p.trim()).filter(Boolean);
  const out: ItemDoceParsed[] = [];
  for (const part of parts) {
    const m = part.match(/^(\d+)\s*x?\s+(.+)$/i);
    if (m) out.push({ quantidade: Number(m[1]), sabor: m[2].trim() });
    else out.push({ quantidade: 0, sabor: part });
  }
  // se nada parseou com quantidade e existe quantidade total, distribui no único item
  if (out.length === 1 && out[0].quantidade === 0 && quantidade) {
    out[0].quantidade = quantidade;
  }
  return out.filter((i) => i.sabor);
}

function docesDoCombo(tamanho: "BENTO" | "P" | "M" | "G" | null): ItemDoceParsed[] {
  if (tamanho === "P") return [{ sabor: BRIGADEIRO_AO_LEITE, quantidade: 30 }];
  if (tamanho === "M")
    return [
      { sabor: BRIGADEIRO_AO_LEITE, quantidade: 30 },
      { sabor: "Beijinho", quantidade: 30 },
    ];
  if (tamanho === "G")
    return [
      { sabor: BRIGADEIRO_AO_LEITE, quantidade: 50 },
      { sabor: "Beijinho", quantidade: 50 },
    ];
  return [];
}



/** Dia da etapa, pelos prazos guardados no pedido (ou os de antes do cadastro). */
function dataDaEtapa(p: Pedido, etapa: keyof Prazos): string {
  return addDays(p.data_entrega, -(p.regras?.prazos?.[etapa] ?? PRAZOS_PADRAO[etapa]));
}

function fmtReceitasDoce(receitas: number): string {
  const rec = Math.round(receitas * 100) / 100;
  if (rec === 0) return "";
  if (Number.isInteger(rec)) return `${rec} receita${rec > 1 ? "s" : ""}`;
  return `${rec.toFixed(2).replace(/\.?0+$/, "").replace(".", ",")} receita${rec > 1 ? "s" : ""}`;
}

/**
 * Gera as tarefas a partir dos pedidos. Filtra pedidos cancelados/entregues fora.
 */
export function gerarTarefas(pedidos: Pedido[]): Tarefa[] {
  const tarefas: Tarefa[] = [];
  const ativos = pedidos.filter((p) => {
    const s = (p.status ?? "").toLowerCase();
    return s !== "cancelado" && s !== "entregue" && s !== "excluido";
  });

  // ---- Tarefas de bolo (per-pedido) ----
  for (const p of ativos) {
    const tipo = (p.tipo_produto ?? "").toLowerCase().replace(/\s*\+\s*/g, "_").replace(/\s+/g, "_");
    const ehBolo = tipo === "bolo" || tipo === "combo" || tipo === "bolo_doces";
    if (!ehBolo) continue;
    // Pedidos anteriores ao cadastro editável não têm `regras`: valem as antigas.
    const regras = p.regras;
    const padrao = normalizaTamanhoBolo(p.tamanho, tipo);
    const tamanho = regras?.tamanho ?? padrao;
    const receitas = regras?.receitas ?? (padrao ? receitasPorTamanho(padrao) : null);
    if (!tamanho || receitas === null) continue;
    const adicionais = regras?.adicionais;
    const ehAdicional = adicionais ? (r: string) => adicionais.includes(r) : isAdicional;
    const cliente = p.nome_cliente;
    const massa = p.massa ?? "";
    const dEntrega = p.data_entrega;
    const recheios = [...(p.recheios ?? [])].sort().join(",");
    const chave = (etapa: Etapa, ...conteudo: string[]) => `${etapa}:${p.id}|${[dEntrega, tamanho, ...conteudo].join("|")}`;

    tarefas.push({
      id: `massa:${p.id}`,
      chave: chave("massa", massa),
      etapa: "massa",
      data: dataDaEtapa(p, "massa"),
      titulo: `Massa ${tamanho}${massa ? " " + massa : ""}`,
      cliente,
      pedido_id: p.id,
    });

    tarefas.push({
      id: `recheio:${p.id}`,
      chave: chave("recheio", String(receitas), recheios),
      etapa: "recheio",
      data: dataDaEtapa(p, "recheio"),
      titulo: `Recheio bolo ${tamanho}`,
      descricao: descreveRecheio(p.recheios, receitas, ehAdicional),
      cliente,
      pedido_id: p.id,
    });

    tarefas.push({
      id: `montagem:${p.id}`,
      chave: chave("montagem", massa, recheios),
      etapa: "montagem",
      data: dataDaEtapa(p, "montagem"),
      titulo: `Montar bolo ${tamanho}`,
      cliente,
      pedido_id: p.id,
    });

    tarefas.push({
      id: `finalizacao:${p.id}`,
      chave: chave("finalizacao", massa, recheios),
      etapa: "finalizacao",
      data: dataDaEtapa(p, "finalizacao"),
      titulo: `Decorar bolo ${tamanho}`,
      cliente,
      pedido_id: p.id,
    });
  }

  // ---- Tarefas de doces (agregadas por dia + sabor) ----
  // map key = etapa|data|sabor
  type Acc = {
    etapa: Etapa;
    data: string;
    sabor: string;
    total: number;
    /** Soma por pedido, porque o rendimento da receita pode mudar entre eles. */
    receitas: number;
    origens: Origem[];
  };
  const mapa = new Map<string, Acc>();

  for (const p of ativos) {
    const tipo = (p.tipo_produto ?? "").toLowerCase().replace(/\s*\+\s*/g, "_").replace(/\s+/g, "_");
    const temDoces = tipo === "doce" || tipo === "bolo_doces" || tipo === "combo";
    if (!temDoces) continue;
    let itens: ItemDoceParsed[];
    if (tipo === "combo") {
      itens = p.regras?.doces ?? docesDoCombo(normalizaTamanhoBolo(p.tamanho, tipo));
    } else {
      itens = parseSaborDoces(p.sabor_doces, p.quantidade);
    }
    if (itens.length === 0) continue;
    const dEntrega = p.data_entrega;
    const porReceita = p.regras?.docesPorReceita ?? DOCES_POR_RECEITA_PADRAO;

    for (const item of itens) {
      if (!item.quantidade) continue;
      const sabor = nomeDoce(item.sabor);
      for (const etapa of ["doce_fazer", "doce_enrolar"] as const) {
        const data = dataDaEtapa(p, etapa);
        const key = `${etapa}|${data}|${sabor.toLowerCase()}`;
        const acc = mapa.get(key) ?? { etapa, data, sabor, total: 0, receitas: 0, origens: [] };
        mapa.set(key, acc);
        acc.total += item.quantidade;
        acc.receitas += item.quantidade / porReceita;
        // Uma origem por pedido, mesmo que o sabor apareça duas vezes nele.
        let origem = acc.origens.find((o) => o.pedido_id === p.id);
        if (!origem) {
          origem = { pedido_id: p.id, cliente: p.nome_cliente, quantidade: 0, data_entrega: dEntrega, chave: "", pedido_criado_em: p.created_at, id_antigo: `${etapa}:${data}:${item.sabor.toLowerCase()}` };
          acc.origens.push(origem);
        }
        origem.quantidade += item.quantidade;
        origem.chave = `${etapa}:${p.id}|${[dEntrega, sabor.toLowerCase(), origem.quantidade].join("|")}`;
      }
    }
  }

  tarefas.push(...tarefasDeOutros(ativos));

  for (const acc of mapa.values()) {
    const verbo = acc.etapa === "doce_fazer" ? "Fazer" : "Enrolar";
    const receitas = acc.etapa === "doce_fazer" ? fmtReceitasDoce(acc.receitas) : "";
    tarefas.push({
      id: `${acc.etapa}:${acc.data}:${acc.sabor.toLowerCase()}`,
      etapa: acc.etapa,
      data: acc.data,
      titulo: `${verbo} ${acc.total} ${acc.sabor}`,
      descricao: receitas || undefined,
      origens: acc.origens,
      pedido_id: null,
    });
  }

  return tarefas;
}

function chaveOutro(p: Pedido, produto: string, passo: string): string {
  return `outro:${p.id}|${[p.data_entrega, produto.toLowerCase(), passo.toLowerCase(), p.quantidade || 1].join("|")}`;
}

/** Ao renomear um produto, leva as marcações dos pedidos para as chaves com o nome novo. */
export function marcacoesRenomeadas<T extends StatusTarefa & { tarefa_id: string }>(
  pedidos: Pedido[],
  novoNome: string,
  status: readonly T[],
): Array<StatusTarefa & { tarefa_id: string; pedido_id: string }> {
  const porChave = new Map(status.map((s) => [s.tarefa_id, s]));
  return pedidos.flatMap((p) =>
    (p.etapas ?? []).flatMap((passo) => {
      const antiga = porChave.get(chaveOutro(p, p.produto_outro?.trim() ?? "", passo.nome));
      if (!antiga) return [];
      const { feito, feito_em } = antiga;
      return [{ tarefa_id: chaveOutro(p, novoNome, passo.nome), pedido_id: p.id, feito, feito_em }];
    }),
  );
}

/** Produtos "Outro": as etapas vêm do pedido e são somadas por dia, produto e etapa. */
function tarefasDeOutros(pedidos: Pedido[]): Tarefa[] {
  const mapa = new Map<string, Tarefa & { origens: Origem[]; produto: string; passo: string }>();
  for (const p of pedidos) {
    const produto = p.produto_outro?.trim();
    if ((p.tipo_produto ?? "").toLowerCase() !== "outro" || !produto) continue;
    const quantidade = p.quantidade || 1;
    for (const passo of p.etapas ?? []) {
      const data = addDays(p.data_entrega, -passo.dias);
      const nome = passo.nome.toLowerCase();
      const id = `outro:${data}:${produto.toLowerCase()}:${nome}`;
      const tarefa = mapa.get(id) ?? { id, etapa: "outro" as const, data, titulo: "", pedido_id: null, origens: [], produto, passo: passo.nome };
      mapa.set(id, tarefa);
      tarefa.origens.push({
        pedido_id: p.id,
        cliente: p.nome_cliente,
        quantidade,
        data_entrega: p.data_entrega,
        chave: chaveOutro(p, produto, passo.nome),
        pedido_criado_em: p.created_at,
        id_antigo: id,
      });
    }
  }
  return [...mapa.values()].map(({ produto, passo, ...tarefa }) => {
    const total = tarefa.origens.reduce((soma, o) => soma + o.quantidade, 0);
    return { ...tarefa, titulo: `${passo}: ${total} ${produto}` };
  });
}

/**
 * A chave atual vale mais que a antiga (só o id), usada antes de a marcação
 * considerar o conteúdo. A antiga continua valendo para não reabrir o que já foi feito.
 */
export function tarefaFeita(t: Tarefa, status: ReadonlyMap<string, StatusTarefa>): boolean {
  if (t.origens) return t.origens.every((o) => origemFeita(o, status));
  const atual = t.chave ? status.get(t.chave) : undefined;
  return !!(atual ?? status.get(t.id))?.feito;
}

export function origemFeita(o: Origem, status: ReadonlyMap<string, StatusTarefa>): boolean {
  const atual = status.get(o.chave);
  if (atual) return atual.feito;
  // A marcação antiga era do sabor no dia: não cobre pedidos criados depois dela.
  const antiga = status.get(o.id_antigo);
  return !!antiga?.feito && !!antiga.feito_em && Date.parse(o.pedido_criado_em) <= Date.parse(antiga.feito_em);
}

/** Linhas a gravar ao marcar ou desmarcar uma tarefa automática. */
export function chavesDaTarefa(t: Tarefa): Array<{ tarefa_id: string; pedido_id: string | null }> {
  if (t.origens) return t.origens.map((o) => ({ tarefa_id: o.chave, pedido_id: o.pedido_id }));
  return [{ tarefa_id: t.chave ?? t.id, pedido_id: t.pedido_id ?? null }];
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function diffDias(iso: string): number {
  const hoje = new Date(todayISO() + "T00:00:00").getTime();
  const d = new Date(iso + "T00:00:00").getTime();
  return Math.round((d - hoje) / (1000 * 60 * 60 * 24));
}

export function labelDia(iso: string): string {
  const diff = diffDias(iso);
  if (diff < 0) return `Atrasado · ${formatBR(iso)}`;
  if (diff === 0) return `Hoje · ${formatBR(iso)}`;
  if (diff === 1) return `Amanhã · ${formatBR(iso)}`;
  return `${capitalize(weekday(iso))} · ${formatBR(iso)}`;
}

function formatBR(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(d);
}
function weekday(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return new Intl.DateTimeFormat("pt-BR", { weekday: "long" }).format(d);
}
function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
