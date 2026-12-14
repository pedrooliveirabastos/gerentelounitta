/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { CATALOGO_PADRAO, manterPrazos, montarRegras, validarCatalogo, type Catalogo } from "./catalogo";
import type { Pedido } from "./queries";
import { gerarTarefas } from "./todo";

const pedido = (dados: Partial<Pedido>) =>
  ({
    id: "a",
    nome_cliente: "Cliente",
    status: "novo",
    data_entrega: "2026-12-20",
    created_at: "2026-12-10T10:00:00Z",
    massa: "Chocolate",
    ...dados,
  }) as Pedido;

const comRegras = (catalogo: Catalogo, tipo: string, tamanho: string, recheios = ["Coco", "Nutella"]) =>
  pedido({
    tipo_produto: tipo === "combo" ? "Combo" : "Bolo",
    tamanho,
    recheios,
    regras: montarRegras(catalogo, { tipo, tamanho, recheios }),
  });

describe("cadastro padrão", () => {
  test.each([
    ...CATALOGO_PADRAO.tamanhos.map((t) => ["bolo", t.nome]),
    ...CATALOGO_PADRAO.combos.map((c) => ["combo", c.nome]),
  ])("%s %s gera as mesmas tarefas e chaves de um pedido sem regras", (tipo, tamanho) => {
    const novo = comRegras(CATALOGO_PADRAO, tipo, tamanho);
    expect(gerarTarefas([novo])).toEqual(gerarTarefas([{ ...novo, regras: null }]));
  });

  test("é válido", () => expect(validarCatalogo(CATALOGO_PADRAO)).toBeNull());
});

describe("cadastro editado", () => {
  const editado: Catalogo = {
    ...CATALOGO_PADRAO,
    tamanhos: [...CATALOGO_PADRAO.tamanhos, { nome: "GG", receitas: 6 }],
    recheios: [...CATALOGO_PADRAO.recheios, { nome: "Calda de caramelo", adicional: true }],
    combos: [{ nome: "Combo GG", tamanho: "GG", doces: [{ sabor: "Cajuzinho", quantidade: 80 }] }],
  };

  test("tamanho, recheio e combo novos chegam ao To Do", () => {
    const tarefas = gerarTarefas([comRegras(editado, "combo", "Combo GG", ["Coco", "Calda de caramelo"])]);
    expect(tarefas.map((t) => t.titulo)).toContain("Massa GG Chocolate");
    expect(tarefas.map((t) => t.titulo)).toContain("Fazer 80 Cajuzinho");
    expect(tarefas.find((t) => t.etapa === "recheio")?.descricao).toBe(
      "6 receitas de Coco + adicional Calda de caramelo",
    );
  });

  test("mudar o cadastro não altera pedido já lançado", () => {
    const antes = comRegras(CATALOGO_PADRAO, "combo", "Combo M");
    const tarefas = gerarTarefas([antes]);
    expect(montarRegras(editado, { tipo: "combo", tamanho: "Combo M", recheios: [] })).toBeNull();
    expect(gerarTarefas([antes])).toEqual(tarefas);
  });

  test("tamanho excluído não se perde ao editar o recheio de um pedido antigo", () => {
    const antigas = montarRegras(editado, { tipo: "bolo", tamanho: "GG", recheios: ["Coco"] });
    const novas = montarRegras(CATALOGO_PADRAO, { tipo: "bolo", tamanho: "GG", recheios: ["Nutella"] }, antigas);
    expect(novas).toMatchObject({ tamanho: "GG", receitas: 6, adicionais: ["Nutella"] });
  });

  test("recusa nomes repetidos, separadores e combo sem tamanho", () => {
    expect(validarCatalogo({ ...editado, sabores: ["Oreo", "oreo"] })).not.toBeNull();
    expect(validarCatalogo({ ...editado, massas: ["Coco, queimado"] })).not.toBeNull();
    expect(validarCatalogo({ ...editado, combos: [{ nome: "X", tamanho: "ZZ", doces: [] }] })).not.toBeNull();
  });
});

describe("prazos e rendimento", () => {
  const editado: Catalogo = {
    ...CATALOGO_PADRAO,
    prazos: { massa: 5, recheio: 4, montagem: 1, finalizacao: 0, doce_fazer: 3, doce_enrolar: 0 },
    docesPorReceita: 30,
  };
  const doce = (id: string, catalogo: Catalogo) =>
    pedido({
      id,
      tipo_produto: "Doce",
      sabor_doces: "30 Beijinho",
      regras: montarRegras(catalogo, { tipo: "doce", tamanho: "", recheios: [] }),
    });

  test("pedido novo usa os dias do cadastro, inclusive 0 = no dia", () => {
    const datas = gerarTarefas([comRegras(editado, "bolo", "P")]).map((t) => [t.etapa, t.data]);
    expect(datas).toEqual([
      ["massa", "2026-12-15"],
      ["recheio", "2026-12-16"],
      ["montagem", "2026-12-19"],
      ["finalizacao", "2026-12-20"],
    ]);
    expect(gerarTarefas([doce("a", editado)]).map((t) => t.data)).toEqual(["2026-12-17", "2026-12-20"]);
  });

  test("cada pedido soma receitas pelo seu rendimento", () => {
    const mesmoDia = { ...editado, prazos: CATALOGO_PADRAO.prazos };
    const [fazer] = gerarTarefas([doce("a", CATALOGO_PADRAO), doce("b", mesmoDia)]);
    expect(fazer.titulo).toBe("Fazer 60 Beijinho");
    expect(fazer.descricao).toBe("2,5 receitas");
  });

  test("editar um pedido já lançado não muda os prazos dele", () => {
    const novas = montarRegras(editado, { tipo: "bolo", tamanho: "P", recheios: ["Coco"] });
    expect(manterPrazos(novas, null)).toEqual({ tamanho: "P", receitas: 1, adicionais: [] });
    const nascidas = montarRegras(CATALOGO_PADRAO, { tipo: "bolo", tamanho: "P", recheios: [] });
    expect(manterPrazos(novas, nascidas)?.prazos).toEqual(CATALOGO_PADRAO.prazos);
    expect(manterPrazos(montarRegras(editado, { tipo: "doce", tamanho: "", recheios: [] }), null)).toBeNull();
  });

  test("recusa dia em branco e receita que não rende", () => {
    expect(validarCatalogo({ ...editado, prazos: { ...editado.prazos, massa: NaN } })).not.toBeNull();
    expect(validarCatalogo({ ...editado, docesPorReceita: 0 })).not.toBeNull();
    expect(validarCatalogo(editado)).toBeNull();
  });
});
