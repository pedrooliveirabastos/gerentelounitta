/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import { acharProduto, lerPassos, mesmosPassos, validarPassos } from "./produtos";
import type { Pedido } from "./queries";
import { chavesDaTarefa, gerarTarefas, marcacoesRenomeadas, tarefaFeita } from "./todo";

const brownie = (id: string, quantidade: number, dados: Partial<Pedido> = {}) =>
  ({
    id,
    nome_cliente: `Cliente ${id}`,
    status: "novo",
    tipo_produto: "Outro",
    produto_outro: "Brownie",
    quantidade,
    etapas: [
      { nome: "Fazer massa", dias: 2 },
      { nome: "Assar", dias: 1 },
    ],
    data_entrega: "2026-12-20",
    created_at: "2026-12-10T10:00:00Z",
    ...dados,
  }) as Pedido;

describe('To Do de produtos "Outro"', () => {
  test("cada etapa vira uma tarefa nos dias antes da entrega", () => {
    expect(gerarTarefas([brownie("a", 12)]).map((t) => [t.data, t.etapa, t.titulo])).toEqual([
      ["2026-12-18", "outro", "Fazer massa: 12 Brownie"],
      ["2026-12-19", "outro", "Assar: 12 Brownie"],
    ]);
  });

  test("soma no mesmo dia e reabre quando entra pedido novo", () => {
    const [antes] = gerarTarefas([brownie("a", 12)]);
    const status = new Map(chavesDaTarefa(antes).map((c) => [c.tarefa_id, { feito: true, feito_em: null }]));
    const [depois] = gerarTarefas([brownie("a", 12), brownie("b", 12)]);
    expect(depois.titulo).toBe("Fazer massa: 24 Brownie");
    expect(tarefaFeita(antes, status)).toBe(true);
    expect(tarefaFeita(depois, status)).toBe(false);
  });

  test("0 dias cai no dia da entrega; entregue não gera tarefa", () => {
    const etapas = [{ nome: "Embalar", dias: 0 }];
    expect(gerarTarefas([brownie("a", 1, { etapas })])[0].data).toBe("2026-12-20");
    expect(gerarTarefas([brownie("a", 1, { status: "entregue" })])).toEqual([]);
  });
});

describe("cadastro de produto e etapas", () => {
  test("acha o produto ignorando acentos e maiúsculas", () => {
    const produtos = [{ id: "1", nome: "Pão de mel", etapas: [] }];
    expect(acharProduto(produtos, " pao  DE mel ")?.id).toBe("1");
    expect(acharProduto(produtos, "Pão")).toBeUndefined();
  });

  test("valida as etapas e ignora linhas em branco", () => {
    const vazia = { nome: "", dias: "" };
    expect(validarPassos([vazia])).not.toBeNull();
    expect(validarPassos([{ nome: "Assar", dias: "" }])).not.toBeNull();
    expect(validarPassos([{ nome: "Assar", dias: "1" }, { nome: "assar", dias: "2" }])).not.toBeNull();
    expect(validarPassos([{ nome: "Assar", dias: "0" }, vazia])).toBeNull();
    expect(lerPassos([{ nome: " Assar ", dias: "0" }, vazia])).toEqual([{ nome: "Assar", dias: 0 }]);
  });
});

test("renomear o produto mantém o que já estava marcado", () => {
  const antes = brownie("a", 12);
  const status = chavesDaTarefa(gerarTarefas([antes])[0]).map((c) => ({ ...c, feito: true, feito_em: null }));
  const novas = marcacoesRenomeadas([antes], "Brownie recheado", status);
  const [massa, assar] = gerarTarefas([brownie("a", 12, { produto_outro: "Brownie recheado" })]);
  const mapa = new Map(novas.map((m) => [m.tarefa_id, m]));
  expect(tarefaFeita(massa, mapa)).toBe(true);
  expect(tarefaFeita(assar, mapa)).toBe(false);
});

test("etapas iguais vindas do banco, com as chaves em outra ordem, não contam como alteração", () => {
  expect(mesmosPassos([{ nome: "Assar", dias: 1 }], [{ dias: 1, nome: "Assar" }])).toBe(true);
  expect(mesmosPassos([{ nome: "Assar", dias: 2 }], [{ dias: 1, nome: "Assar" }])).toBe(false);
});
