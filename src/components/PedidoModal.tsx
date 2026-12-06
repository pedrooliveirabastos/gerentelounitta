import { useState, type ReactNode } from "react";
import { usePedido, useDeletePedido, useUpsertPedido, useSetPedidoStatus } from "@/lib/queries";
import { brl, formatDateLong } from "@/lib/format";
import { PedidoForm } from "@/components/PedidoForm";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Pencil, Trash2, MessageCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";

const STATUS_LABEL: Record<string, string> = {
  novo: "Novo",
  producao: "Produção",
  pronto: "Pronto",
  entregue: "Entregue",
  cancelado: "Cancelado",
};

type Props = {
  pedidoId: string;
  className?: string;
  children: ReactNode;
};

/**
 * Trigger + modal de visualização/edição de um pedido.
 * Substitui a navegação para /pedidos/$id.
 */
export function PedidoModalTrigger({ pedidoId, className, children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button type="button" className={className}>
          {children}
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        {open && <PedidoModalBody pedidoId={pedidoId} onClose={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function PedidoModalBody({ pedidoId, onClose }: { pedidoId: string; onClose: () => void }) {
  const { data: pedido, isLoading } = usePedido(pedidoId);
  const deleteMut = useDeletePedido();
  const pagarMut = useUpsertPedido();
  const statusMut = useSetPedidoStatus();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmPagar, setConfirmPagar] = useState(false);

  if (isLoading) {
    return <p className="font-serif italic text-muted-foreground py-10 text-center">carregando…</p>;
  }
  if (!pedido) {
    return (
      <div className="py-10 text-center space-y-2">
        <p className="label-mono">não encontrado</p>
        <h2 className="font-display text-2xl">Pedido inexistente</h2>
      </div>
    );
  }

  const restante = Math.max(0, Number(pedido.valor_total) - Number(pedido.valor_recebido));
  const lucro = Number(pedido.valor_total) - Number(pedido.valor_custo);

  const handleDelete = async () => {
    try {
      await deleteMut.mutateAsync(pedido.id);
      toast.success("Pedido excluído");
      onClose();
    } catch (e) {
      toast.error("Erro ao excluir", { description: (e as Error).message });
    }
  };

  const handleEntregue = async (checked: boolean) => {
    try {
      await statusMut.mutateAsync({ id: pedido.id, status: checked ? "entregue" : "novo" });
      toast.success(checked ? "Pedido entregue" : "Marcado como pendente");
    } catch (e) {
      toast.error("Erro ao atualizar", { description: (e as Error).message });
    }
  };

  const handlePagar = async () => {
    try {
      const total = Number(pedido.valor_total);
      await pagarMut.mutateAsync({
        id: pedido.id,
        nome_cliente: pedido.nome_cliente,
        nome_produto: pedido.nome_produto,
        data_entrega: pedido.data_entrega,
        // Para pedidos zerados (cortesia), o trigger ignora valor_recebido —
        // marcamos o status diretamente.
        ...(total <= 0
          ? { status_pagamento: "pago" }
          : { valor_recebido: total }),
      });
      toast.success("Pedido marcado como pago");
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
      <div className="space-y-6">
        <DialogHeader>
          <p className="label-mono">Editando</p>
          <DialogTitle className="font-display text-2xl">{pedido.nome_produto}</DialogTitle>
        </DialogHeader>
        <PedidoForm
          initial={pedido}
          onSaved={() => setEditing(false)}
          onCancel={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DialogHeader className="space-y-2">
        <p className="label-mono">{STATUS_LABEL[pedido.status] ?? pedido.status}</p>
        <DialogTitle className="font-display text-3xl">{pedido.nome_produto}</DialogTitle>
        <p className="font-serif text-base text-muted-foreground italic">
          para {pedido.nome_cliente}
        </p>
      </DialogHeader>

      <div className="flex flex-wrap gap-2">
        {wpUrl && (
          <a href={wpUrl} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm" className="gap-2 font-mono uppercase tracking-wider text-[0.7rem]">
              <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.5} /> WhatsApp
            </Button>
          </a>
        )}
        {pedido.status_pagamento !== "pago" && (
          <Button
            onClick={() => setConfirmPagar(true)}
            size="sm"
            className="gap-2 font-mono uppercase tracking-wider text-[0.7rem] bg-accent text-accent-foreground hover:bg-accent/90"
          >
            <CheckCircle className="h-3.5 w-3.5" strokeWidth={1.5} /> Pago
          </Button>
        )}
        <Button onClick={() => setEditing(true)} size="sm" className="gap-2 font-mono uppercase tracking-wider text-[0.7rem]">
          <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} /> Editar
        </Button>
        <Button
          onClick={() => setConfirmDelete(true)}
          variant="outline"
          size="sm"
          className="gap-2 font-mono uppercase tracking-wider text-[0.7rem] text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
        </Button>
      </div>

      {pedido.status !== "cancelado" && (
        <label className="surface-card p-4 flex items-center gap-3 cursor-pointer">
          <Checkbox
            checked={pedido.status === "entregue"}
            disabled={statusMut.isPending}
            onCheckedChange={(v) => handleEntregue(v === true)}
          />
          <span className="font-serif text-base">Pedido entregue</span>
        </label>
      )}

      <section className="surface-card p-5 grid sm:grid-cols-2 gap-5">
        <Field
          label="Entrega"
          value={`${formatDateLong(pedido.data_entrega)}${pedido.hora_entrega ? ` · ${pedido.hora_entrega.slice(0, 5)}` : ""}`}
        />
        <Field label="Telefone" value={pedido.telefone_cliente ?? "—"} />
        <Field label="Tipo de entrega" value={pedido.tipo_entrega ?? "—"} />
        <Field label="Endereço" value={pedido.endereco_entrega ?? "—"} />
        <Field label="Tema" value={pedido.tema ?? "—"} />
        <Field label="Ocasião" value={pedido.ocasiao ?? "—"} />
        <Field label="Mensagem do topo" value={pedido.mensagem_topo ?? "—"} />
        <Field label="Complexidade" value={pedido.complexidade ?? "—"} />
        <Field label="Adicional de vela" value={pedido.vela ? "Sim" : "Não"} />
        {pedido.vela && <Field label="Qual vela" value={pedido.vela_descricao ?? "—"} />}
        {pedido.descricao && (
          <div className="sm:col-span-2">
            <p className="label-mono">Descrição</p>
            <p className="mt-1 font-serif text-base whitespace-pre-wrap">{pedido.descricao}</p>
          </div>
        )}
        {pedido.observacoes_adicionais && (
          <div className="sm:col-span-2">
            <p className="label-mono">Observações adicionais</p>
            <p className="mt-1 font-serif text-base whitespace-pre-wrap">
              {pedido.observacoes_adicionais}
            </p>
          </div>
        )}
        {pedido.observacoes_internas && (
          <div className="sm:col-span-2">
            <p className="label-mono">Notas internas</p>
            <p className="mt-1 font-serif text-base whitespace-pre-wrap text-muted-foreground">
              {pedido.observacoes_internas}
            </p>
          </div>
        )}
      </section>

      <section className="surface-card p-5">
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
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmPagar} onOpenChange={setConfirmPagar}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl">Marcar como pago?</AlertDialogTitle>
            <AlertDialogDescription className="font-serif text-base">
              O valor recebido será ajustado para {brl(pedido.valor_total)}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handlePagar}
              className="bg-accent text-accent-foreground hover:bg-accent/90"
            >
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
