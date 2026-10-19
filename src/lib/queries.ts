import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./auth-context";
import { toISODate } from "./format";

export interface Cliente {
  id: string;
  nome: string;
  telefone: string | null;
  observacoes: string | null;
  created_at: string;
  updated_at: string;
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
      const { data, error } = await supabase
        .from("clientes")
        .select("*")
        .order("nome", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Cliente[];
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

// ============ PEDIDOS ============

export function usePedidos() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["pedidos", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Pedido[]> => {
      const { data, error } = await supabase
        .from("pedidos")
        .select("*")
        .order("data_entrega", { ascending: true })
        .order("hora_entrega", { ascending: true, nullsFirst: true });
      if (error) throw error;
      return (data ?? []) as Pedido[];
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
      return data as Pedido | null;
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
      return (data ?? []) as Pedido[];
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
      return data as Pedido;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pedidos"] });
      qc.invalidateQueries({ queryKey: ["pedido"] });
      qc.invalidateQueries({ queryKey: ["pedidos-cliente"] });
      qc.invalidateQueries({ queryKey: ["transacoes"] });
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

/**
 * Registra um pagamento (entrada de dinheiro) de um pedido com a data de hoje.
 * Usado sempre que o valor recebido de um pedido aumenta.
 */
export function useRegistrarPagamento() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ pedidoId, valor }: { pedidoId: string; valor: number }) => {
      if (!user) throw new Error("Não autenticado");
      if (valor <= 0) return;
      const { error } = await supabase.from("pagamentos").insert({
        user_id: user.id,
        pedido_id: pedidoId,
        valor,
        data: toISODate(new Date()),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["pagamentos"] });
    },
  });
}
