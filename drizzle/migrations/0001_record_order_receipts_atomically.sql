CREATE OR REPLACE FUNCTION public.record_order_receipt() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE delta numeric;
BEGIN
  IF TG_OP = 'INSERT' THEN
    delta := COALESCE(NEW.valor_recebido, 0);
  ELSE
    delta := COALESCE(NEW.valor_recebido, 0) - COALESCE(OLD.valor_recebido, 0);
  END IF;
  IF delta > 0 THEN
    INSERT INTO public.pagamentos (user_id, pedido_id, valor, data)
    VALUES (NEW.user_id, NEW.id, delta, (now() AT TIME ZONE 'America/Sao_Paulo')::date);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.record_order_receipt() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_record_order_receipt AFTER INSERT OR UPDATE OF valor_recebido ON public.pedidos FOR EACH ROW EXECUTE FUNCTION public.record_order_receipt();