import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  useCatalogo, useClientes, useProdutos, useUpsertCliente, useUpsertPedido, useUpsertProduto, type Pedido,
} from "@/lib/queries";
import { ProdutoOutroFields } from "@/components/ProdutoOutroFields";
import { acharProduto, lerPassos, mesmosPassos, passosParaForm, validarPassos } from "@/lib/produtos";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Search, X } from "lucide-react";
import { matchesSearch } from "@/lib/search";
import { nomeDoce } from "@/lib/todo";
import { CATALOGO_PADRAO, manterPrazos, montarRegras } from "@/lib/catalogo";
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

const TIPOS_PEDIDO = [
  { value: "bolo", label: "Bolo" },
  { value: "doce", label: "Doce" },
  { value: "combo", label: "Combo" },
  { value: "bolo_doces", label: "Bolo + Doces" },
  { value: "outro", label: "Outro" },
];
/** Mantém nas opções o que o pedido já usa, mesmo que tenha saído do cadastro. */
const comAtuais = (opcoes: string[], ...atuais: string[]) => [...new Set([...opcoes, ...atuais.filter(Boolean)])];

type ItemDoce = { sabor: string; quantidade: string };

function parseItensDoces(saborDoces: string | null | undefined, quantidade: number | null | undefined): ItemDoce[] {
  const s = (saborDoces ?? "").trim();
  if (s) {
    const parts = s.split(/\s*[,+]\s*|\s+e\s+(?=\d)/i).map((p) => p.trim()).filter(Boolean);
    const parsed: ItemDoce[] = [];
    for (const part of parts) {
      const m = part.match(/^(\d+)\s*x?\s+(.+)$/i);
      if (m) parsed.push({ quantidade: m[1], sabor: nomeDoce(m[2].trim()) });
      else parsed.push({ quantidade: "", sabor: nomeDoce(part) });
    }
    if (parsed.length > 0) return parsed;
  }
  return [{ sabor: s, quantidade: quantidade != null ? String(quantidade) : "" }];
}

function serializeItensDoces(itens: ItemDoce[]): string {
  return itens
    .filter((i) => i.sabor)
    .map((i) => `${i.quantidade || "0"}x ${i.sabor}`)
    .join(", ");
}

function buildNomeProduto(p: {
  tipo: string; tamanho: string; quantidade: string;
  massa: string; saborDoces: string; recheios: string[];
  itensDoces?: ItemDoce[];
}): string {
  if (p.tipo === "bolo") {
    const parts = ["Bolo", p.tamanho, p.massa].filter(Boolean);
    let s = parts.join(" ");
    if (p.recheios.length === 1) s += ` · ${p.recheios[0]}`;
    else if (p.recheios.length === 2) s += ` · ${p.recheios[0]} / ${p.recheios[1]}`;
    return s || "Bolo";
  }
  if (p.tipo === "combo") {
    const parts = [p.tamanho || "Combo", p.massa].filter(Boolean);
    let s = parts.join(" ");
    if (p.recheios.length === 1) s += ` · ${p.recheios[0]}`;
    else if (p.recheios.length === 2) s += ` · ${p.recheios[0]} / ${p.recheios[1]}`;
    return s;
  }
  if (p.tipo === "doce") {
    const itens = (p.itensDoces ?? []).filter((i) => i.sabor && Number(i.quantidade) > 0);
    if (itens.length > 0) {
      return itens.map((i) => `${i.quantidade}x ${i.sabor}`).join(" + ");
    }
    const q = p.quantidade || "0";
    return `${q}x ${p.saborDoces || "Doces"}`;
  }
  if (p.tipo === "bolo_doces") {
    const boloParts = ["Bolo", p.tamanho, p.massa].filter(Boolean);
    let bolo = boloParts.join(" ");
    if (p.recheios.length === 1) bolo += ` · ${p.recheios[0]}`;
    else if (p.recheios.length === 2) bolo += ` · ${p.recheios[0]} / ${p.recheios[1]}`;
    const itens = (p.itensDoces ?? []).filter((i) => i.sabor && Number(i.quantidade) > 0);
    const doces = itens.length > 0 ? itens.map((i) => `${i.quantidade}x ${i.sabor}`).join(" + ") : "";
    return [bolo || "Bolo", doces].filter(Boolean).join(" + ");
  }
  return "Pedido";
}




export function PedidoForm({ initial, onSaved, onCancel }: Props) {
  const isEdit = !!initial;
  const { data: clientes = [] } = useClientes();
  const upsertCliente = useUpsertCliente();
  const upsertPedido = useUpsertPedido();
  const { data: produtos = [] } = useProdutos();
  const upsertProduto = useUpsertProduto();
  const { data: catalogoSalvo, isError: catalogoFalhou } = useCatalogo();
  const catalogo = catalogoSalvo ?? CATALOGO_PADRAO;

  // Cliente
  const [clienteId, setClienteId] = useState<string | null>(initial?.cliente_id ?? null);
  const [clienteNome, setClienteNome] = useState(initial?.nome_cliente ?? "");
  const [clienteTelefone, setClienteTelefone] = useState(initial?.telefone_cliente ?? "");
  const [clienteSearch, setClienteSearch] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Produto
  const initialTipo = (initial?.tipo_produto ?? "").toLowerCase().replace(/\s*\+\s*/g, "_").replace(/\s+/g, "_");
  const [tipo, setTipo] = useState<"bolo" | "doce" | "combo" | "bolo_doces" | "outro" | "">(
    initialTipo === "bolo" || initialTipo === "doce" || initialTipo === "combo" || initialTipo === "bolo_doces" || initialTipo === "outro" ? initialTipo : ""
  );
  const [tamanho, setTamanho] = useState(initial?.tamanho ?? "");
  const [quantidade, setQuantidade] = useState(initial?.quantidade != null ? String(initial.quantidade) : "");
  const [massa, setMassa] = useState(initial?.massa ?? "");
  const [saborDoces, setSaborDoces] = useState(initial?.sabor_doces ?? "");
  const [recheios, setRecheios] = useState<string[]>(initial?.recheios ?? []);
  const [itensDoces, setItensDoces] = useState<ItemDoce[]>(
    initialTipo === "doce" || initialTipo === "bolo_doces"
      ? parseItensDoces(initial?.sabor_doces, initial?.quantidade)
      : [{ sabor: "", quantidade: "" }]
  );

  // Produto "Outro"
  const [produtoNome, setProdutoNome] = useState(initial?.produto_outro ?? "");
  const [passos, setPassos] = useState(() => passosParaForm(initial?.etapas));

  // Adicional de vela
  const [vela, setVela] = useState<boolean>(initial?.vela ?? false);
  const [velaDescricao, setVelaDescricao] = useState(initial?.vela_descricao ?? "");

  // Observações adicionais
  const [observacoesAdicionais, setObservacoesAdicionais] = useState(initial?.observacoes_adicionais ?? "");

  // Datas
  const [dataEntrega, setDataEntrega] = useState(initial?.data_entrega ?? new Date().toISOString().slice(0, 10));
  const [horaEntrega, setHoraEntrega] = useState(initial?.hora_entrega?.slice(0, 5) ?? "");

  // Financeiro
  const [valorTotal, setValorTotal] = useState(String(initial?.valor_total ?? ""));
  const [valorRecebido, setValorRecebido] = useState(String(initial?.valor_recebido ?? ""));


  // Status / Entrega
  const [status, setStatus] = useState(initial?.status ?? "novo");
  const [tipoEntrega, setTipoEntrega] = useState(initial?.tipo_entrega ?? "");
  const [enderecoEntrega, setEnderecoEntrega] = useState(initial?.endereco_entrega ?? "");
  

  const [submitting, setSubmitting] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Suggestions for cliente
  const filteredClientes = useMemo(() => {
    if (!clienteSearch.trim()) return [];
    return clientes
      .filter((c) => matchesSearch(clienteSearch, c.nome, c.telefone))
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
    if (!tipo) {
      toast.error("Selecione o tipo do pedido");
      return;
    }
    if (tipo === "bolo" || tipo === "combo" || tipo === "bolo_doces") {
      if (!tamanho) { toast.error("Selecione o tamanho"); return; }
    }
    if (tipo === "bolo") {
      if (!massa) { toast.error("Selecione a massa"); return; }
      if (recheios.length === 0) { toast.error("Selecione ao menos um recheio"); return; }
    }
    if (tipo === "combo") {
      if (!massa) { toast.error("Selecione a massa do bolo"); return; }
      if (recheios.length === 0) { toast.error("Selecione ao menos um recheio do bolo"); return; }
    }
    if (tipo === "bolo_doces") {
      if (!massa) { toast.error("Selecione a massa do bolo"); return; }
      if (recheios.length === 0) { toast.error("Selecione ao menos um recheio do bolo"); return; }
    }
    if (tipo === "doce" || tipo === "bolo_doces") {
      const itens = itensDoces.filter((i) => i.sabor && Number(i.quantidade) > 0);
      if (itens.length === 0) { toast.error("Adicione ao menos um sabor com quantidade"); return; }
      const dup = itens.map((i) => i.sabor).find((s, i, arr) => arr.indexOf(s) !== i);
      if (dup) { toast.error(`Sabor duplicado: ${dup}`); return; }
    }


    if (tipo === "outro") {
      if (!produtoNome.trim()) { toast.error("Informe o nome do produto"); return; }
      if (!(Number(quantidade) > 0)) { toast.error("Informe a quantidade"); return; }
      const erro = validarPassos(passos);
      if (erro) { toast.error(erro); return; }
    }

    if (!dataEntrega) {
      toast.error("Informe a data de entrega");
      return;
    }

    // As regras só são refeitas quando o produto muda; senão o pedido mantém as suas.
    const lista = (r: string[] | null | undefined) => [...(r ?? [])].sort().join("|");
    const docesMudaram = () =>
      serializeItensDoces(itensDoces) !==
      serializeItensDoces(parseItensDoces(initial?.sabor_doces, initial?.quantidade));
    const produtoMudou =
      !initial ||
      tipo !== initialTipo ||
      tamanho !== (initial.tamanho ?? "") ||
      massa !== (initial.massa ?? "") ||
      lista(recheios) !== lista(initial.recheios) ||
      ((tipo === "doce" || tipo === "bolo_doces") && docesMudaram());
    if (produtoMudou && tipo !== "outro" && !catalogoSalvo) {
      toast.error(catalogoFalhou ? "Não foi possível carregar o cadastro de produtos" : "Aguarde o cadastro carregar");
      return;
    }

    const montadas = montarRegras(
      catalogo,
      { tipo, tamanho, recheios },
      tipo === initialTipo && tamanho === initial?.tamanho ? initial.regras : null,
    );
    const regras = initial && tipo === initialTipo ? manterPrazos(montadas, initial.regras) : montadas;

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

      // Produto "Outro": cadastra o novo, ou atualiza as etapas se foram alteradas aqui.
      const produtoExistente = acharProduto(produtos, produtoNome);
      const nomeOutro = produtoExistente?.nome ?? produtoNome.trim();
      const passosOutro = lerPassos(passos);
      if (tipo === "outro") {
        const alterou = !mesmosPassos(passosOutro, initial?.etapas);
        // Editar um pedido antigo não recria um produto que foi excluído.
        const mesmoProduto = !!initial?.produto_outro && !!acharProduto([{ id: "", nome: initial.produto_outro, etapas: [] }], produtoNome);
        if (alterou || (!produtoExistente && !mesmoProduto)) {
          await upsertProduto.mutateAsync({ id: produtoExistente?.id, nome: nomeOutro, etapas: passosOutro });
        }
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
        tipo_produto: tipo === "bolo_doces" ? "Bolo + Doces" : (tipo ? tipo.charAt(0).toUpperCase() + tipo.slice(1) : null),
        nome_produto: tipo === "outro"
          ? `${Number(quantidade)}x ${nomeOutro}`
          : buildNomeProduto({ tipo, tamanho, quantidade, massa, saborDoces, recheios, itensDoces }),
        tamanho: (tipo === "bolo" || tipo === "combo" || tipo === "bolo_doces") ? tamanho || null : null,
        quantidade: (tipo === "doce" || tipo === "bolo_doces")
          ? itensDoces.filter((i) => i.sabor).reduce((sum, i) => sum + (Number(i.quantidade) || 0), 0) || null
          : tipo === "outro" ? Number(quantidade) : null,
        // Só enviados quando há o que gravar ou limpar.
        ...(tipo === "outro"
          ? { produto_outro: nomeOutro, etapas: passosOutro }
          : initial?.produto_outro ? { produto_outro: null, etapas: null } : {}),
        ...(produtoMudou ? { regras } : {}),
        massa: (tipo === "bolo" || tipo === "combo" || tipo === "bolo_doces") ? massa || null : null,
        sabor_doces: (tipo === "doce" || tipo === "bolo_doces") ? serializeItensDoces(itensDoces) || null : null,

        recheios: (tipo === "bolo" || tipo === "combo" || tipo === "bolo_doces") ? (recheios.length ? recheios : null) : null,
        vela,
        vela_descricao: vela ? (velaDescricao.trim() || null) : null,
        observacoes_adicionais: observacoesAdicionais.trim() || null,
        descricao: null,
        tema: null,
        ocasiao: null,
        mensagem_topo: null,
        referencia_imagem: null,
        complexidade: null,

        data_entrega: dataEntrega,
        hora_entrega: horaEntrega || null,
        valor_total: num(valorTotal),
        valor_recebido: num(valorRecebido),
        status,
        tipo_entrega: tipoEntrega || null,
        endereco_entrega: enderecoEntrega.trim() || null,
        observacoes_internas: null,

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
          <Field label="Pedido" required>
            <Select
              value={tipo}
              onValueChange={(v) => {
                setTipo(v as "bolo" | "doce" | "combo" | "bolo_doces" | "outro");
                setProdutoNome(""); setPassos(passosParaForm(null));
                setTamanho(""); setQuantidade(""); setMassa(""); setSaborDoces(""); setRecheios([]);
                setItensDoces([{ sabor: "", quantidade: "" }]);

              }}
            >
              <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="—" /></SelectTrigger>
              <SelectContent>
                {TIPOS_PEDIDO.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>

          {(tipo === "bolo" || tipo === "combo" || tipo === "bolo_doces") && (
            <Field label={tipo === "bolo_doces" ? "Tamanho do bolo" : "Tamanho"} required>
              <Select value={tamanho} onValueChange={setTamanho}>
                <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {comAtuais((tipo === "combo" ? catalogo.combos : catalogo.tamanhos).map((t) => t.nome), tamanho).map((t) => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          )}

          {/* (doce: itens são renderizados abaixo, em coluna inteira) */}

          {tipo === "outro" && (
            <ProdutoOutroFields
              produtos={produtos}
              nome={produtoNome}
              onNome={setProdutoNome}
              quantidade={quantidade}
              onQuantidade={setQuantidade}
              passos={passos}
              onPassos={setPassos}
            />
          )}


          {(tipo === "bolo" || tipo === "combo" || tipo === "bolo_doces") && (
            <Field label={tipo === "bolo" ? "Massa" : "Massa do bolo"} required>
              <Select value={massa} onValueChange={setMassa}>
                <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {comAtuais(catalogo.massas, massa).map((m) => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
          )}

          {tipo === "doce" && (
            <div className="sm:col-span-2">
              <Field label="Sabores e quantidades" required>
                <div className="space-y-2">
                  {itensDoces.map((item, idx) => {
                    const saboresUsados = itensDoces.map((i, j) => j !== idx ? i.sabor : "").filter(Boolean);
                    return (
                      <div key={idx} className="flex gap-2 items-start">
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          value={item.quantidade}
                          onChange={(e) => {
                            const v = e.target.value.replace(/\D/g, "");
                            setItensDoces((prev) => {
                              const next = prev.map((it, i) => i === idx ? { ...it, quantidade: v } : it);
                              const last = next[next.length - 1];
                              if (idx === next.length - 1 && last.sabor && Number(last.quantidade) > 0 && next.length < catalogo.sabores.length) {
                                next.push({ sabor: "", quantidade: "" });
                              }
                              return next;
                            });
                          }}
                          className="bg-card font-mono text-base h-11 w-24"
                          placeholder="Qtd"
                        />
                        <div className="flex-1">
                          <Select
                            value={item.sabor}
                            onValueChange={(v) => setItensDoces((prev) => {
                              const next = prev.map((it, i) => i === idx ? { ...it, sabor: v } : it);
                              const last = next[next.length - 1];
                              if (idx === next.length - 1 && last.sabor && Number(last.quantidade) > 0 && next.length < catalogo.sabores.length) {
                                next.push({ sabor: "", quantidade: "" });
                              }
                              return next;
                            })}
                          >

                            <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="Sabor" /></SelectTrigger>
                            <SelectContent>
                              {comAtuais(catalogo.sabores, item.sabor).filter((s) => !saboresUsados.includes(s)).map((s) => (
                                <SelectItem key={s} value={s}>{s}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {itensDoces.length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-11 w-11 shrink-0"
                            onClick={() => setItensDoces((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remover sabor"
                          >
                            <X className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                        )}
                      </div>
                    );
                  })}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setItensDoces((prev) => [...prev, { sabor: "", quantidade: "" }])}
                    disabled={itensDoces.length >= catalogo.sabores.length}
                    className="font-mono uppercase tracking-[0.18em] text-xs"
                  >
                    + Adicionar sabor
                  </Button>
                  {(() => {
                    const total = itensDoces.reduce((s, i) => s + (Number(i.quantidade) || 0), 0);
                    return total > 0 ? (
                      <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Total: {total} doces
                      </p>
                    ) : null;
                  })()}
                </div>
              </Field>
            </div>
          )}


          {(tipo === "bolo" || tipo === "combo" || tipo === "bolo_doces") && (
            <div className="sm:col-span-2">
              <Field label={`Recheio ${tipo === "bolo" ? "" : "do bolo "}(máx. 2 — 1 = inteiro · 2 = metade/metade)`} required>
                <div className="surface-card p-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {comAtuais(catalogo.recheios.map((x) => x.nome), ...recheios).map((r) => {
                    const checked = recheios.includes(r);
                    const disabled = !checked && recheios.length >= 2;
                    return (
                      <label
                        key={r}
                        className={cn(
                          "flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer transition-colors",
                          checked ? "bg-secondary/60" : "hover:bg-secondary/30",
                          disabled && "opacity-40 cursor-not-allowed",
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          disabled={disabled}
                          onCheckedChange={(v) => {
                            if (v) setRecheios((prev) => prev.length < 2 ? [...prev, r] : prev);
                            else setRecheios((prev) => prev.filter((x) => x !== r));
                          }}
                        />
                        <span className="font-serif text-sm">{r}</span>
                      </label>
                    );
                  })}
                </div>
                {recheios.length > 0 && (
                  <p className="mt-2 font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
                    {recheios.length === 1 ? `Recheio único: ${recheios[0]}` : `Metade ${recheios[0]} · metade ${recheios[1]}`}
                  </p>
                )}
              </Field>
            </div>
          )}

          {tipo === "bolo_doces" && (
            <div className="sm:col-span-2">
              <Field label="Sabores e quantidades (doces)" required>
                <div className="space-y-2">
                  {itensDoces.map((item, idx) => {
                    const saboresUsados = itensDoces.map((i, j) => j !== idx ? i.sabor : "").filter(Boolean);
                    return (
                      <div key={idx} className="flex gap-2 items-start">
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          value={item.quantidade}
                          onChange={(e) => {
                            const v = e.target.value.replace(/\D/g, "");
                            setItensDoces((prev) => {
                              const next = prev.map((it, i) => i === idx ? { ...it, quantidade: v } : it);
                              const last = next[next.length - 1];
                              if (idx === next.length - 1 && last.sabor && Number(last.quantidade) > 0 && next.length < catalogo.sabores.length) {
                                next.push({ sabor: "", quantidade: "" });
                              }
                              return next;
                            });
                          }}
                          className="bg-card font-mono text-base h-11 w-24"
                          placeholder="Qtd"
                        />
                        <div className="flex-1">
                          <Select
                            value={item.sabor}
                            onValueChange={(v) => setItensDoces((prev) => {
                              const next = prev.map((it, i) => i === idx ? { ...it, sabor: v } : it);
                              const last = next[next.length - 1];
                              if (idx === next.length - 1 && last.sabor && Number(last.quantidade) > 0 && next.length < catalogo.sabores.length) {
                                next.push({ sabor: "", quantidade: "" });
                              }
                              return next;
                            })}
                          >
                            <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue placeholder="Sabor" /></SelectTrigger>
                            <SelectContent>
                              {comAtuais(catalogo.sabores, item.sabor).filter((s) => !saboresUsados.includes(s)).map((s) => (
                                <SelectItem key={s} value={s}>{s}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {itensDoces.length > 1 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-11 w-11 shrink-0"
                            onClick={() => setItensDoces((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label="Remover sabor"
                          >
                            <X className="h-4 w-4" strokeWidth={1.5} />
                          </Button>
                        )}
                      </div>
                    );
                  })}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setItensDoces((prev) => [...prev, { sabor: "", quantidade: "" }])}
                    disabled={itensDoces.length >= catalogo.sabores.length}
                    className="font-mono uppercase tracking-[0.18em] text-xs"
                  >
                    + Adicionar sabor
                  </Button>
                  {(() => {
                    const total = itensDoces.reduce((s, i) => s + (Number(i.quantidade) || 0), 0);
                    return total > 0 ? (
                      <p className="font-mono text-[0.65rem] uppercase tracking-[0.16em] text-muted-foreground">
                        Total: {total} doces
                      </p>
                    ) : null;
                  })()}
                </div>
              </Field>
            </div>
          )}
        </div>
      </Section>

      {/* Adicionais */}
      <Section title="Adicionais">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Adicional de vela">
            <Select value={vela ? "sim" : "nao"} onValueChange={(v) => setVela(v === "sim")}>
              <SelectTrigger className="bg-card font-serif text-base h-11"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="nao">Não</SelectItem>
                <SelectItem value="sim">Sim</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {vela && (
            <Field label="Qual vela">
              <Input
                value={velaDescricao}
                onChange={(e) => setVelaDescricao(e.target.value)}
                placeholder="Descreva a vela"
                className="bg-card font-serif text-base h-11"
              />
            </Field>
          )}
        </div>
      </Section>

      {/* Observações adicionais */}
      <Section title="Observações adicionais">
        <Field label="Informações extras">
          <Textarea
            value={observacoesAdicionais}
            onChange={(e) => setObservacoesAdicionais(e.target.value)}
            placeholder="Digite aqui qualquer informação extra sobre o pedido…"
            className="bg-card font-serif text-base min-h-[100px]"
          />
        </Field>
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
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Valor total (R$)">
            <Input inputMode="decimal" value={valorTotal} onChange={(e) => setValorTotal(e.target.value)} className="bg-card font-mono text-base h-11" placeholder="0,00" />
          </Field>
          <Field label="Valor já recebido (R$)">
            <Input inputMode="decimal" value={valorRecebido} onChange={(e) => setValorRecebido(e.target.value)} className="bg-card font-mono text-base h-11" placeholder="0,00" />
          </Field>

        </div>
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
