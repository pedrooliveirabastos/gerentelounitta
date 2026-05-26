export const brl = (value: number | string | null | undefined) => {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number.isFinite(n) ? n : 0);
};

export const formatDate = (iso: string | Date) => {
  const d = typeof iso === "string" ? new Date(iso + (iso.length === 10 ? "T00:00:00" : "")) : iso;
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(d);
};

export const formatDateLong = (iso: string | Date) => {
  const d = typeof iso === "string" ? new Date(iso + (iso.length === 10 ? "T00:00:00" : "")) : iso;
  return new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "2-digit",
    month: "long",
  }).format(d);
};

export const startOfWeek = (d = new Date()) => {
  const date = new Date(d);
  const day = date.getDay(); // 0 Sun
  const diff = (day === 0 ? -6 : 1) - day; // monday as start
  date.setDate(date.getDate() + diff);
  date.setHours(0, 0, 0, 0);
  return date;
};

export const endOfWeek = (d = new Date()) => {
  const s = startOfWeek(d);
  const e = new Date(s);
  e.setDate(s.getDate() + 6);
  e.setHours(23, 59, 59, 999);
  return e;
};

export const startOfMonth = (d = new Date()) => {
  const date = new Date(d.getFullYear(), d.getMonth(), 1);
  return date;
};

export const endOfMonth = (d = new Date()) => {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
};

export const toISODate = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

/** Formata centavos (number inteiro) como "1.234,56" — sem prefixo R$. */
export const formatCentsBR = (cents: number): string => {
  const n = Math.max(0, Math.round(cents));
  const intPart = Math.floor(n / 100).toString();
  const dec = (n % 100).toString().padStart(2, "0");
  const withThousands = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${withThousands},${dec}`;
};

/** Extrai apenas dígitos de uma string e devolve em centavos. */
export const parseCurrencyToCents = (raw: string): number => {
  const digits = raw.replace(/\D/g, "");
  return digits ? parseInt(digits, 10) : 0;
};

/** Converte centavos → reais (number com 2 casas). */
export const centsToReais = (cents: number): number => Math.round(cents) / 100;

/** Converte reais (number) → centavos. */
export const reaisToCents = (reais: number): number => Math.round(reais * 100);
