
-- Tabela para status (check) de tarefas geradas a partir de pedidos
CREATE TABLE public.pedido_tarefas_status (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  tarefa_id text NOT NULL,
  pedido_id uuid REFERENCES public.pedidos(id) ON DELETE CASCADE,
  feito boolean NOT NULL DEFAULT false,
  feito_em timestamptz,
  ordem integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, tarefa_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pedido_tarefas_status TO authenticated;
GRANT ALL ON public.pedido_tarefas_status TO service_role;

ALTER TABLE public.pedido_tarefas_status ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tarefas_status_select_own" ON public.pedido_tarefas_status
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "tarefas_status_insert_own" ON public.pedido_tarefas_status
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tarefas_status_update_own" ON public.pedido_tarefas_status
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "tarefas_status_delete_own" ON public.pedido_tarefas_status
  FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER trg_tarefas_status_updated_at
  BEFORE UPDATE ON public.pedido_tarefas_status
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_tarefas_status_user ON public.pedido_tarefas_status(user_id);
CREATE INDEX idx_tarefas_status_pedido ON public.pedido_tarefas_status(pedido_id);

-- Tabela de tarefas manuais (adicionadas à mão pela usuária)
CREATE TABLE public.tarefas_manuais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  titulo text NOT NULL,
  etapa text NOT NULL DEFAULT 'outro',
  data date NOT NULL,
  feito boolean NOT NULL DEFAULT false,
  feito_em timestamptz,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tarefas_manuais TO authenticated;
GRANT ALL ON public.tarefas_manuais TO service_role;

ALTER TABLE public.tarefas_manuais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tarefas_manuais_select_own" ON public.tarefas_manuais
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "tarefas_manuais_insert_own" ON public.tarefas_manuais
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "tarefas_manuais_update_own" ON public.tarefas_manuais
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "tarefas_manuais_delete_own" ON public.tarefas_manuais
  FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER trg_tarefas_manuais_updated_at
  BEFORE UPDATE ON public.tarefas_manuais
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_tarefas_manuais_user_data ON public.tarefas_manuais(user_id, data);
