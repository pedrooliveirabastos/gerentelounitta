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

export type Tarefa = {
  id: string; // deterministic
  etapa: Etapa;
  data: string; // YYYY-MM-DD
  titulo: string;
  descricao?: string;
  cliente?: string;
  pedido_id?: string | null;
  /** Para tarefas agregadas (doces) — lista de origens */
  origens?: Array<{ pedido_id: string; cliente: string; quantidade: number; data_entrega: string }>;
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

function receitasPorTamanho(tamanho: "BENTO" | "P" | "M" | "G", tipo: string | null | undefined): number {
  if (tipo === "combo") return 1;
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

function descreveRecheio(recheios: string[] | null | undefined, tamanho: "BENTO" | "P" | "M" | "G", tipo: string): string {
  const lista = recheios ?? [];
  const base = lista.filter((r) => !isAdicional(r));
  const adicionais = lista.filter((r) => isAdicional(r));
  const totalReceitas = receitasPorTamanho(tamanho, tipo);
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


type ItemDoceParsed = { sabor: string; quantidade: number };

function parseSaborDoces(saborDoces: string | null | undefined, quantidade: number | null | undefined): ItemDoceParsed[] {
  const s = (saborDoces ?? "").trim();
  if (!s) return [];
  const parts = s.split(/\s*[,+]\s*|\s+e\s+/i).map((p) => p.trim()).filter(Boolean);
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
  if (tamanho === "P") return [{ sabor: "Brigadeiro chocolate ao leite", quantidade: 30 }];
  if (tamanho === "M")
    return [
      { sabor: "Brigadeiro chocolate ao leite", quantidade: 30 },
      { sabor: "Beijinho", quantidade: 30 },
    ];
  if (tamanho === "G")
    return [
      { sabor: "Brigadeiro chocolate ao leite", quantidade: 50 },
      { sabor: "Beijinho", quantidade: 50 },
    ];
  return [];
}



function fmtReceitasDoce(qtd: number): string {
  const rec = qtd / 20;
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
    const tamanho = normalizaTamanhoBolo(p.tamanho, tipo);
    if (!tamanho) continue;
    const cliente = p.nome_cliente;
    const massa = p.massa ?? "";
    const dEntrega = p.data_entrega;

    // Massa — D-3
    tarefas.push({
      id: `massa:${p.id}`,
      etapa: "massa",
      data: addDays(dEntrega, -3),
      titulo: `Massa ${tamanho}${massa ? " " + massa : ""}`,
      cliente,
      pedido_id: p.id,
    });

    // Recheio — D-3
    tarefas.push({
      id: `recheio:${p.id}`,
      etapa: "recheio",
      data: addDays(dEntrega, -3),
      titulo: `Recheio bolo ${tamanho}`,
      descricao: descreveRecheio(p.recheios, tamanho, tipo),
      cliente,
      pedido_id: p.id,
    });

    // Montagem — D-2
    tarefas.push({
      id: `montagem:${p.id}`,
      etapa: "montagem",
      data: addDays(dEntrega, -2),
      titulo: `Montar bolo ${tamanho}`,
      cliente,
      pedido_id: p.id,
    });

    // Finalização — D-1
    tarefas.push({
      id: `finalizacao:${p.id}`,
      etapa: "finalizacao",
      data: addDays(dEntrega, -1),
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
    origens: Array<{ pedido_id: string; cliente: string; quantidade: number; data_entrega: string }>;
  };
  const mapa = new Map<string, Acc>();

  for (const p of ativos) {
    const tipo = (p.tipo_produto ?? "").toLowerCase().replace(/\s*\+\s*/g, "_").replace(/\s+/g, "_");
    const temDoces = tipo === "doce" || tipo === "bolo_doces" || tipo === "combo";
    if (!temDoces) continue;
    let itens: ItemDoceParsed[];
    if (tipo === "combo") {
      const tam = normalizaTamanhoBolo(p.tamanho, tipo);
      itens = docesDoCombo(tam);
    } else {
      itens = parseSaborDoces(p.sabor_doces, p.quantidade);
    }
    if (itens.length === 0) continue;
    const dEntrega = p.data_entrega;
    const dataFazer = addDays(dEntrega, -2);
    const dataEnrolar = addDays(dEntrega, -1);

    for (const item of itens) {
      if (!item.quantidade) continue;
      for (const [etapa, data] of [
        ["doce_fazer", dataFazer],
        ["doce_enrolar", dataEnrolar],
      ] as const) {
        const key = `${etapa}|${data}|${item.sabor.toLowerCase()}`;
        const cur = mapa.get(key);
        if (cur) {
          cur.total += item.quantidade;
          cur.origens.push({ pedido_id: p.id, cliente: p.nome_cliente, quantidade: item.quantidade, data_entrega: dEntrega });
        } else {
          mapa.set(key, {
            etapa,
            data,
            sabor: item.sabor,
            total: item.quantidade,
            origens: [{ pedido_id: p.id, cliente: p.nome_cliente, quantidade: item.quantidade, data_entrega: dEntrega }],
          });
        }
      }
    }
  }

  for (const acc of mapa.values()) {
    const verbo = acc.etapa === "doce_fazer" ? "Fazer" : "Enrolar";
    const receitas = acc.etapa === "doce_fazer" ? fmtReceitasDoce(acc.total) : "";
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
