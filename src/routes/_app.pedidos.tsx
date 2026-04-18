import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/pedidos")({
  head: () => ({ meta: [{ title: "Pedidos · Lounitta" }] }),
  component: () => <Placeholder title="Pedidos" />,
});

function Placeholder({ title }: { title: string }) {
  return (
    <div className="space-y-6">
      <header>
        <p className="label-mono">Em breve</p>
        <h1 className="font-display text-4xl mt-2">{title}</h1>
      </header>
      <div className="surface-card p-10 text-center">
        <p className="font-serif italic text-lg text-muted-foreground">
          Esta seção será construída na próxima etapa.
        </p>
      </div>
    </div>
  );
}
