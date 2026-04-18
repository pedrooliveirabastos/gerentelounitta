import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useClientes, usePedidos } from "@/lib/queries";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { brl } from "@/lib/format";

export const Route = createFileRoute("/_app/clientes/")({
  head: () => ({ meta: [{ title: "Clientes · Lounitta" }] }),
  component: ClientesListPage,
});

function ClientesListPage() {
  const { data: clientes = [], isLoading } = useClientes();
  const { data: pedidos = [] } = usePedidos();
  const [q, setQ] = useState("");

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
    if (!term) return clientes;
    return clientes.filter((c) =>
      c.nome.toLowerCase().includes(term) ||
      (c.telefone ?? "").toLowerCase().includes(term),
    );
  }, [clientes, q]);

  return (
    <div className="space-y-8">
      <header>
        <p className="label-mono">Pessoas</p>
        <h1 className="font-display text-4xl md:text-5xl mt-2">Clientes</h1>
        <p className="mt-3 font-serif text-lg text-muted-foreground italic">
          Cadastrados a partir das encomendas.
        </p>
      </header>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nome ou telefone…"
          className="pl-9 bg-card font-serif text-base h-11"
        />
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
        <ul className="surface-card divide-y divide-border">
          {list.map((c) => {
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
      )}
    </div>
  );
}
