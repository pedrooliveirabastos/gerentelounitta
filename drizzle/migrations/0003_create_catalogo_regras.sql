-- Cadastro editável de Bolo, Doce e Combo, e o retrato das regras em cada pedido.
CREATE TABLE public.catalogo (
  user_id uuid PRIMARY KEY,
  dados jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON public.catalogo TO authenticated;
--> statement-breakpoint
GRANT ALL ON public.catalogo TO service_role;
--> statement-breakpoint
ALTER TABLE public.catalogo ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY catalogo_select_own ON public.catalogo FOR SELECT USING (auth.uid() = user_id);
--> statement-breakpoint
CREATE POLICY catalogo_insert_own ON public.catalogo FOR INSERT WITH CHECK (auth.uid() = user_id);
--> statement-breakpoint
CREATE POLICY catalogo_update_own ON public.catalogo FOR UPDATE USING (auth.uid() = user_id);
--> statement-breakpoint
CREATE POLICY catalogo_delete_own ON public.catalogo FOR DELETE USING (auth.uid() = user_id);
--> statement-breakpoint
CREATE TRIGGER trg_catalogo_updated_at BEFORE UPDATE ON public.catalogo
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
--> statement-breakpoint
ALTER TABLE public.pedidos ADD COLUMN IF NOT EXISTS regras jsonb;
