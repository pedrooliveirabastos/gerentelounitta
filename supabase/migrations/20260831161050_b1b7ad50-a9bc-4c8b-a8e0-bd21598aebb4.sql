ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS vela boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS vela_descricao text;