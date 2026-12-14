/**
 * Cadastro dos itens de Bolo, Doce e Combo, editável na tela Produtos.
 * Cada pedido guarda em `regras` o que vale para ele, então mudar o cadastro
 * só afeta pedidos novos (ou pedidos cujo produto for alterado).
 */

export type TamanhoBolo = { nome: string; receitas: number };
export type Recheio = { nome: string; adicional: boolean };
export type DoceCombo = { sabor: string; quantidade: number };
export type Combo = { nome: string; tamanho: string; doces: DoceCombo[] };

/** Dias antes da entrega em que cada etapa fixa entra no To Do (0 = no dia). */
export type Prazos = {
  massa: number;
  recheio: number;
  montagem: number;
  finalizacao: number;
  doce_fazer: number;
  doce_enrolar: number;
};

export const PRAZOS_PADRAO: Prazos = {
  massa: 3,
  recheio: 3,
  montagem: 2,
  finalizacao: 1,
  doce_fazer: 2,
  doce_enrolar: 1,
};

export const DOCES_POR_RECEITA_PADRAO = 20;

export type Catalogo = {
  tamanhos: TamanhoBolo[];
  massas: string[];
  recheios: Recheio[];
  sabores: string[];
  combos: Combo[];
  prazos: Prazos;
  docesPorReceita: number;
};

/** Retrato das regras no momento do lançamento. */
export type RegrasPedido = {
  tamanho?: string;
  receitas?: number;
  adicionais?: string[];
  doces?: DoceCombo[];
  prazos?: Prazos;
  docesPorReceita?: number;
};

const AO_LEITE = "Brigadeiro chocolate ao leite";
const recheios = (adicional: boolean, ...nomes: string[]): Recheio[] =>
  nomes.map((nome) => ({ nome, adicional }));

/** Valores que estavam fixos no código; valem enquanto nada for salvo. */
export const CATALOGO_PADRAO: Catalogo = {
  tamanhos: [
    { nome: "Bentô", receitas: 0.5 },
    { nome: "P", receitas: 1 },
    { nome: "M", receitas: 2 },
    { nome: "G", receitas: 4 },
  ],
  massas: ["Baunilha", "Chocolate"],
  recheios: [
    ...recheios(false, "Chocolate ao leite", "Chocolate branco"),
    ...recheios(true, "Geleia de frutas vermelhas", "Geleia de morango"),
    ...recheios(false, "Coco", "Doce de leite", "Brigadeiro de cacau", "Oreo", "Pistache"),
    ...recheios(false, "Nozes", "Ninho"),
    ...recheios(true, "Nutella"),
    ...recheios(false, "Quatro leites", "Coco queimado", "Caramelo salgado", "Kinder Bueno", "Suflair"),
  ],
  sabores: [
    AO_LEITE, "Brigadeiro branco", "Brigadeiro de cacau", "Casadinho", "Beijinho",
    "Oreo", "Paçoca", "Coco queimado", "Pistache", "Ninho com Nutella",
    "Nozes", "Churros", "Bicho de pé", "Cajuzinho",
  ],
  combos: [
    { nome: "Combo P", tamanho: "P", doces: [{ sabor: AO_LEITE, quantidade: 30 }] },
    {
      nome: "Combo M",
      tamanho: "M",
      doces: [{ sabor: AO_LEITE, quantidade: 30 }, { sabor: "Beijinho", quantidade: 30 }],
    },
    {
      nome: "Combo G",
      tamanho: "G",
      doces: [{ sabor: AO_LEITE, quantidade: 50 }, { sabor: "Beijinho", quantidade: 50 }],
    },
  ],
  prazos: PRAZOS_PADRAO,
  docesPorReceita: DOCES_POR_RECEITA_PADRAO,
};

/** Como o tamanho aparece nas tarefas: "Bentô" vira "BENTO". */
export const rotuloTamanho = (nome: string) =>
  nome.trim().normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();

export function montarRegras(
  catalogo: Catalogo,
  pedido: { tipo: string; tamanho: string; recheios: string[] },
  /** Regras que o pedido já tinha, se o tipo e o tamanho não mudaram. */
  anteriores?: RegrasPedido | null,
): RegrasPedido | null {
  const { tipo } = pedido;
  const gerais = { prazos: catalogo.prazos, docesPorReceita: catalogo.docesPorReceita };
  if (tipo === "doce") return gerais;
  if (tipo !== "bolo" && tipo !== "combo" && tipo !== "bolo_doces") return null;
  const combo = tipo === "combo" ? catalogo.combos.find((c) => c.nome === pedido.tamanho) : undefined;
  const nomeTamanho = tipo === "combo" ? combo?.tamanho : pedido.tamanho;
  const tamanho = catalogo.tamanhos.find((t) => t.nome === nomeTamanho);
  const adicionais = pedido.recheios.filter((r) => {
    const cadastrado = catalogo.recheios.find((c) => c.nome === r);
    // Recheio excluído do cadastro mantém o que o pedido já sabia sobre ele.
    return cadastrado ? cadastrado.adicional : !!anteriores?.adicionais?.includes(r);
  });
  // Item fora do cadastro (excluído depois): mantém o que o pedido tinha.
  if (!tamanho) return anteriores ? { ...anteriores, adicionais } : null;
  return {
    tamanho: rotuloTamanho(tamanho.nome),
    receitas: tamanho.receitas,
    adicionais,
    ...(combo ? { doces: combo.doces } : {}),
    ...gerais,
  };
}

/** Pedido já lançado continua com os prazos e o rendimento com que nasceu. */
export function manterPrazos(
  novas: RegrasPedido | null,
  antigas: RegrasPedido | null | undefined,
): RegrasPedido | null {
  const { prazos: _p, docesPorReceita: _d, ...resto } = novas ?? {};
  const regras: RegrasPedido = {
    ...resto,
    ...(antigas?.prazos ? { prazos: antigas.prazos } : {}),
    ...(antigas?.docesPorReceita ? { docesPorReceita: antigas.docesPorReceita } : {}),
  };
  return Object.keys(regras).length > 0 ? regras : null;
}

/** `,` e `+` separam os doces no texto do pedido, e `|` separa as marcações. */
const INVALIDOS = /[,+|]/;

function validarNomes(nomes: string[], lista: string): string | null {
  if (nomes.length === 0) return `Deixe ao menos um item em ${lista}`;
  if (nomes.some((n) => !n.trim())) return `Há um item sem nome em ${lista}`;
  if (nomes.some((n) => INVALIDOS.test(n))) return 'Os nomes não podem ter ",", "+" ou "|"';
  if (new Set(nomes.map(rotuloTamanho)).size !== nomes.length) return `Há nomes repetidos em ${lista}`;
  return null;
}

export function validarCatalogo(c: Catalogo): string | null {
  const erro =
    validarNomes(c.tamanhos.map((t) => t.nome), "tamanhos") ??
    validarNomes(c.massas, "massas") ??
    validarNomes(c.recheios.map((r) => r.nome), "recheios") ??
    validarNomes(c.sabores, "sabores") ??
    validarNomes(c.combos.map((x) => x.nome), "combos");
  if (erro) return erro;
  if (c.tamanhos.some((t) => !(t.receitas > 0))) return "Informe as receitas de recheio de cada tamanho";
  if (Object.values(c.prazos).some((d) => !(Number.isInteger(d) && d >= 0))) {
    return "Informe os dias de cada etapa (0 = no dia da entrega)";
  }
  if (!(Number.isInteger(c.docesPorReceita) && c.docesPorReceita > 0)) {
    return "Informe quantos doces rende uma receita";
  }
  for (const combo of c.combos) {
    if (!c.tamanhos.some((t) => t.nome === combo.tamanho)) return `Escolha o tamanho do bolo do ${combo.nome}`;
    if (combo.doces.some((d) => !d.sabor || !(d.quantidade > 0))) return `Complete os doces do ${combo.nome}`;
    if (new Set(combo.doces.map((d) => d.sabor)).size !== combo.doces.length) {
      return `Sabor repetido no ${combo.nome}`;
    }
  }
  return null;
}

/** Leva para os combos o novo nome de um tamanho ou sabor renomeado. */
export function propagarNomes(
  catalogo: Catalogo,
  renomeados: ReadonlyMap<string, string>,
  campo: "tamanho" | "sabor",
): Catalogo {
  const novo = (nome: string) => renomeados.get(nome) ?? nome;
  return {
    ...catalogo,
    combos: catalogo.combos.map((c) =>
      campo === "tamanho"
        ? { ...c, tamanho: novo(c.tamanho) }
        : { ...c, doces: c.doces.map((d) => ({ ...d, sabor: novo(d.sabor) })) },
    ),
  };
}
