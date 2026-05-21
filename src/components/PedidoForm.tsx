import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useClientes, useUpsertCliente, useUpsertPedido, type Pedido } from "@/lib/queries";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  initial?: Pedido;
  onSaved: (p: Pedido) => void;
  onCancel?: () => void;
}

const STATUS_OPTIONS = [
  { value: "novo", label: "Novo" },
  { value: "producao", label: "Produção" },
  { value: "pronto", label: "Pronto" },
  { value: "entregue", label: "Entregue" },
  { value: "cancelado", label: "Cancelado" },
];

const FORMAS_PAGAMENTO = ["Pix", "Dinheiro", "Cartão débito", "Cartão crédito", "Transferência", "Outro"];
const TIPOS_ENTREGA = ["Retirada", "Entrega"];
const COMPLEXIDADES = ["Simples", "Média", "Alta"];
const TIPOS_PRODUTO = ["Bolo", "Bolo de festa", "Bolo no pote", "Cupcake", "Doces finos", "Brigadeiros", "Torta", "Kit festa", "Sobremesa", "Outro"];
const TEMAS = ["Infantil", "Personagens", "Floral", "Minimalista", "Romântico", "Clássico", "Rústico", "Moderno", "Tropical", "Religioso", "Esportivo", "Corporativo", "Outro"];
const OCASIOES = ["Aniversário infantil", "Aniversário adulto", "Casamento", "Noivado", "Chá de bebê", "Chá revelação", "Batizado", "Formatura", "Bodas", "Datas comemorativas", "Corporativo", "Outro"];

export function PedidoForm({ initial, onSaved, onCancel }: Props) {
  const isEdit = !!initial;
  const { data: clientes = [] } = useClientes();
  const upsertCliente = useUpsertCliente();
  const upsertPedido = useUpsertPedido();

  // Cliente
  const [clienteId, setClienteId] = useState<string | null>(initial?.cliente_id ?? null);
  const [clienteNome, setClienteNome] = useState(initial?.nome_cliente ?? "");
  const [clienteTelefone, setClienteTelefone] = useState(initial?.telefone_cliente ?? "");
  const [clienteSearch, setClienteSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Produto
  const [tipoProduto, setTipoProduto] = useState(initial?.tipo_produto ?? "");
  const [nomeProduto, setNomeProduto] = useState(initial?.nome_produto ?? "");
  const [descricao, setDescricao] = useState(initial?.descricao ?? "");
  const [tema, setTema] = useState(initial?.tema ?? "");
  const [ocasiao, setOcasiao] = useState(initial?.ocasiao ?? "");
  const [mensagemTopo, setMensagemTopo] = useState(initial?.mensagem_topo ?? "");
  const [referenciaImagem, setReferenciaImagem] = useState(initial?.referencia_imagem ?? "");
  const [complexidade, setComplexidade] = useState(initial?.complexidade ?? "");

  // Datas
  const [dataEntrega, setDataEntrega] = useState(initial?.data_entrega ?? new Date().toISOString().slice(0, 10));
  const [horaEntrega, setHoraEntrega] = useState(initial?.hora_entrega?.slice(0, 5) ?? "");

  // Financeiro
  const [valorTotal, setValorTotal] = useState(String(initial?.valor_total ?? ""));
  const [valorCusto, setValorCusto] = useState(String(initial?.valor_custo ?? ""));
  const [valorSinal, setValorSinal] = useState(String(initial?.valor_sinal ?? ""));
  const [valorRecebido, setValorRecebido] = useState(String(initial?.valor_recebido ?? ""));
  const [taxaEntrega, setTaxaEntrega] = useState(String(initial?.taxa_entrega ?? ""));
  const [formaPagamento, setFormaPagamento] = useState(initial?.forma_pagamento ?? "");

  // Status / Entrega
  const [status, setStatus] = useState(initial?.status ?? "novo");
  const [tipoEntrega, setTipoEntrega] = useState(initial?.tipo_entrega ?? "");
  const [enderecoEntrega, setEnderecoEntrega] = useState(initial?.endereco_entrega ?? "");
  const [observacoesInternas, setObservacoesInternas] = useState(initial?.observacoes_internas ?? "");

  const [submitting, setSubmitting] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Suggestions for cliente
  const filteredClientes = useMemo(() => {
    const term = clienteSearch.trim().toLowerCase();
    if (!term) return [];
    return clientes
      .filter((c) =>
        c.nome.toLowerCase().includes(term) ||
        (c.telefone ?? "").toLowerCase().includes(term),
      )
      .slice(0, 6);
  }, [clientes, clienteSearch]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const pickCliente = (c: { id: string; nome: string; telefone: string | null }) => {
    setClienteId(c.id);
    setClienteNome(c.nome);
    setClienteTelefone(c.telefone ?? "");
    setClienteSearch("");
    setShowSuggestions(false);
  };

  const clearCliente = () => {
    setClienteId(null);
    setClienteNome("");
    setClienteTelefone("");
    setClienteSearch("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!clienteNome.trim()) {
      toast.error("Informe o cliente");
      return;
    }
    if (!nomeProduto.trim()) {
      toast.error("Informe o produto");
      return;
    }
    if (!dataEntrega) {
      toast.error("Informe a data de entrega");
      return;
    }

    setSubmitting(true);
    try {
      // 1) Garante cliente
      let finalClienteId = clienteId;
      if (!finalClienteId) {
        // Cria cliente novo (se não foi selecionado um existente)
        const novo = await upsertCliente.mutateAsync({
          nome: clienteNome.trim(),
          telefone: clienteTelefone.trim() || null,
        });
        finalClienteId = novo.id;
      } else if (initial?.cliente_id !== finalClienteId || initial?.telefone_cliente !== clienteTelefone) {
        // Atualiza telefone se mudou
        await upsertCliente.mutateAsync({
          id: finalClienteId,
          nome: clienteNome.trim(),
          telefone: clienteTelefone.trim() || null,
        });
      }

      // 2) Salva pedido
      const num = (s: string) => {
        const n = Number(String(s).replace(",", "."));
        return Number.isFinite(n) ? n : 0;
      };

      const pedido = await upsertPedido.mutateAsync({
        ...(initial?.id ? { id: initial.id } : {}),
        cliente_id: finalClienteId,
        nome_cliente: clienteNome.trim(),
        telefone_cliente: clienteTelefone.trim() || null,
        tipo_produto: tipoProduto.trim() || null,
        nome_produto: nomeProduto.trim(),
        descricao: descricao.trim() || null,
        tema: tema.trim() || null,
        ocasiao: ocasiao.trim() || null,
        mensagem_topo: mensagemTopo.trim() || null,
        referencia_imagem: referenciaImagem.trim() || null,
        complexidade: complexidade || null,
        data_entrega: dataEntrega,
        hora_entrega: horaEntrega || null,
        valor_total: num(valorTotal),
        valor_custo: num(valorCusto),
        valor_sinal: num(valorSinal),
        valor_recebido: num(valorRecebido),
        taxa_entrega: num(taxaEntrega),
        forma_pagamento: formaPagamento || null,
        status,
        tipo_entrega: tipoEntrega || null,
        endereco_entrega: enderecoEntrega.trim() || null,
        observacoes_internas: observacoesInternas.trim() || null,
      });

      toast.success(isEdit ? "Pedido atualizado" : "Pedido criado");
      onSaved(pedido);
    } catch (err) {
      toast.error("Erro ao salvar", { description: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-10">
      {/* Cliente */}
      <Section title="Cliente" subtitle="Busque por nome ou telefone — ou cadastre um novo">
        {clienteId ? (
          <div className="flex items-center justify-between gap-3 surface-card px-4 py-3">
            <div>
              <p className="font-display text-lg">{clienteNome}</p>
              <p className="font-serif text-sm text-muted-foreground">{clienteTelefone || "sem telefone"}</p>
            </div>
            <button type="button" onClick={clearCliente} className="text-muted-foreground hover:text-foreground" aria-label="Trocar cliente">
              <X className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        ) : (
          <div ref={wrapperRef} className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              <Input
                value={clienteSearch}
                onChange={(e) => { setClienteSearch(e.target.value); setShowSuggestions(true); }}
                onFocus={() => setShowSuggestions(true)}
                placeholder="Buscar cliente existente…"
                className="pl-9 bg-card font-serif text-base h-11"
              />
              {showSuggestions && filteredClientes.length > 0 && (
                <ul className="absolute z-10 mt-1 w-full surface-card overflow-hidden">
                  {filteredClientes.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => pickCliente(c)}
                        className="w-full text-left px-4 py-2.5 hover:bg-secondary/60 transition-colors"
                      >
                        <p className="font-serif text-base">{c.nome}</p>
                        <p className="font-mono text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                          {c.telefone || "sem telefone"}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="Nome do cliente" required>
                <Input value={clienteNome} onChange={(e) => setClienteNome(e.target.value)} className="bg-card font-serif text-base h-11" />
              </Field>
              <Field label="Telefone">
                <Input value={clienteTelefone} onChange={(e) => setClienteTelefone(e.target.value)} className="bg-card font-serif text-base h-11" placeholder="(00) 00000-0000" />
              </Field>
            </div>
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
              Sem seleção · novo cliente será criado
            </p>
          </div>
        )}
      </Section>

      {/* Produto */}
      <Section title="Produto">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Nome do produto" required>
            <Input value={nomeProduto} onChange={(e) => setNomeProduto(e.target.value)} className="bg-card font-serif text-base h-11" placeholder="Bolo, brigadeiros…" />
          </Field>
          <Field label="Tipo">
            <Select value={tipoProduto} onValueChange={setTipoProduto}>
              <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>
                {TIPOS_PRODUTO.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Tema">
            <Select value={tema} onValueChange={setTema}>
              <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>
                {TEMAS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Ocasião">
            <Select value={ocasiao} onValueChange={setOcasiao}>
              <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>
                {OCASIOES.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Complexidade">
            <Select value={complexidade} onValueChange={setComplexidade}>
              <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>
                {COMPLEXIDADES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Mensagem do topo">
            <Input value={mensagemTopo} onChange={(e) => setMensagemTopo(e.target.value)} className="bg-card font-serif text-base h-11" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Descrição">
              <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} className="bg-card font-serif text-base min-h-[80px]" />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Link de referência (imagem/inspiração)">
              <Input value={referenciaImagem} onChange={(e) => setReferenciaImagem(e.target.value)} className="bg-card font-serif text-base h-11" placeholder="https://…" />
            </Field>
          </div>
        </div>
      </Section>

      {/* Data e entrega */}
      <Section title="Data e entrega">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Data de entrega" required>
            <Input type="date" value={dataEntrega} onChange={(e) => setDataEntrega(e.target.value)} className="bg-card font-serif text-base h-11" />
          </Field>
          <Field label="Hora">
            <Input type="time" value={horaEntrega} onChange={(e) => setHoraEntrega(e.target.value)} className="bg-card font-serif text-base h-11" />
          </Field>
          <Field label="Tipo de entrega">
            <Select value={tipoEntrega} onValueChange={setTipoEntrega}>
              <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>
                {TIPOS_ENTREGA.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Status">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Endereço de entrega">
              <Input value={enderecoEntrega} onChange={(e) => setEnderecoEntrega(e.target.value)} className="bg-card font-serif text-base h-11" />
            </Field>
          </div>
        </div>
      </Section>

      {/* Financeiro */}
      <Section title="Financeiro">
        <div className="grid sm:grid-cols-3 gap-3">
          <Field label="Valor total (R$)">
            <Input inputMode="decimal" value={valorTotal} onChange={(e) => setValorTotal(e.target.value)} className="bg-card font-mono text-base h-11" placeholder="0,00" />
          </Field>
          <Field label="Sinal recebido">
            <Input inputMode="decimal" value={valorSinal} onChange={(e) => setValorSinal(e.target.value)} className="bg-card font-mono text-base h-11" placeholder="0,00" />
          </Field>
          <Field label="Total recebido">
            <Input inputMode="decimal" value={valorRecebido} onChange={(e) => setValorRecebido(e.target.value)} className="bg-card font-mono text-base h-11" placeholder="0,00" />
          </Field>
          <Field label="Custo dos insumos">
            <Input inputMode="decimal" value={valorCusto} onChange={(e) => setValorCusto(e.target.value)} className="bg-card font-mono text-base h-11" placeholder="0,00" />
          </Field>
          <Field label="Taxa de entrega">
            <Input inputMode="decimal" value={taxaEntrega} onChange={(e) => setTaxaEntrega(e.target.value)} className="bg-card font-mono text-base h-11" placeholder="0,00" />
          </Field>
          <Field label="Forma de pagamento">
            <Select value={formaPagamento} onValueChange={setFormaPagamento}>
              <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>
                {FORMAS_PAGAMENTO.map((f) => <SelectItem key={f} value={f}>{f}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </Section>

      {/* Observações */}
      <Section title="Observações internas">
        <Textarea value={observacoesInternas} onChange={(e) => setObservacoesInternas(e.target.value)} className="bg-card font-serif text-base min-h-[100px]" placeholder="Notas para você — não são enviadas ao cliente" />
      </Section>

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} className="font-mono uppercase tracking-[0.18em] text-xs">
            Cancelar
          </Button>
        )}
        <Button type="submit" disabled={submitting} className="font-mono uppercase tracking-[0.18em] text-xs">
          {submitting ? "Salvando…" : isEdit ? "Salvar alterações" : "Criar pedido"}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 font-serif text-sm text-muted-foreground italic">{subtitle}</p>}
        <div className="mt-3 h-px w-10 bg-accent" />
      </div>
      {children}
    </section>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className={cn("label-mono")}>{label}{required && <span className="text-destructive ml-1">*</span>}</Label>
      {children}
    </div>
  );
}
