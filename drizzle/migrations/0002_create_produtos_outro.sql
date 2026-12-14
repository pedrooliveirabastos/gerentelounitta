-- Produtos do tipo "Outro": guarda o nome e as etapas para sugerir nos próximos pedidos.
CREATE TABLE public.produtos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  nome text NOT NULL,
  etapas jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE UNIQUE INDEX produtos_user_nome_idx ON public.produtos (user_id, lower(nome));
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON public.produtos TO authenticated;
--> statement-breakpoint
GRANT ALL ON public.produtos TO service_role;
--> statement-breakpoint
ALTER TABLE public.produtos ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY produtos_select_own ON public.produtos FOR SELECT USING (auth.uid() = user_id);
--> statement-breakpoint
CREATE POLICY produtos_insert_own ON public.produtos FOR INSERT WITH CHECK (auth.uid() = user_id);
--> statement-breakpoint
CREATE POLICY produtos_update_own ON public.produtos FOR UPDATE USING (auth.uid() = user_id);
--> statement-breakpoint
CREATE POLICY produtos_delete_own ON public.produtos FOR DELETE USING (auth.uid() = user_id);
--> statement-breakpoint
CREATE TRIGGER trg_produtos_updated_at BEFORE UPDATE ON public.produtos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
--> statement-breakpoint
ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS produto_outro text,
  ADD COLUMN IF NOT EXISTS etapas jsonb;
