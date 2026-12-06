/** Minúsculas e sem acentos, para comparar textos em buscas ("José" == "jose"). */
export function normalizeText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Verdadeiro se o termo (já digitado pelo usuário) aparece em algum dos campos. Termo vazio casa tudo. */
export function matchesSearch(term: string, ...fields: (string | null | undefined)[]): boolean {
  const t = normalizeText(term).trim();
  if (!t) return true;
  return fields.some((f) => normalizeText(f).includes(t));
}
