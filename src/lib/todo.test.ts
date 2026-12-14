/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import type { Pedido } from "./queries";
import { chavesDaTarefa, gerarTarefas, tarefaFeita, type StatusTarefa, type Tarefa } from "./todo";

const pedido = (dados: Partial<Pedido>) =>
  ({
    id: "a",
    nome_cliente: "Cliente",
    status: "novo",
    data_entrega: "2026-12-20",
    created_at: "2026-12-10T10:00:00Z",
    ...dados,
  }) as Pedido;

const bolo = (dados: Partial<Pedido> = {}) =>
  pedido({ tipo_produto: "Bolo", tamanho: "P", massa: "Chocolate", recheios: ["Coco", "Oreo"], ...dados });
const doce = (id: string, qtd: number, dados: Partial<Pedido> = {}) =>
  pedido({ id, tipo_produto: "Doce", sabor_doces: `${qtd}x Beijinho`, ...dados });

const tarefa = (pedidos: Pedido[], etapa: Tarefa["etapa"]) => gerarTarefas(pedidos).find((t) => t.etapa === etapa)!;

const marcar = (t: Tarefa, feito = true) =>
  new Map<string, StatusTarefa>(
    chavesDaTarefa(t).map((c) => [c.tarefa_id, { feito, feito_em: "2026-12-12T10:00:00Z" }]),
  );

describe("marcação das tarefas de doces", () => {
  test("pedido novo no mesmo dia e sabor reabre a tarefa somada", () => {
    const status = marcar(tarefa([doce("a", 30)], "doce_fazer"));
    expect(tarefaFeita(tarefa([doce("a", 30)], "doce_fazer"), status)).toBe(true);
    expect(tarefaFeita(tarefa([doce("a", 30), doce("b", 30)], "doce_fazer"), status)).toBe(false);
  });

  test("mudar a quantidade ou a data do pedido desmarca", () => {
    const status = marcar(tarefa([doce("a", 30)], "doce_fazer"));
    expect(tarefaFeita(tarefa([doce("a", 40)], "doce_fazer"), status)).toBe(false);
    expect(tarefaFeita(tarefa([doce("a", 30, { data_entrega: "2026-12-21" })], "doce_fazer"), status)).toBe(false);
  });

  test("marcação antiga vale só para pedidos que já existiam", () => {
    const antes = tarefa([doce("a", 30)], "doce_fazer");
    const status = new Map([[antes.id, { feito: true, feito_em: "2026-12-12T10:00:00+00:00" }]]);
    const depois = doce("b", 30, { created_at: "2026-12-13T10:00:00Z" });
    expect(tarefaFeita(antes, status)).toBe(true);
    expect(tarefaFeita(tarefa([doce("a", 30), depois], "doce_fazer"), status)).toBe(false);
  });

  test("desmarcar prevalece sobre a marcação antiga", () => {
    const t = tarefa([doce("a", 30)], "doce_fazer");
    const status = marcar(t, false);
    status.set(t.id, { feito: true, feito_em: "2026-12-12T10:00:00Z" });
    expect(tarefaFeita(t, status)).toBe(false);
  });
});

describe("marcação das tarefas de bolo", () => {
  test.each([
    ["tamanho", { tamanho: "G" }],
    ["massa", { massa: "Baunilha" }],
    ["data de entrega", { data_entrega: "2026-12-21" }],
  ])("mudar %s desmarca a massa", (_campo, mudanca) => {
    const status = marcar(tarefa([bolo()], "massa"));
    expect(tarefaFeita(tarefa([bolo(mudanca)], "massa"), status)).toBe(false);
  });

  test("trocar o recheio desmarca o recheio e mantém a massa", () => {
    const massa = marcar(tarefa([bolo()], "massa"));
    const recheio = marcar(tarefa([bolo()], "recheio"));
    const novo = bolo({ recheios: ["Nozes"] });
    expect(tarefaFeita(tarefa([novo], "massa"), massa)).toBe(true);
    expect(tarefaFeita(tarefa([novo], "recheio"), recheio)).toBe(false);
  });

  test("ordem dos recheios e pagamento não desmarcam", () => {
    const status = marcar(tarefa([bolo()], "recheio"));
    const mesmo = bolo({ recheios: ["Oreo", "Coco"], valor_recebido: 100 });
    expect(tarefaFeita(tarefa([mesmo], "recheio"), status)).toBe(true);
  });

  test("marcação antiga continua valendo", () => {
    const t = tarefa([bolo()], "massa");
    expect(tarefaFeita(t, new Map([["massa:a", { feito: true, feito_em: null }]]))).toBe(true);
  });
});

describe("combo", () => {
  test.each([
    ["Combo P", "1 receita de Coco"],
    ["Combo M", "2 receitas de Coco"],
    ["Combo G", "4 receitas de Coco"],
  ])("%s usa as mesmas medidas do bolo normal", (tamanho, esperado) => {
    const combo = pedido({ tipo_produto: "Combo", tamanho, recheios: ["Coco"] });
    expect(tarefa([combo], "recheio").descricao).toBe(esperado);
  });
});

describe("brigadeiro chocolate ao leite", () => {
  const antigo = pedido({ id: "a", tipo_produto: "Doce", sabor_doces: "20x Brigadeiro tradicional" });
  const combo = pedido({ id: "b", tipo_produto: "Combo", tamanho: "Combo P" });

  test("o nome antigo soma com o brigadeiro do combo", () => {
    expect(tarefa([antigo, combo], "doce_fazer").titulo).toBe("Fazer 50 Brigadeiro chocolate ao leite");
  });

  test("marcação feita com o nome antigo continua valendo", () => {
    const status = new Map([
      ["doce_fazer:2026-12-18:brigadeiro tradicional", { feito: true, feito_em: "2026-12-12T10:00:00Z" }],
    ]);
    expect(tarefaFeita(tarefa([antigo], "doce_fazer"), status)).toBe(true);
  });
});
