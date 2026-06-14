CREATE OR REPLACE FUNCTION public.recalc_status_pagamento()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.valor_total <= 0 THEN
    -- Não força nada: respeita o status atual (default 'pendente' no insert,
    -- ou o valor explicitamente enviado pelo app).
    RETURN NEW;
  ELSIF NEW.valor_recebido <= 0 THEN
    NEW.status_pagamento := 'pendente';
  ELSIF NEW.valor_recebido < NEW.valor_total THEN
    NEW.status_pagamento := 'parcial';
  ELSE
    NEW.status_pagamento := 'pago';
  END IF;
  RETURN NEW;
END;
$$;

-- Reverter pedidos zerados que foram marcados como pagos pela migração anterior
-- mas que ainda não tinham sido confirmados manualmente.
UPDATE public.pedidos
SET status_pagamento = 'pendente'
WHERE valor_total <= 0 AND valor_recebido <= 0 AND status_pagamento = 'pago';