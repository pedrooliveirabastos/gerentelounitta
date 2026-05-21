ALTER TABLE public.pedidos
  ADD COLUMN IF NOT EXISTS tamanho text,
  ADD COLUMN IF NOT EXISTS quantidade integer,
  ADD COLUMN IF NOT EXISTS massa text,
  ADD COLUMN IF NOT EXISTS sabor_doces text,
  ADD COLUMN IF NOT EXISTS recheios text[];