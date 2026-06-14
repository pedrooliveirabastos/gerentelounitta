CREATE OR REPLACE FUNCTION public.recalc_status_pagamento()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.valor_total <= 0 THEN
    NEW.status_pagamento := 'pago';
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

UPDATE public.pedidos SET valor_total = valor_total WHERE valor_total <= 0 AND status_pagamento <> 'pago';