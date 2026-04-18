
-- Função utilitária para updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- ===========================
-- CLIENTES
-- ===========================
CREATE TABLE public.clientes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  nome TEXT NOT NULL,
  telefone TEXT,
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.clientes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "clientes_select_own" ON public.clientes
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "clientes_insert_own" ON public.clientes
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "clientes_update_own" ON public.clientes
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "clientes_delete_own" ON public.clientes
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_clientes_user ON public.clientes(user_id);
CREATE INDEX idx_clientes_telefone ON public.clientes(telefone);

CREATE TRIGGER trg_clientes_updated_at
  BEFORE UPDATE ON public.clientes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ===========================
-- PEDIDOS
-- ===========================
CREATE TABLE public.pedidos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  cliente_id UUID REFERENCES public.clientes(id) ON DELETE SET NULL,

  nome_cliente TEXT NOT NULL,
  telefone_cliente TEXT,

  data_entrega DATE NOT NULL,
  hora_entrega TIME,

  tipo_produto TEXT,
  nome_produto TEXT NOT NULL,
  descricao TEXT,
  tema TEXT,
  ocasiao TEXT,
  mensagem_topo TEXT,
  referencia_imagem TEXT,

  valor_total NUMERIC(12,2) NOT NULL DEFAULT 0,
  valor_custo NUMERIC(12,2) NOT NULL DEFAULT 0,
  valor_sinal NUMERIC(12,2) NOT NULL DEFAULT 0,
  valor_recebido NUMERIC(12,2) NOT NULL DEFAULT 0,

  forma_pagamento TEXT,
  status_pagamento TEXT NOT NULL DEFAULT 'pendente',
  status TEXT NOT NULL DEFAULT 'novo',

  tipo_entrega TEXT,
  endereco_entrega TEXT,
  taxa_entrega NUMERIC(12,2) NOT NULL DEFAULT 0,

  observacoes_internas TEXT,
  complexidade TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.pedidos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pedidos_select_own" ON public.pedidos
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "pedidos_insert_own" ON public.pedidos
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "pedidos_update_own" ON public.pedidos
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "pedidos_delete_own" ON public.pedidos
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_pedidos_user ON public.pedidos(user_id);
CREATE INDEX idx_pedidos_cliente ON public.pedidos(cliente_id);
CREATE INDEX idx_pedidos_data_entrega ON public.pedidos(data_entrega);
CREATE INDEX idx_pedidos_status ON public.pedidos(status);

CREATE TRIGGER trg_pedidos_updated_at
  BEFORE UPDATE ON public.pedidos
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Recalcular status_pagamento automaticamente
CREATE OR REPLACE FUNCTION public.recalc_status_pagamento()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.valor_recebido <= 0 THEN
    NEW.status_pagamento := 'pendente';
  ELSIF NEW.valor_recebido < NEW.valor_total THEN
    NEW.status_pagamento := 'parcial';
  ELSE
    NEW.status_pagamento := 'pago';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_pedidos_status_pagamento
  BEFORE INSERT OR UPDATE OF valor_total, valor_recebido ON public.pedidos
  FOR EACH ROW EXECUTE FUNCTION public.recalc_status_pagamento();

-- ===========================
-- TRANSACOES
-- ===========================
CREATE TABLE public.transacoes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  pedido_id UUID REFERENCES public.pedidos(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('entrada','saida')),
  valor NUMERIC(12,2) NOT NULL,
  descricao TEXT,
  categoria TEXT,
  data DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.transacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "transacoes_select_own" ON public.transacoes
  FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "transacoes_insert_own" ON public.transacoes
  FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "transacoes_update_own" ON public.transacoes
  FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "transacoes_delete_own" ON public.transacoes
  FOR DELETE USING (auth.uid() = user_id);

CREATE INDEX idx_transacoes_user ON public.transacoes(user_id);
CREATE INDEX idx_transacoes_data ON public.transacoes(data);
CREATE INDEX idx_transacoes_pedido ON public.transacoes(pedido_id);
