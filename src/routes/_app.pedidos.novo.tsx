import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PedidoForm } from "@/components/PedidoForm";

export const Route = createFileRoute("/_app/pedidos/novo")({
  head: () => ({ meta: [{ title: "Novo pedido · Lounitta" }] }),
  component: NovoPedidoPage,
});

function NovoPedidoPage() {
  const navigate = useNavigate();
  return (
    <div className="space-y-8 max-w-3xl">
      <header>
        <p className="label-mono">Encomendas</p>
        <h1 className="font-display text-4xl mt-2">Nova encomenda</h1>
      </header>
      <PedidoForm
        onSaved={(p) => navigate({ to: "/pedidos/$id", params: { id: p.id } })}
        onCancel={() => navigate({ to: "/pedidos" })}
      />
    </div>
  );
}
