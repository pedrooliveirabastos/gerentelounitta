import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth-context";
import { acharProduto } from "./produtos";
import { CATALOGO_PADRAO, type Catalogo, type RegrasPedido } from "./catalogo";
import { marcacoesRenomeadas } from "./todo";

export interface Cliente {
  id: string;
  nome: string;
  telefone: string | null;
  observacoes: string | null;
  created_at: string;
  updated_at: string;
}

/** Etapa de produção de um produto "Outro": aparece no To Do `dias` antes da entrega. */
export type PassoProducao = { nome: string; dias: number };

export interface Produto {
  id: string;
  nome: string;
  etapas: PassoProducao[];
}

export interface Pedido {
  id: string;
  user_id: string;
  cliente_id: string | null;
  nome_cliente: string;
  telefone_cliente: string | null;
  data_entrega: string;
  hora_entrega: string | null;
  tipo_produto: string | null;
  nome_produto: string;
  descricao: string | null;
  tema: string | null;
  ocasiao: string | null;
  mensagem_topo: string | null;
  referencia_imagem: string | null;
  valor_total: number;
  valor_custo: number;
  valor_sinal: number;
  valor_recebido: number;
  forma_pagamento: string | null;
  status_pagamento: string;
  status: string;
  tipo_entrega: string | null;
  endereco_entrega: string | null;
  taxa_entrega: number;
  observacoes_internas: string | null;
  complexidade: string | null;
  tamanho: string | null;
  quantidade: number | null;
  massa: string | null;
  sabor_doces: string | null;
  recheios: string[] | null;
  vela: boolean;
  vela_descricao: string | null;
  observacoes_adicionais: string | null;
  produto_outro: string | null;
  etapas: PassoProducao[] | null;
  regras: RegrasPedido | null;
  created_at: string;
  updated_at: string;

}

export interface Transacao {
  id: string;
  user_id: string;
  pedido_id: string | null;
  tipo: "entrada" | "saida";
  valor: number;
  descricao: string | null;
  categoria: string | null;
  data: string;
  created_at: string;
}

export interface Pagamento {
  id: string;
  user_id: string;
  pedido_id: string | null;
  valor: number;
  data: string;
  created_at: string;
}

// ============ CLIENTES ============

export function useClientes() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["clientes", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Cliente[]> => {
      // O backend limita cada resposta a 1000 linhas: buscamos em páginas.
      const pageSize = 1000;
      const todos: Cliente[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from("clientes")
          .select("*")
          .order("nome", { ascending: true })
          // Desempate estável entre homônimos, para nenhum pular ou repetir entre páginas.
          .order("id")
          .range(from, from + pageSize - 1);
        if (error) throw error;
        todos.push(...((data ?? []) as Cliente[]));
        if (!data || data.length < pageSize) break;
      }
      return todos;
    },
  });
}

export function useCliente(id: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["cliente", id, user?.id],
    enabled: !!user && !!id,
    queryFn: async (): Promise<Cliente | null> => {
      if (!id) return null;
      const { data, error } = await supabase
        .from("clientes")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as Cliente | null;
    },
  });
}

export function useUpsertCliente() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: Partial<Cliente> & { nome: string }) => {
      if (!user) throw new Error("Não autenticado");
      const payload = { ...input, user_id: user.id };
      const { data, error } = input.id
        ? await supabase.from("clientes").update(payload).eq("id", input.id).select().single()
        : await supabase.from("clientes").insert(payload).select().single();
      if (error) throw error;
      return data as Cliente;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clientes"] });
      qc.invalidateQueries({ queryKey: ["cliente"] });
    },
  });
}

export function useDeleteCliente() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("clientes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clientes"] });
    },
  });
}

// ============ PRODUTOS ("Outro") ============

export function useProdutos() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["produtos", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Produto[]> => {
      const { data, error } = await supabase.from("produtos").select("id, nome, etapas").order("nome");
      if (error) throw error;
      return (data ?? []) as unknown as Produto[];
    },
  });
}

export function useUpsertProduto() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: { id?: string; nome: string; etapas: PassoProducao[] }) => {
      if (!user) throw new Error("Não autenticado");
      const payload = { nome: input.nome, etapas: input.etapas, user_id: user.id };
      const { error } = input.id
        ? await supabase.from("produtos").update(payload).eq("id", input.id)
        : await supabase.from("produtos").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["produtos"] }),
  });
}

export function useExcluirProduto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("produtos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["produtos"] }),
  });
}

/** Salva o produto e, se o nome mudou, renomeia os pedidos ainda não entregues. */
export function useEditarProduto() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ anterior, nome, etapas }: { anterior: Produto; nome: string; etapas: PassoProducao[] }) => {
      if (!user) throw new Error("Não autenticado");

      if (nome !== anterior.nome) {
        const { data, error } = await supabase
          .from("pedidos")
          .select("*")
          .eq("tipo_produto", "Outro")
          .not("status", "in", "(entregue,cancelado)");
        if (error) throw error;
        const pedidos = ((data ?? []) as unknown as Pedido[]).filter((p) =>
          acharProduto([anterior], p.produto_outro ?? ""),
        );

        // As marcações vão primeiro: se algo falhar depois, salvar de novo completa o resto.
        for (let i = 0; i < pedidos.length; i += 50) {
          const lote = pedidos.slice(i, i + 50);
          const { data: status, error: erroStatus } = await supabase
            .from("pedido_tarefas_status")
            .select("tarefa_id, feito, feito_em")
            .in("pedido_id", lote.map((p) => p.id));
          if (erroStatus) throw erroStatus;
          const novas = marcacoesRenomeadas(lote, nome, status ?? []);
          if (novas.length === 0) continue;
          const { error: erroMarcas } = await supabase.from("pedido_tarefas_status").upsert(
            novas.map((m) => ({ ...m, user_id: user.id })),
            { onConflict: "user_id,tarefa_id" },
          );
          if (erroMarcas) throw erroMarcas;
        }

        for (const p of pedidos) {
          const { error: erroPedido } = await supabase
            .from("pedidos")
            .update({ produto_outro: nome, nome_produto: `${p.quantidade || 1}x ${nome}` })
            .eq("id", p.id);
          if (erroPedido) throw erroPedido;
        }
      }

      const { error } = await supabase.from("produtos").update({ nome, etapas }).eq("id", anterior.id);
      if (error) throw error;
    },
    onSettled: () => {
      for (const key of ["produtos", "pedidos", "pedido", "pedidos-cliente", "pedido_tarefas_status"]) {
        qc.invalidateQueries({ queryKey: [key] });
      }
    },
  });
}

// ============ CATÁLOGO (Bolo, Doce, Combo) ============

export function useCatalogo() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["catalogo", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Catalogo> => {
      const { data, error } = await supabase.from("catalogo").select("dados").maybeSingle();
      if (error) throw error;
      return { ...CATALOGO_PADRAO, ...((data?.dados ?? {}) as Partial<Catalogo>) };
    },
  });
}

export function useSalvarCatalogo() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (dados: Catalogo) => {
      if (!user) throw new Error("Não autenticado");
      const { error } = await supabase
        .from("catalogo")
        .upsert({ user_id: user.id, dados }, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["catalogo"] }),
  });
}

// ============ PEDIDOS ============

export function usePedidos() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["pedidos", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Pedido[]> => {
      // O backend limita cada resposta a 1000 linhas: buscamos em páginas.
      const pageSize = 1000;
      const todos: Pedido[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from("pedidos")
          .select("*")
          .order("data_entrega", { ascending: true })
          .order("hora_entrega", { ascending: true, nullsFirst: true })
          // Desempate estável, para nenhum pedido pular ou repetir entre páginas.
          .order("id")
          .range(from, from + pageSize - 1);
        if (error) throw error;
        todos.push(...((data ?? []) as unknown as Pedido[]));
        if (!data || data.length < pageSize) break;
      }
      return todos;
    },
  });
}

export function usePedido(id: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["pedido", id, user?.id],
    enabled: !!user && !!id,
    queryFn: async (): Promise<Pedido | null> => {
      if (!id) return null;
      const { data, error } = await supabase
        .from("pedidos")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as Pedido | null;
    },
  });
}

export function usePedidosPorCliente(clienteId: string | undefined) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["pedidos-cliente", clienteId, user?.id],
    enabled: !!user && !!clienteId,
    queryFn: async (): Promise<Pedido[]> => {
      if (!clienteId) return [];
      const { data, error } = await supabase
        .from("pedidos")
        .select("*")
        .eq("cliente_id", clienteId)
        .order("data_entrega", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as Pedido[];
    },
  });
}

export function useUpsertPedido() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: Partial<Pedido> & { nome_cliente: string; nome_produto: string; data_entrega: string }) => {
      if (!user) throw new Error("Não autenticado");
      const payload = { ...input, user_id: user.id };
      const { data, error } = input.id
        ? await supabase.from("pedidos").update(payload).eq("id", input.id).select().single()
        : await supabase.from("pedidos").insert(payload).select().single();
      if (error) throw error;
      return data as unknown as Pedido;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pedidos"] });
      qc.invalidateQueries({ queryKey: ["pedido"] });
      qc.invalidateQueries({ queryKey: ["pedidos-cliente"] });
      qc.invalidateQueries({ queryKey: ["transacoes"] });
      qc.invalidateQueries({ queryKey: ["pagamentos"] });
    },
  });
}

export function useDeletePedido() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("pedidos").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pedidos"] });
      qc.invalidateQueries({ queryKey: ["pedidos-cliente"] });
      qc.invalidateQueries({ queryKey: ["pagamentos"] });
    },
  });
}

export function useSetPedidoStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("pedidos").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pedidos"] });
      qc.invalidateQueries({ queryKey: ["pedido"] });
      qc.invalidateQueries({ queryKey: ["pedidos-cliente"] });
    },
  });
}

// ============ TRANSACOES ============

export function useTransacoes() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["transacoes", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Transacao[]> => {
      const { data, error } = await supabase
        .from("transacoes")
        .select("*")
        .order("data", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Transacao[];
    },
  });
}

export function useUpsertTransacao() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (input: Partial<Transacao> & { tipo: "entrada" | "saida"; valor: number }) => {
      if (!user) throw new Error("Não autenticado");
      const payload = { ...input, user_id: user.id };
      const { data, error } = input.id
        ? await supabase.from("transacoes").update(payload).eq("id", input.id).select().single()
        : await supabase.from("transacoes").insert(payload).select().single();
      if (error) throw error;
      return data as Transacao;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transacoes"] });
    },
  });
}

export function useDeleteTransacao() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("transacoes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["transacoes"] });
    },
  });
}

// ============ PAGAMENTOS ============

export function usePagamentos() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["pagamentos", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Pagamento[]> => {
      const pageSize = 1000;
      const all: Pagamento[] = [];
      for (let from = 0; ; from += pageSize) {
        const { data, error } = await supabase
          .from("pagamentos")
          .select("*")
          .order("created_at")
          .range(from, from + pageSize - 1);
        if (error) throw error;
        all.push(...((data ?? []) as Pagamento[]));
        if (!data || data.length < pageSize) break;
      }
      return all;
    },
  });
}

