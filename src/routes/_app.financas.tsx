import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/financas")({
  head: () => ({ meta: [{ title: "Finanças · Lounitta" }] }),
  component: () => (
    <div className="space-y-6">
      <header>
        <p className="label-mono">Em breve</p>
        <h1 className="font-display text-4xl mt-2">Finanças</h1>
      </header>
      <div className="surface-card p-10 text-center">
        <p className="font-serif italic text-lg text-muted-foreground">
          Resumo financeiro, gráficos e transações na próxima etapa.
        </p>
      </div>
    </div>
  ),
});
