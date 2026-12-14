import { useState } from "react";
import { Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PRAZOS_PADRAO, propagarNomes, validarCatalogo, type Catalogo, type Prazos } from "@/lib/catalogo";
import { useCatalogo, useSalvarCatalogo } from "@/lib/queries";
import { ETAPA_LABEL } from "@/lib/todo";

type Lista = "tamanhos" | "massas" | "recheios" | "sabores" | "combos";
type Secao = Lista | "prazos";

const TITULOS: Record<Secao, string> = {
  tamanhos: "Tamanhos de bolo",
  massas: "Massas",
  recheios: "Recheios",
  sabores: "Sabores de doce",
  combos: "Combos",
  prazos: "Prazos do To Do",
};

const ETAPAS = Object.keys(PRAZOS_PADRAO) as (keyof Prazos)[];
const prazoEmTexto = (dias: number) =>
  dias === 0 ? "no dia da entrega" : `${dias} dia${dias > 1 ? "s" : ""} antes`;

/** Linha em edição: tudo texto; `original` permite acompanhar renomeações. */
type Linha = {
  original: string;
  nome: string;
  receitas: string;
  adicional: boolean;
  tamanho: string;
  doces: { sabor: string; quantidade: string }[];
};

const linhaVazia = (): Linha => ({
  original: "",
  nome: "",
  receitas: "",
  adicional: false,
  tamanho: "",
  doces: [],
});
const decimal = (n: number) => String(n).replace(".", ",");

function paraLinhas(c: Catalogo, secao: Lista): Linha[] {
  const base = (nome: string): Linha => ({ ...linhaVazia(), original: nome, nome });
  switch (secao) {
    case "tamanhos":
      return c.tamanhos.map((t) => ({ ...base(t.nome), receitas: decimal(t.receitas) }));
    case "massas":
      return c.massas.map(base);
    case "sabores":
      return c.sabores.map(base);
    case "recheios":
      return c.recheios.map((r) => ({ ...base(r.nome), adicional: r.adicional }));
    case "combos":
      return c.combos.map((x) => ({
        ...base(x.nome),
        tamanho: x.tamanho,
        doces: x.doces.map((d) => ({ sabor: d.sabor, quantidade: String(d.quantidade) })),
      }));
  }
}

function aplicar(c: Catalogo, secao: Lista, linhas: Linha[]): Catalogo {
  const nome = (l: Linha) => l.nome.trim();
  const renomeados = new Map(
    linhas.filter((l) => l.original && nome(l) !== l.original).map((l) => [l.original, nome(l)]),
  );
  switch (secao) {
    case "tamanhos": {
      const tamanhos = linhas.map((l) => ({ nome: nome(l), receitas: Number(l.receitas.replace(",", ".")) }));
      return propagarNomes({ ...c, tamanhos }, renomeados, "tamanho");
    }
    case "massas":
      return { ...c, massas: linhas.map(nome) };
    case "sabores":
      return propagarNomes({ ...c, sabores: linhas.map(nome) }, renomeados, "sabor");
    case "recheios":
      return { ...c, recheios: linhas.map((l) => ({ nome: nome(l), adicional: l.adicional })) };
    case "combos":
      return {
        ...c,
        combos: linhas.map((l) => ({
          nome: nome(l),
          tamanho: l.tamanho,
          doces: l.doces.map((d) => ({ sabor: d.sabor, quantidade: Number(d.quantidade) })),
        })),
      };
  }
}

function resumo(c: Catalogo, secao: Secao): string[] {
  switch (secao) {
    case "tamanhos":
      return c.tamanhos.map((t) => `${t.nome}: ${decimal(t.receitas)} de recheio`);
    case "massas":
      return c.massas;
    case "sabores":
      return c.sabores;
    case "recheios":
      return c.recheios.map((r) => (r.adicional ? `${r.nome} (adicional)` : r.nome));
    case "combos":
      return c.combos.map((x) => {
        const doces = x.doces.map((d) => `${d.quantidade} ${d.sabor}`).join(", ");
        return `${x.nome}: bolo ${x.tamanho} + ${doces || "sem doces"}`;
      });
    case "prazos":
      return [
        ...ETAPAS.map((e) => `${ETAPA_LABEL[e]}: ${prazoEmTexto(c.prazos[e])}`),
        `1 receita de doce rende ${c.docesPorReceita}`,
      ];
  }
}

export function CatalogoEditor() {
  const { data: catalogo, isLoading, error } = useCatalogo();
  const [secao, setSecao] = useState<Secao | null>(null);

  if (isLoading) return <p className="font-serif italic text-muted-foreground">carregando…</p>;
  if (error || !catalogo) {
    return <p className="font-serif text-destructive">Erro ao carregar o cadastro: {error?.message}</p>;
  }

  return (
    <div className="space-y-4">
      <p className="font-serif text-sm text-muted-foreground italic">
        As mudanças valem para pedidos novos. Os já lançados continuam como estão.
      </p>
      {(Object.keys(TITULOS) as Secao[]).map((s) => (
        <section key={s} className="surface-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl">{TITULOS[s]}</h2>
            <Button variant="outline" size="icon" onClick={() => setSecao(s)} aria-label={`Editar ${TITULOS[s]}`}>
              <Pencil className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </div>
          <ul className={s === "combos" ? "mt-2 space-y-1" : "mt-2 flex flex-wrap gap-2"}>
            {resumo(catalogo, s).map((item) => (
              <li
                key={item}
                className={
                  s === "combos" ? "font-serif text-base" : "rounded-md bg-secondary/60 px-2 py-1 font-serif text-sm"
                }
              >
                {item}
              </li>
            ))}
          </ul>
        </section>
      ))}

      <Dialog open={!!secao} onOpenChange={(aberto) => !aberto && setSecao(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{secao && TITULOS[secao]}</DialogTitle>
          </DialogHeader>
          {secao === "prazos" ? (
            <FormularioPrazos catalogo={catalogo} onFechar={() => setSecao(null)} />
          ) : (
            secao && <Formulario key={secao} catalogo={catalogo} secao={secao} onFechar={() => setSecao(null)} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function useSalvar(onFechar: () => void) {
  const salvarCatalogo = useSalvarCatalogo();
  const salvar = async (novo: Catalogo) => {
    const erro = validarCatalogo(novo);
    if (erro) return void toast.error(erro);
    try {
      await salvarCatalogo.mutateAsync(novo);
      toast.success("Cadastro atualizado");
      onFechar();
    } catch (e) {
      toast.error("Erro ao salvar", { description: (e as Error).message });
    }
  };
  return { salvar, salvando: salvarCatalogo.isPending };
}

function Rodape({
  salvando,
  onSalvar,
  onFechar,
}: {
  salvando: boolean;
  onSalvar: () => void;
  onFechar: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 pt-2 border-t border-border">
      <Button type="button" variant="outline" onClick={onFechar}>
        Cancelar
      </Button>
      <Button type="button" onClick={onSalvar} disabled={salvando}>
        {salvando ? "Salvando…" : "Salvar"}
      </Button>
    </div>
  );
}

function FormularioPrazos({ catalogo, onFechar }: { catalogo: Catalogo; onFechar: () => void }) {
  const { salvar, salvando } = useSalvar(onFechar);
  const [dias, setDias] = useState(
    () => Object.fromEntries(ETAPAS.map((e) => [e, String(catalogo.prazos[e])])) as Record<keyof Prazos, string>,
  );
  const [porReceita, setPorReceita] = useState(String(catalogo.docesPorReceita));
  // Campo vazio não é zero: a validação precisa recusar.
  const numero = (texto: string) => (texto === "" ? NaN : Number(texto));

  const montar = (): Catalogo => ({
    ...catalogo,
    prazos: Object.fromEntries(ETAPAS.map((e) => [e, numero(dias[e])])) as Prazos,
    docesPorReceita: numero(porReceita),
  });

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex gap-2 items-end">
        <span className="label-mono text-[0.6rem] flex-1">Etapa</span>
        <span className="label-mono text-[0.6rem] w-24 sm:w-32">
          Dias antes da entrega
          <span className="block normal-case tracking-normal text-muted-foreground">0 = no dia</span>
        </span>
      </div>
      {ETAPAS.map((etapa) => (
        <div key={etapa} className="flex gap-2 items-center">
          <Label htmlFor={`prazo-${etapa}`} className="font-serif text-base flex-1 min-w-0">
            {ETAPA_LABEL[etapa]}
          </Label>
          <Input
            id={`prazo-${etapa}`}
            inputMode="numeric"
            value={dias[etapa]}
            onChange={(e) => setDias((prev) => ({ ...prev, [etapa]: e.target.value.replace(/\D/g, "") }))}
            className="bg-card font-mono text-base h-10 w-24 sm:w-32 shrink-0"
          />
        </div>
      ))}
      <div className="flex gap-2 items-center pt-3 border-t border-border">
        <Label htmlFor="doces-por-receita" className="font-serif text-base flex-1 min-w-0">
          Doces por receita
        </Label>
        <Input
          id="doces-por-receita"
          inputMode="numeric"
          value={porReceita}
          onChange={(e) => setPorReceita(e.target.value.replace(/\D/g, ""))}
          className="bg-card font-mono text-base h-10 w-24 sm:w-32 shrink-0"
        />
      </div>
      <Rodape salvando={salvando} onSalvar={() => salvar(montar())} onFechar={onFechar} />
    </div>
  );
}

function Formulario({
  catalogo,
  secao,
  onFechar,
}: {
  catalogo: Catalogo;
  secao: Lista;
  onFechar: () => void;
}) {
  const { salvar, salvando } = useSalvar(onFechar);
  const [linhas, setLinhas] = useState(() => paraLinhas(catalogo, secao));
  const alterar = (idx: number, mudanca: Partial<Linha>) =>
    setLinhas((prev) => prev.map((l, i) => (i === idx ? { ...l, ...mudanca } : l)));

  return (
    <div className="min-w-0 space-y-3">
      {secao === "recheios" && (
        <p className="font-serif text-sm text-muted-foreground italic">
          "Adicional" não entra na divisão das receitas de recheio.
        </p>
      )}
      {secao !== "combos" && (
        <div className="flex gap-2 items-end">
          <span className="label-mono text-[0.6rem] flex-1">Nome</span>
          {secao === "tamanhos" && <span className="label-mono text-[0.6rem] w-24 sm:w-32">Receitas de recheio</span>}
          {secao === "recheios" && <span className="label-mono text-[0.6rem] w-20">Adicional</span>}
          <span className="w-10 shrink-0" />
        </div>
      )}

      {linhas.map((linha, idx) => (
        <div key={idx} className={secao === "combos" ? "surface-card p-3 space-y-2" : ""}>
          <div className="flex gap-2 items-center">
            <Input
              value={linha.nome}
              onChange={(e) => alterar(idx, { nome: e.target.value })}
              placeholder="Nome"
              aria-label="Nome"
              className="bg-card font-serif text-base h-10 flex-1 min-w-0"
            />
            {secao === "tamanhos" && (
              <Input
                inputMode="decimal"
                value={linha.receitas}
                onChange={(e) => alterar(idx, { receitas: e.target.value.replace(/[^\d.,]/g, "") })}
                aria-label="Receitas de recheio"
                className="bg-card font-mono text-base h-10 w-24 sm:w-32 shrink-0"
              />
            )}
            {secao === "recheios" && (
              <div className="w-20 flex justify-center">
                <Checkbox
                  checked={linha.adicional}
                  onCheckedChange={(v) => alterar(idx, { adicional: v === true })}
                  aria-label="Adicional"
                />
              </div>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-10 w-10 shrink-0"
              onClick={() => setLinhas((prev) => prev.filter((_, i) => i !== idx))}
              aria-label={`Remover ${linha.nome}`}
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </div>
          {secao === "combos" && (
            <DocesCombo catalogo={catalogo} linha={linha} onMudar={(mudanca) => alterar(idx, mudanca)} />
          )}
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={() => setLinhas((prev) => [...prev, linhaVazia()])}
        className="font-mono uppercase tracking-[0.18em] text-xs"
      >
        + Adicionar
      </Button>

      <Rodape salvando={salvando} onSalvar={() => salvar(aplicar(catalogo, secao, linhas))} onFechar={onFechar} />
    </div>
  );
}

function DocesCombo({
  catalogo,
  linha,
  onMudar,
}: {
  catalogo: Catalogo;
  linha: Linha;
  onMudar: (mudanca: Partial<Linha>) => void;
}) {
  const alterar = (idx: number, mudanca: Partial<Linha["doces"][number]>) =>
    onMudar({ doces: linha.doces.map((d, i) => (i === idx ? { ...d, ...mudanca } : d)) });

  return (
    <div className="space-y-2">
      <Label className="label-mono">Tamanho do bolo</Label>
      <Select value={linha.tamanho} onValueChange={(tamanho) => onMudar({ tamanho })}>
        <SelectTrigger className="bg-card font-serif text-base h-10 min-w-0 [&>span]:truncate">
          <SelectValue placeholder="—" />
        </SelectTrigger>
        <SelectContent>
          {catalogo.tamanhos.map((t) => (
            <SelectItem key={t.nome} value={t.nome}>
              {t.nome}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Label className="label-mono">Doces do combo</Label>
      {linha.doces.map((doce, idx) => (
        <div key={idx} className="flex gap-2">
          <Input
            inputMode="numeric"
            value={doce.quantidade}
            onChange={(e) => alterar(idx, { quantidade: e.target.value.replace(/\D/g, "") })}
            placeholder="Qtd"
            aria-label="Quantidade"
            className="bg-card font-mono text-base h-10 w-16 sm:w-20 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <Select value={doce.sabor} onValueChange={(sabor) => alterar(idx, { sabor })}>
              <SelectTrigger className="bg-card font-serif text-base h-10 min-w-0 [&>span]:truncate">
                <SelectValue placeholder="Sabor" />
              </SelectTrigger>
              <SelectContent>
                {[...new Set([...catalogo.sabores, ...(doce.sabor ? [doce.sabor] : [])])].map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-10 w-10 shrink-0"
            onClick={() => onMudar({ doces: linha.doces.filter((_, i) => i !== idx) })}
            aria-label="Remover doce"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onMudar({ doces: [...linha.doces, { sabor: "", quantidade: "" }] })}
      >
        + Adicionar doce
      </Button>
    </div>
  );
}
