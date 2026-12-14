import type { PassoProducao, Produto } from "./queries";

/** Etapa como está sendo digitada no formulário. */
export type PassoForm = { nome: string; dias: string };

const normalizar = (s: string) =>
  s.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");

/** Acha o produto pelo nome, ignorando acentos, maiúsculas e espaços. */
export function acharProduto(produtos: readonly Produto[], nome: string): Produto | undefined {
  const alvo = normalizar(nome);
  return alvo ? produtos.find((p) => normalizar(p.nome) === alvo) : undefined;
}

/** Compara campo a campo: o banco não preserva a ordem das chaves do JSON. */
export function mesmosPassos(a: readonly PassoProducao[], b: readonly PassoProducao[] | null | undefined): boolean {
  return !!b && a.length === b.length && a.every((p, i) => p.nome === b[i].nome && p.dias === b[i].dias);
}

export function passosParaForm(passos: PassoProducao[] | null | undefined): PassoForm[] {
  if (!passos?.length) return [{ nome: "", dias: "" }];
  return passos.map((p) => ({ nome: p.nome, dias: String(p.dias) }));
}

export const passoVazio = (p: PassoForm) => !p.nome.trim() && !p.dias;

/** Devolve a mensagem de erro, ou null se as etapas podem ser salvas. Linhas em branco são ignoradas. */
export function validarPassos(passos: readonly PassoForm[]): string | null {
  const preenchidos = passos.filter((p) => !passoVazio(p));
  if (preenchidos.length === 0) return "Adicione ao menos uma etapa do To Do";
  if (preenchidos.some((p) => !p.nome.trim())) return "Informe o nome de todas as etapas";
  if (preenchidos.some((p) => !p.dias)) return "Informe quantos dias antes em todas as etapas";
  const nomes = preenchidos.map((p) => normalizar(p.nome));
  if (new Set(nomes).size !== nomes.length) return "Há etapas com o mesmo nome";
  return null;
}

export function lerPassos(passos: readonly PassoForm[]): PassoProducao[] {
  return passos.filter((p) => !passoVazio(p)).map((p) => ({ nome: p.nome.trim(), dias: Number(p.dias) }));
}
