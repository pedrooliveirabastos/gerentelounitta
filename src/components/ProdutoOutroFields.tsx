import { useState } from "react";
import { EtapasFields, soDigitos } from "@/components/EtapasFields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { acharProduto, passosParaForm, passoVazio, type PassoForm } from "@/lib/produtos";
import type { Produto } from "@/lib/queries";
import { matchesSearch } from "@/lib/search";

interface Props {
  produtos: Produto[];
  nome: string;
  onNome: (nome: string) => void;
  quantidade: string;
  onQuantidade: (quantidade: string) => void;
  passos: PassoForm[];
  onPassos: (passos: PassoForm[]) => void;
}

export function ProdutoOutroFields({ produtos, nome, onNome, quantidade, onQuantidade, passos, onPassos }: Props) {
  const [aberto, setAberto] = useState(false);
  const sugestoes = produtos.filter((p) => matchesSearch(nome, p.nome) && p.nome !== nome).slice(0, 6);

  const escolher = (produto: Produto) => {
    onNome(produto.nome);
    onPassos(passosParaForm(produto.etapas));
    setAberto(false);
  };

  // Nome digitado por inteiro, sem clicar na sugestão: preenche as etapas se ainda não há nenhuma.
  const aoSair = () => {
    setAberto(false);
    const produto = acharProduto(produtos, nome);
    if (produto && passos.every(passoVazio)) onPassos(passosParaForm(produto.etapas));
  };

  return (
    <>
      <div className="space-y-1.5 relative">
        <Label className="label-mono">
          Nome do produto<span className="text-destructive ml-1">*</span>
        </Label>
        <Input
          value={nome}
          onChange={(e) => {
            onNome(e.target.value);
            setAberto(true);
          }}
          onFocus={() => setAberto(true)}
          onBlur={aoSair}
          placeholder="Ex.: Brownie"
          autoComplete="off"
          className="bg-card font-serif text-base h-11"
        />
        {aberto && sugestoes.length > 0 && (
          <ul className="absolute z-10 w-full surface-card overflow-hidden">
            {sugestoes.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  // mousedown acontece antes do blur, que fecharia a lista.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => escolher(p)}
                  className="w-full text-left px-4 py-2.5 hover:bg-secondary/60 transition-colors"
                >
                  <p className="font-serif text-base">{p.nome}</p>
                  <p className="font-mono text-[0.7rem] uppercase tracking-wider text-muted-foreground">
                    {p.etapas.map((e) => e.nome).join(" · ")}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="label-mono">
          Quantidade<span className="text-destructive ml-1">*</span>
        </Label>
        <Input
          inputMode="numeric"
          value={quantidade}
          onChange={(e) => onQuantidade(soDigitos(e.target.value))}
          className="bg-card font-mono text-base h-11"
        />
      </div>

      <div className="sm:col-span-2">
        <EtapasFields passos={passos} onPassos={onPassos} />
      </div>
    </>
  );
}
