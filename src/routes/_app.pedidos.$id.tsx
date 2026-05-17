import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { usePedido, useDeletePedido, useUpsertPedido } from "@/lib/queries";
import { brl, formatDateLong } from "@/lib/format";
import { PedidoForm } from "@/components/PedidoForm";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Pencil, Trash2, MessageCircle, CheckCircle } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

export const Route = createFileRoute("/_app/pedidos/$id")({
  head: () => ({ meta: [{ title: "Pedido · Lounitta" }] }),
  component: PedidoDetailPage,
});

const STATUS_LABEL: Record<string, string> = {
  novo: "Novo", producao: "Produção", pronto: "Pronto", entregue: "Entregue", cancelado: "Cancelado",
};

function PedidoDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data: pedido, isLoading } = usePedido(id);
  const deleteMut = useDeletePedido();
  const pagarMut = useUpsertPedido();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmPagar, setConfirmPagar] = useState(false);

  if (isLoading) {
    return <p className="font-serif italic text-muted-foreground">carregando…</p>;
  }
  if (!pedido) {
    return (
      <div className="space-y-4">
        <p className="label-mono">não encontrado</p>
        <h1 className="font-display text-3xl">Pedido inexistente</h1>
        <Link to="/pedidos" className="text-muted-foreground underline">voltar</Link>
      </div>
    );
  }

  const restante = Math.max(0, Number(pedido.valor_total) - Number(pedido.valor_recebido));
  const lucro = Number(pedido.valor_total) - Number(pedido.valor_custo);

  const handleDelete = async () => {
    try {
      await deleteMut.mutateAsync(pedido.id);
      toast.success("Pedido excluído");
      navigate({ to: "/pedidos" });
    } catch (e) {
      toast.error("Erro ao excluir", { description: (e as Error).message });
    }
  };

  const handlePagar = async () => {
    try {
      await pagarMut.mutateAsync({
        id: pedido.id,
        nome_cliente: pedido.nome_cliente,
        nome_produto: pedido.nome_produto,
        data_entrega: pedido.data_entrega,
        valor_recebido: Number(pedido.valor_total),
        status: "entregue",
      });
      toast.success("Pedido marcado como pago e entregue");
      setConfirmPagar(false);
    } catch (e) {
      toast.error("Erro ao atualizar", { description: (e as Error).message });
    }
  };

  const whatsappText = encodeURIComponent(
    [
      `Olá, ${pedido.nome_cliente}!`,
      ``,
      `Seu pedido na Lounitta:`,
      `· ${pedido.nome_produto}`,
      `· Entrega: ${formatDateLong(pedido.data_entrega)}${pedido.hora_entrega ? ` às ${pedido.hora_entrega.slice(0, 5)}` : ""}`,
      `· Valor total: ${brl(pedido.valor_total)}`,
      restante > 0 ? `· Restante: ${brl(restante)}` : `· Pago integralmente`,
      ``,
      `Qualquer ajuste, me avise por aqui.`,
    ].join("\n"),
  );
  const tel = (pedido.telefone_cliente ?? "").replace(/\D/g, "");
  const wpUrl = tel ? `https://wa.me/${tel.length <= 11 ? "55" + tel : tel}?text=${whatsappText}` : null;

  if (editing) {
    return (
      <div className="space-y-8 max-w-3xl">
        <header>
          <p className="label-mono">Editando</p>
          <h1 className="font-display text-3xl mt-2">{pedido.nome_produto}</h1>
        </header>
        <PedidoForm
          initial={pedido}
          onSaved={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <Link to="/pedidos" className="inline-flex items-center gap-2 text-sm font-mono uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} /> Voltar
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="label-mono">{STATUS_LABEL[pedido.status] ?? pedido.status}</p>
          <h1 className="font-display text-4xl mt-2">{pedido.nome_produto}</h1>
          <p className="mt-2 font-serif text-lg text-muted-foreground italic">
            para {pedido.nome_cliente}
          </p>
        </div>
        <div className="flex gap-2">
          {wpUrl && (
            <a href={wpUrl} target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm" className="gap-2 font-mono uppercase tracking-wider text-[0.7rem]">
                <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.5} /> WhatsApp
              </Button>
            </a>
          )}
          {pedido.status !== "entregue" && (
            <Button onClick={() => setConfirmPagar(true)} size="sm" className="gap-2 font-mono uppercase tracking-wider text-[0.7rem] bg-accent text-accent-foreground hover:bg-accent/90">
              <CheckCircle className="h-3.5 w-3.5" strokeWidth={1.5} /> Pagar e entregar
            </Button>
          )}
          <Button onClick={() => setEditing(true)} size="sm" className="gap-2 font-mono uppercase tracking-wider text-[0.7rem]">
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} /> Editar
          </Button>
          <Button onClick={() => setConfirmDelete(true)} variant="outline" size="sm" className="gap-2 font-mono uppercase tracking-wider text-[0.7rem] text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive">
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Button>
        </div>
      </header>

      <section className="surface-card p-6 grid sm:grid-cols-2 gap-5">
        <Field label="Entrega" value={`${formatDateLong(pedido.data_entrega)}${pedido.hora_entrega ? ` · ${pedido.hora_entrega.slice(0, 5)}` : ""}`} />
        <Field label="Telefone" value={pedido.telefone_cliente ?? "—"} />
        <Field label="Tipo de entrega" value={pedido.tipo_entrega ?? "—"} />
        <Field label="Endereço" value={pedido.endereco_entrega ?? "—"} />
        <Field label="Tema" value={pedido.tema ?? "—"} />
        <Field label="Ocasião" value={pedido.ocasiao ?? "—"} />
        <Field label="Mensagem do topo" value={pedido.mensagem_topo ?? "—"} />
        <Field label="Complexidade" value={pedido.complexidade ?? "—"} />
        {pedido.descricao && (
          <div className="sm:col-span-2">
            <p className="label-mono">Descrição</p>
            <p className="mt-1 font-serif text-base whitespace-pre-wrap">{pedido.descricao}</p>
          </div>
        )}
        {pedido.observacoes_internas && (
          <div className="sm:col-span-2">
            <p className="label-mono">Notas internas</p>
            <p className="mt-1 font-serif text-base whitespace-pre-wrap text-muted-foreground">{pedido.observacoes_internas}</p>
          </div>
        )}
      </section>

      <section className="surface-card p-6">
        <p className="label-mono">Financeiro</p>
        <div className="mt-4 grid sm:grid-cols-2 gap-5">
          <Money label="Valor total" value={pedido.valor_total} large />
          <Money label="Recebido" value={pedido.valor_recebido} />
          <Money label="Sinal" value={pedido.valor_sinal} />
          <Money label="Custo" value={pedido.valor_custo} />
          <Money label="Taxa de entrega" value={pedido.taxa_entrega} />
          <Money label="Restante" value={restante} />
          <Money label="Lucro estimado" value={lucro} large />
          <Field label="Forma de pagamento" value={pedido.forma_pagamento ?? "—"} />
        </div>
      </section>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl">Excluir pedido?</AlertDialogTitle>
            <AlertDialogDescription className="font-serif text-base">
              Esta ação não pode ser desfeita. O pedido será removido permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmPagar} onOpenChange={setConfirmPagar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl">Pagar e entregar?</AlertDialogTitle>
            <AlertDialogDescription className="font-serif text-base">
              O valor recebido será ajustado para {brl(pedido.valor_total)} e o pedido será marcado como entregue.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handlePagar} className="bg-accent text-accent-foreground hover:bg-accent/90">
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="label-mono">{label}</p>
      <p className="mt-1 font-serif text-base">{value}</p>
    </div>
  );
}

function Money({ label, value, large }: { label: string; value: number; large?: boolean }) {
  return (
    <div>
      <p className="label-mono">{label}</p>
      <p className={`mt-1 font-display ${large ? "text-2xl" : "text-lg"}`}>{brl(value)}</p>
    </div>
  );
}
