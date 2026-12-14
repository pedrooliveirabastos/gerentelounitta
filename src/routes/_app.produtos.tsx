import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Pencil, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CatalogoEditor } from "@/components/CatalogoEditor";
import { EtapasFields } from "@/components/EtapasFields";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { acharProduto, lerPassos, passosParaForm, validarPassos } from "@/lib/produtos";
import { useEditarProduto, useExcluirProduto, useProdutos, type Produto } from "@/lib/queries";
import { matchesSearch } from "@/lib/search";

export const Route = createFileRoute("/_app/produtos")({
  head: () => ({
    meta: [
      { title: "Produtos · Lounitta" },
      { name: "description", content: "Produtos cadastrados e suas etapas de produção." },
    ],
  }),
  component: ProdutosPage,
});

function ProdutosPage() {
  const { data: produtos = [], isLoading, error } = useProdutos();
  const excluir = useExcluirProduto();
  const [q, setQ] = useState("");
  const [editando, setEditando] = useState<Produto | null>(null);
  const [excluindo, setExcluindo] = useState<Produto | null>(null);
  const lista = produtos.filter((p) => matchesSearch(q, p.nome));

  const confirmarExclusao = async () => {
    if (!excluindo) return;
    try {
      await excluir.mutateAsync(excluindo.id);
      toast.success("Produto excluído");
    } catch (e) {
      toast.error("Erro ao excluir", { description: (e as Error).message });
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <p className="label-mono">Cadastro</p>
        <h1 className="font-display text-4xl md:text-5xl mt-2">Produtos</h1>
        <p className="mt-3 font-serif text-lg text-muted-foreground italic">
          O que aparece nos pedidos e vai para o To Do.
        </p>
      </header>

      <Tabs defaultValue="fixos" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto">
          <TabsTrigger value="fixos">Bolo, doce e combo</TabsTrigger>
          <TabsTrigger value="outros">Outros produtos</TabsTrigger>
        </TabsList>
        <TabsContent value="fixos">
          <CatalogoEditor />
        </TabsContent>
        <TabsContent value="outros" className="space-y-6">

      <div className="relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
          strokeWidth={1.5}
        />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nome…"
          className="pl-9 bg-card font-serif text-base h-11"
        />
      </div>

      {isLoading ? (
        <p className="font-serif italic text-muted-foreground">carregando…</p>
      ) : error ? (
        <p className="font-serif text-destructive">Erro ao carregar: {error.message}</p>
      ) : lista.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <p className="label-mono">vazio</p>
          <h3 className="mt-3 font-display text-2xl">Nenhum produto</h3>
          <p className="mt-2 font-serif text-base text-muted-foreground">
            Crie um pedido do tipo "Outro" — o produto é cadastrado automaticamente.
          </p>
        </div>
      ) : (
        <ul className="surface-card divide-y divide-border">
          {lista.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-4 px-5 py-4">
              <div className="min-w-0">
                <p className="font-display text-lg truncate">{p.nome}</p>
                <p className="font-serif text-base text-muted-foreground">
                  {p.etapas
                    .map((e) => `${e.nome} (${e.dias} ${e.dias === 1 ? "dia" : "dias"})`)
                    .join(" · ")}
                </p>
              </div>
              <div className="flex gap-2 shrink-0">
                <Button variant="outline" size="icon" onClick={() => setEditando(p)} aria-label={`Editar ${p.nome}`}>
                  <Pencil className="h-4 w-4" strokeWidth={1.5} />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setExcluindo(p)}
                  aria-label={`Excluir ${p.nome}`}
                  className="text-destructive border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
        </TabsContent>
      </Tabs>

      <Dialog open={!!editando} onOpenChange={(aberto) => !aberto && setEditando(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">Editar produto</DialogTitle>
          </DialogHeader>
          {editando && (
            <EditarProduto
              key={editando.id}
              produto={editando}
              produtos={produtos}
              onFechar={() => setEditando(null)}
            />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!excluindo} onOpenChange={(aberto) => !aberto && setExcluindo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-2xl">
              Excluir {excluindo?.nome}?
            </AlertDialogTitle>
            <AlertDialogDescription className="font-serif text-base">
              O produto sai das sugestões. Pedidos já lançados não mudam e continuam no To Do.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmarExclusao}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function EditarProduto({
  produto,
  produtos,
  onFechar,
}: {
  produto: Produto;
  produtos: Produto[];
  onFechar: () => void;
}) {
  const editar = useEditarProduto();
  const [nome, setNome] = useState(produto.nome);
  const [passos, setPassos] = useState(() => passosParaForm(produto.etapas));

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nome.trim()) return void toast.error("Informe o nome do produto");
    const repetido = acharProduto(produtos, nome);
    if (repetido && repetido.id !== produto.id) return void toast.error("Já existe um produto com esse nome");
    const erro = validarPassos(passos);
    if (erro) return void toast.error(erro);
    try {
      await editar.mutateAsync({ anterior: produto, nome: nome.trim(), etapas: lerPassos(passos) });
      toast.success("Produto atualizado");
      onFechar();
    } catch (err) {
      toast.error("Erro ao salvar", { description: (err as Error).message });
    }
  };

  return (
    <form onSubmit={salvar} className="space-y-4">
      <div className="space-y-1.5">
        <Label className="label-mono">Nome do produto</Label>
        <Input value={nome} onChange={(e) => setNome(e.target.value)} className="bg-card font-serif text-base h-11" />
        <p className="font-serif text-sm text-muted-foreground italic">
          O nome novo vale também para os pedidos não entregues. As etapas, só para os próximos.
        </p>
      </div>
      <EtapasFields passos={passos} onPassos={setPassos} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onFechar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={editar.isPending}>
          {editar.isPending ? "Salvando…" : "Salvar"}
        </Button>
      </div>
    </form>
  );
}
