import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PassoForm } from "@/lib/produtos";

interface Props {
  passos: PassoForm[];
  onPassos: (passos: PassoForm[]) => void;
}

export const soDigitos = (v: string) => v.replace(/\D/g, "");

export function EtapasFields({ passos, onPassos }: Props) {
  const alterar = (idx: number, mudanca: Partial<PassoForm>) =>
    onPassos(passos.map((p, i) => (i === idx ? { ...p, ...mudanca } : p)));

  return (
    <div className="space-y-2">
      <Label className="label-mono">
        Etapas do To Do · dias antes da entrega<span className="text-destructive ml-1">*</span>
      </Label>
      {passos.map((passo, idx) => (
        <div key={idx} className="flex gap-2 items-center">
          <Input
            value={passo.nome}
            onChange={(e) => alterar(idx, { nome: e.target.value })}
            placeholder="Ex.: Fazer massa"
            aria-label="Nome da etapa"
            className="bg-card font-serif text-base h-11 flex-1"
          />
          <Input
            inputMode="numeric"
            value={passo.dias}
            onChange={(e) => alterar(idx, { dias: soDigitos(e.target.value).slice(0, 2) })}
            placeholder="Dias"
            aria-label="Dias antes da entrega"
            className="bg-card font-mono text-base h-11 w-20"
          />
          {passos.length > 1 && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="h-11 w-11 shrink-0"
              onClick={() => onPassos(passos.filter((_, i) => i !== idx))}
              aria-label="Remover etapa"
            >
              <X className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          )}
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        onClick={() => onPassos([...passos, { nome: "", dias: "" }])}
        className="font-mono uppercase tracking-[0.18em] text-xs"
      >
        + Adicionar etapa
      </Button>
      <p className="font-serif text-sm text-muted-foreground italic">0 = no dia da entrega</p>
    </div>
  );
}
