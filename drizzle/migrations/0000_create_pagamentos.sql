CREATE TABLE public.pagamentos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  pedido_id UUID REFERENCES public.pedidos(id) ON DELETE CASCADE,
  valor NUMERIC NOT NULL,
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pagamentos TO authenticated;
GRANT ALL ON public.pagamentos TO service_role;

ALTER TABLE public.pagamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY pagamentos_select_own ON public.pagamentos FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY pagamentos_insert_own ON public.pagamentos FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY pagamentos_update_own ON public.pagamentos FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY pagamentos_delete_own ON public.pagamentos FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX pagamentos_user_data_idx ON public.pagamentos (user_id, data);