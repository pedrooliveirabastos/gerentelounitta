import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useCliente, usePedidosPorCliente, useUpsertCliente, useDeleteCliente } from "@/lib/queries";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { brl, formatDate } from "@/lib/format";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { PedidoModalTrigger } from "@/components/PedidoModal";

export const Route = createFileRoute("/_app/clientes/$id")({
  head: () => ({ meta: [
    { title: "Cliente · Lounitta" },
    { name: "description", content: "Detalhes e encomendas do cliente na Lounitta." },
    { property: "og:title", content: "Cliente · Lounitta" },
    { property: "og:description", content: "Detalhes e encomendas do cliente na Lounitta." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ClienteDetailPage,
});

function ClienteDetailPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data: cliente, isLoading } = useCliente(id);
  const { data: pedidos = [] } = usePedidosPorCliente(id);
  const upsert = useUpsertCliente();
  const del = useDeleteCliente();
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [observacoes, setObservacoes] = useState("");

  const startEdit = () => {
    setNome(cliente?.nome ?? "");
    setTelefone(cliente?.telefone ?? "");
    setObservacoes(cliente?.observacoes ?? "");
    setEditing(true);
  };

  const saveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!cliente) return;
    try {
      await upsert.mutateAsync({
        id: cliente.id,
        nome: nome.trim(),
        telefone: telefone.trim() || null,
        observacoes: observacoes.trim() || null,
      });
      toast.success("Cliente atualizado");
      setEditing(false);
    } catch (err) {
      toast.error("Erro ao salvar", { description: (err as Error).message });
    }
  };

  const handleDelete = async () => {
    if (!cliente) return;
    try {
      await del.mutateAsync(cliente.id);
      toast.success("Cliente excluído");
      navigate({ to: "/clientes" });
    } catch (err) {
      toast.error("Erro ao excluir", { description: (err as Error).message });
    }
  };

  if (isLoading) return <p className="font-serif italic text-muted-foreground">carregando…</p>;
  if (!cliente) {
    return (
      <div className="space-y-4">
        <p className="label-mono">não encontrado</p>
        <h1 className="font-display text-3xl">Cliente inexistente</h1>
        <Link to="/clientes" className="text-muted-foreground underline">voltar</Link>
      </div>
    );
  }

  const ativos = pedidos.filter((p) => p.status !== "cancelado");
  const totalGasto = ativos.reduce((s, p) => s + Number(p.valor_total), 0);

  return (
    <div className="space-y-8 max-w-3xl">
      <Link to="/clientes" className="inline-flex items-center gap-2 text-sm font-mono uppercase tracking-[0.16em] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} /> Voltar
      </Link>

      {editing ? (
        <form onSubmit={saveEdit} className="space-y-5">
          <div>
            <p className="label-mono">Editando</p>
            <h1 className="font-display text-3xl mt-2">{cliente.nome}</h1>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="label-mono">Nome</Label>
              <Input value={nome} onChange={(e) => setNome(e.target.value)} className="bg-card font-serif text-base h-11" />
            </div>
            <div className="space-y-1.5">
              <Label className="label-mono">Telefone</Label>
              <Input value={telefone} onChange={(e) => setTelefone(e.target.value)} className="bg-card font-serif text-base h-11" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="label-mono">Observações</Label>
            <Textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} className="bg-card font-serif text-base min-h-[100px]" />
          </div>
          <div className="flex justify-end gap-3 pt-2 border-t border-border">
            <Button type="button" variant="outline" onClick={() => setEditing(false)} className="font-mono uppercase tracking-[0.18em] text-xs">Cancelar</Button>
            <Button type="submit" className="font-mono uppercase tracking-[0.18em] text-xs">Salvar</Button>
          </div>
        </form>
      ) : (
        <>
          <header className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="label-mono">Cliente</p>
              <h1 className="font-display text-4xl mt-2">{cliente.nome}</h1>
              <p className="mt-2 font-serif text-lg text-muted-foreground">{cliente.telefone || "sem telefone"}</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={startEdit} size="sm" className="gap-2 font-mono uppercase tracking-wider text-[0.7rem]">
                <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} /> Editar
              </Button>
              <Button onClick={() => setConfirmDelete(true)} variant="outline" size="sm" className="gap-2 font-mono uppercase tracking-wider text-[0.7rem] text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive">
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Button>
            </div>
          </header>

          <section className="grid sm:grid-cols-2 gap-4">
            <div className="surface-card p-5">
              <p className="label-mono">Pedidos ativos</p>
              <p className="mt-2 font-display text-3xl">{ativos.length}</p>
            </div>
            <div className="surface-card p-5">
              <p className="label-mono">Total gasto</p>
              <p className="mt-2 font-display text-3xl">{brl(totalGasto)}</p>
            </div>
          </section>

          {cliente.observacoes && (
            <section className="surface-card p-5">
              <p className="label-mono">Observações</p>
              <p className="mt-2 font-serif text-base whitespace-pre-wrap">{cliente.observacoes}</p>
            </section>
          )}

          <section>
            <h2 className="font-display text-2xl mb-4">Histórico</h2>
            {pedidos.length === 0 ? (
              <div className="surface-card p-8 text-center">
                <p className="font-serif italic text-muted-foreground">Nenhum pedido ainda.</p>
              </div>
            ) : (
              <ul className="surface-card divide-y divide-border">
                {pedidos.map((p) => (
                  <li key={p.id}>
                    <PedidoModalTrigger
                      pedidoId={p.id}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 hover:bg-secondary/40 transition-colors text-left"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-lg truncate">{p.nome_produto}</p>
                        <p className="font-mono text-[0.7rem] uppercase tracking-wider text-muted-foreground mt-1">
                          {formatDate(p.data_entrega)}
                        </p>
                      </div>
                      <p className="font-display text-base">{brl(p.valor_total)}</p>
                    </PedidoModalTrigger>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl">Excluir cliente?</AlertDialogTitle>
            <AlertDialogDescription className="font-serif text-base">
              Os pedidos do cliente serão mantidos, mas perderão o vínculo.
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
    </div>
  );
}
