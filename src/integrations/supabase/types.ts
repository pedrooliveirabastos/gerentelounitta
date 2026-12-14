export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      catalogo: {
        Row: {
          dados: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          dados: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          dados?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      clientes: {
        Row: {
          created_at: string
          id: string
          nome: string
          observacoes: string | null
          telefone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          nome: string
          observacoes?: string | null
          telefone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          observacoes?: string | null
          telefone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pagamentos: {
        Row: {
          created_at: string
          data: string
          id: string
          pedido_id: string | null
          user_id: string
          valor: number
        }
        Insert: {
          created_at?: string
          data?: string
          id?: string
          pedido_id?: string | null
          user_id: string
          valor: number
        }
        Update: {
          created_at?: string
          data?: string
          id?: string
          pedido_id?: string | null
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      pedido_tarefas_status: {
        Row: {
          created_at: string
          feito: boolean
          feito_em: string | null
          id: string
          ordem: number | null
          pedido_id: string | null
          tarefa_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          feito?: boolean
          feito_em?: string | null
          id?: string
          ordem?: number | null
          pedido_id?: string | null
          tarefa_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          feito?: boolean
          feito_em?: string | null
          id?: string
          ordem?: number | null
          pedido_id?: string | null
          tarefa_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pedido_tarefas_status_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
      pedidos: {
        Row: {
          regras: Json | null
          etapas: Json | null
          produto_outro: string | null
          cliente_id: string | null
          complexidade: string | null
          created_at: string
          data_entrega: string
          descricao: string | null
          endereco_entrega: string | null
          forma_pagamento: string | null
          hora_entrega: string | null
          id: string
          massa: string | null
          mensagem_topo: string | null
          nome_cliente: string
          nome_produto: string
          observacoes_adicionais: string | null
          observacoes_internas: string | null
          ocasiao: string | null
          quantidade: number | null
          recheios: string[] | null
          referencia_imagem: string | null
          sabor_doces: string | null
          status: string
          status_pagamento: string
          tamanho: string | null
          taxa_entrega: number
          telefone_cliente: string | null
          tema: string | null
          tipo_entrega: string | null
          tipo_produto: string | null
          updated_at: string
          user_id: string
          valor_custo: number
          valor_recebido: number
          valor_sinal: number
          valor_total: number
          vela: boolean
          vela_descricao: string | null
        }
        Insert: {
          regras?: Json | null
          etapas?: Json | null
          produto_outro?: string | null
          cliente_id?: string | null
          complexidade?: string | null
          created_at?: string
          data_entrega: string
          descricao?: string | null
          endereco_entrega?: string | null
          forma_pagamento?: string | null
          hora_entrega?: string | null
          id?: string
          massa?: string | null
          mensagem_topo?: string | null
          nome_cliente: string
          nome_produto: string
          observacoes_adicionais?: string | null
          observacoes_internas?: string | null
          ocasiao?: string | null
          quantidade?: number | null
          recheios?: string[] | null
          referencia_imagem?: string | null
          sabor_doces?: string | null
          status?: string
          status_pagamento?: string
          tamanho?: string | null
          taxa_entrega?: number
          telefone_cliente?: string | null
          tema?: string | null
          tipo_entrega?: string | null
          tipo_produto?: string | null
          updated_at?: string
          user_id: string
          valor_custo?: number
          valor_recebido?: number
          valor_sinal?: number
          valor_total?: number
          vela?: boolean
          vela_descricao?: string | null
        }
        Update: {
          regras?: Json | null
          etapas?: Json | null
          produto_outro?: string | null
          cliente_id?: string | null
          complexidade?: string | null
          created_at?: string
          data_entrega?: string
          descricao?: string | null
          endereco_entrega?: string | null
          forma_pagamento?: string | null
          hora_entrega?: string | null
          id?: string
          massa?: string | null
          mensagem_topo?: string | null
          nome_cliente?: string
          nome_produto?: string
          observacoes_adicionais?: string | null
          observacoes_internas?: string | null
          ocasiao?: string | null
          quantidade?: number | null
          recheios?: string[] | null
          referencia_imagem?: string | null
          sabor_doces?: string | null
          status?: string
          status_pagamento?: string
          tamanho?: string | null
          taxa_entrega?: number
          telefone_cliente?: string | null
          tema?: string | null
          tipo_entrega?: string | null
          tipo_produto?: string | null
          updated_at?: string
          user_id?: string
          valor_custo?: number
          valor_recebido?: number
          valor_sinal?: number
          valor_total?: number
          vela?: boolean
          vela_descricao?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pedidos_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      produtos: {
        Row: {
          created_at: string
          etapas: Json
          id: string
          nome: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          etapas?: Json
          id?: string
          nome: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          etapas?: Json
          id?: string
          nome?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tarefas_manuais: {
        Row: {
          created_at: string
          data: string
          etapa: string
          feito: boolean
          feito_em: string | null
          id: string
          ordem: number
          titulo: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data: string
          etapa?: string
          feito?: boolean
          feito_em?: string | null
          id?: string
          ordem?: number
          titulo: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: string
          etapa?: string
          feito?: boolean
          feito_em?: string | null
          id?: string
          ordem?: number
          titulo?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transacoes: {
        Row: {
          categoria: string | null
          created_at: string
          data: string
          descricao: string | null
          id: string
          pedido_id: string | null
          tipo: string
          user_id: string
          valor: number
        }
        Insert: {
          categoria?: string | null
          created_at?: string
          data?: string
          descricao?: string | null
          id?: string
          pedido_id?: string | null
          tipo: string
          user_id: string
          valor: number
        }
        Update: {
          categoria?: string | null
          created_at?: string
          data?: string
          descricao?: string | null
          id?: string
          pedido_id?: string | null
          tipo?: string
          user_id?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "transacoes_pedido_id_fkey"
            columns: ["pedido_id"]
            isOneToOne: false
            referencedRelation: "pedidos"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
