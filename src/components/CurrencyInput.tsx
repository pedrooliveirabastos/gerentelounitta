import * as React from "react";
import { Input } from "@/components/ui/input";
import { formatCentsBR, parseCurrencyToCents, reaisToCents } from "@/lib/format";

type CurrencyInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "onChange" | "type"
> & {
  /** Valor em REAIS (ex.: 12.34). */
  value: number | string;
  /** Recebe o valor em REAIS já parseado. */
  onChange: (reais: number) => void;
};

/**
 * Input de moeda BRL com máscara automática.
 * Exibe "R$ 1.234,56" enquanto o usuário digita só números.
 */
export const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ value, onChange, className, ...props }, ref) => {
    const numericValue = typeof value === "string" ? Number(value) : value;
    const cents = Number.isFinite(numericValue) ? reaisToCents(numericValue) : 0;
    const display = cents > 0 ? `R$ ${formatCentsBR(cents)}` : "";

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newCents = parseCurrencyToCents(e.target.value);
      onChange(newCents / 100);
    };

    return (
      <Input
        {...props}
        ref={ref}
        type="text"
        inputMode="numeric"
        value={display}
        onChange={handleChange}
        placeholder={props.placeholder ?? "R$ 0,00"}
        className={className}
      />
    );
  },
);

CurrencyInput.displayName = "CurrencyInput";
