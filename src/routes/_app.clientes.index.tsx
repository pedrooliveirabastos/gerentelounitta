import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useClientes, usePedidos } from "@/lib/queries";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { brl } from "@/lib/format";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

export const Route = createFileRoute("/_app/clientes/")({
  head: () => ({ meta: [
    { title: "Clientes · Lounitta" },
    { name: "description", content: "Clientes e histórico de encomendas da Lounitta." },
    { property: "og:title", content: "Clientes · Lounitta" },
    { property: "og:description", content: "Clientes e histórico de encomendas da Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ClientesListPage,
});

type Ordenacao = "nome" | "mais_pedidos" | "maior_valor";

function ClientesListPage() {
  const { data: clientes = [], isLoading } = useClientes();
  const { data: pedidos = [] } = usePedidos();
  const [q, setQ] = useState("");
  const [ordenacao, setOrdenacao] = useState<Ordenacao>("nome");

  const stats = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const p of pedidos) {
      if (!p.cliente_id || p.status === "cancelado") continue;
      const cur = map.get(p.cliente_id) ?? { count: 0, total: 0 };
      cur.count += 1;
      cur.total += Number(p.valor_total);
      map.set(p.cliente_id, cur);
    }
    return map;
  }, [pedidos]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    const filtered = !term
      ? [...clientes]
      : clientes.filter((c) =>
          c.nome.toLowerCase().includes(term) ||
          (c.telefone ?? "").toLowerCase().includes(term),
        );

    if (ordenacao === "mais_pedidos") {
      filtered.sort((a, b) => (stats.get(b.id)?.count ?? 0) - (stats.get(a.id)?.count ?? 0));
    } else if (ordenacao === "maior_valor") {
      filtered.sort((a, b) => (stats.get(b.id)?.total ?? 0) - (stats.get(a.id)?.total ?? 0));
    } else {
      filtered.sort((a, b) => a.nome.localeCompare(b.nome));
    }
    return filtered;
  }, [clientes, q, ordenacao, stats]);

  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);
  useEffect(() => {
    setPage(1);
  }, [q, ordenacao]);
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const pageSafe = Math.min(page, totalPages);
  const pageItems = list.slice((pageSafe - 1) * PAGE_SIZE, pageSafe * PAGE_SIZE);


  return (
    <div className="space-y-8">
      <header>
        <p className="label-mono">Pessoas</p>
        <h1 className="font-display text-4xl md:text-5xl mt-2">Clientes</h1>
        <p className="mt-3 font-serif text-lg text-muted-foreground italic">
          Cadastrados a partir das encomendas.
        </p>
      </header>

      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nome ou telefone…"
            className="pl-9 bg-card font-serif text-base h-11"
          />
        </div>
        <Select value={ordenacao} onValueChange={(v) => setOrdenacao(v as Ordenacao)}>
          <SelectTrigger className="h-11 w-auto min-w-[200px] gap-2 bg-card font-mono text-[0.7rem] uppercase tracking-[0.14em]">
            <span className="text-muted-foreground">Ordenar:</span>
            <span className="text-foreground">
              {ordenacao === "nome" ? "Nome (A-Z)" : ordenacao === "mais_pedidos" ? "Mais pedidos" : "Maior valor"}
            </span>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="nome" className="font-serif">Nome (A-Z)</SelectItem>
            <SelectItem value="mais_pedidos" className="font-serif">Mais pedidos</SelectItem>
            <SelectItem value="maior_valor" className="font-serif">Maior valor</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <p className="font-serif italic text-muted-foreground">carregando…</p>
      ) : list.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <p className="label-mono">vazio</p>
          <h3 className="mt-3 font-display text-2xl">Nenhum cliente</h3>
          <p className="mt-2 font-serif text-base text-muted-foreground">
            Crie um pedido — o cliente é cadastrado automaticamente.
          </p>
        </div>
      ) : (
        <>
        <ul className="surface-card divide-y divide-border">
          {pageItems.map((c) => {
            const s = stats.get(c.id) ?? { count: 0, total: 0 };
            return (
              <li key={c.id}>
                <Link
                  to="/clientes/$id"
                  params={{ id: c.id }}
                  className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-secondary/40 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-display text-lg truncate">{c.nome}</p>
                    <p className="font-serif text-base text-muted-foreground truncate">
                      {c.telefone || "—"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                      {s.count} {s.count === 1 ? "pedido" : "pedidos"}
                    </p>
                    <p className="font-display text-base mt-1">{brl(s.total)}</p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
        <Pager
          page={pageSafe}
          totalPages={totalPages}
          total={list.length}
          onChange={setPage}
        />
        </>
      )}
    </div>
  );
}

function Pager({
  page,
  totalPages,
  total,
  onChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  onChange: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 pt-1">
      <p className="font-mono text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
        Página {page} de {totalPages} · {total} no total
      </p>
      <div className="flex gap-2">
        <button
          onClick={() => onChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="rounded-md border border-border px-3 py-1.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] disabled:opacity-40 hover:bg-secondary/40 transition-colors"
        >
          Anterior
        </button>
        <button
          onClick={() => onChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="rounded-md border border-border px-3 py-1.5 font-mono text-[0.65rem] uppercase tracking-[0.14em] disabled:opacity-40 hover:bg-secondary/40 transition-colors"
        >
          Próxima
        </button>
      </div>
    </div>
  );
}
