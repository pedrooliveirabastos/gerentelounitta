import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PedidoForm } from "@/components/PedidoForm";

export const Route = createFileRoute("/_app/pedidos/novo")({
  head: () => ({ meta: [
    { title: "Novo pedido · Lounitta" },
    { name: "description", content: "Cadastre uma nova encomenda na Lounitta." },
    { property: "og:title", content: "Novo pedido · Lounitta" },
    { property: "og:description", content: "Cadastre uma nova encomenda na Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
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
        onSaved={() => navigate({ to: "/pedidos" })}
        onCancel={() => navigate({ to: "/pedidos" })}
      />
    </div>
  );
}
