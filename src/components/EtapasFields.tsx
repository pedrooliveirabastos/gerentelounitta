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
      <Label className="label-mono block">
        Etapas do To Do<span className="text-destructive ml-1">*</span>
      </Label>
      <div className="flex gap-2 items-end">
        <span className="label-mono text-[0.6rem] flex-1">Nome da etapa</span>
        <div className="w-24 sm:w-32 shrink-0">
          <span className="label-mono text-[0.6rem] block leading-snug">Dias antes da entrega</span>
          <span className="font-serif text-sm text-muted-foreground italic">0 = no dia</span>
        </div>
        {passos.length > 1 && <span className="w-11 shrink-0" />}
      </div>
      {passos.map((passo, idx) => (
        <div key={idx} className="flex gap-2 items-center">
          <Input
            value={passo.nome}
            onChange={(e) => alterar(idx, { nome: e.target.value })}
            placeholder="Ex.: Fazer massa"
            aria-label="Nome da etapa"
            className="bg-card font-serif text-base h-11 flex-1 min-w-0"
          />
          <Input
            inputMode="numeric"
            value={passo.dias}
            onChange={(e) => alterar(idx, { dias: soDigitos(e.target.value).slice(0, 2) })}
            placeholder="Ex.: 2"
            aria-label="Dias antes da entrega"
            className="bg-card font-mono text-base h-11 w-24 sm:w-32 shrink-0"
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
    </div>
  );
}
