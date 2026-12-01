# Lounitta Sweet Manager

🚀 PROMPT COMPLETO — SISTEMA LOUNITTA

🧠 CONTEXTO

Crie um sistema web/mobile de gestão para uma confeitaria artesanal chamada Lounitta.

O sistema será utilizado por uma confeiteira solo e deve permitir:

 Controle de encomendas

 Organização por calendário

 Controle financeiro completo

 Visualização de lucro e desempenho

O sistema deve ser extremamente simples, rápido e elegante.

🎨 DESIGN SYSTEM (OBRIGATÓRIO)

Seguir rigorosamente o design system “Pâtisserie Silence”

Diretrizes:

 Estética minimalista, sofisticada e silenciosa

 Interface limpa, com muito espaço em branco

 Sensação de produto artesanal premium

Paleta:

 #F7F0E6 (background principal)

 #E6D8C8 (superfícies)

 #C8B89A (accent)

 #8F8A84 (texto secundário)

 #6E5B4B (texto principal)

Tipografia:

 Títulos: Playfair Display

 Texto: Cormorant Garamond

 Sistema: JetBrains Mono

UI:

 Bordas suaves (~0.5rem)

 Sombras leves

 Gradientes discretos

❗ REGRA CRÍTICA

 Não usar emojis em nenhuma parte do sistema

 Utilizar apenas ícones minimalistas

 Não usar cores vibrantes

 Não poluir visualmente

🔐 AUTENTICAÇÃO

Regras:

 Login com email e senha (Supabase Auth)

 Não deve existir cadastro público

 Usuários são criados manualmente no Supabase

 Apenas usuários autorizados podem acessar

Fluxo:

 Usuário não autenticado → tela de login

 Usuário autenticado → acesso ao sistema

🧱 BANCO DE DADOS (SUPABASE)

Tabela: clientes

 id

 nome

 telefone

 observacoes

 user_id

 created_at

Tabela: pedidos

 id

 cliente_id

 user_id

 nome_cliente

 telefone_cliente

 data_entrega

 hora_entrega

 tipo_produto

 nome_produto

 descricao

 tema

 ocasiao

 mensagem_topo

 referencia_imagem

 valor_total

 valor_custo

 valor_sinal

 valor_recebido

 forma_pagamento

 status_pagamento

 status

 tipo_entrega

 endereco_entrega

 taxa_entrega

 observacoes_internas

 complexidade

 created_at

 updated_at

Tabela: transacoes

 id

 user_id

 tipo (entrada / saida)

 valor

 descricao

 categoria

 pedido_id

 data

 created_at

🔗 RELACIONAMENTOS

 cliente → vários pedidos

 pedido → pertence a cliente

 pedido → pode gerar transação

📱 TELAS DO SISTEMA

🏠 DASHBOARD

Mostrar:

 Pedidos da semana

 Próximo pedido

 Total a receber

 Lucro do mês

📦 PEDIDOS

Lista com:

 Cliente

 Produto

 Data

 Status

Ações:

 Criar

 Editar

 Excluir

➕ CRIAR PEDIDO

UX inteligente:

 Campo de cliente com busca por nome ou telefone

 Se existir → selecionar

 Se não → criar cliente

Seções:

 Cliente

 Produto

 Data

 Financeiro

 Observações

📅 CALENDÁRIO SEMANAL

Visualização por semana:

Cada dia mostra:

 Lista de pedidos

 Cliente

 Produto

 Hora

Indicador de carga por dia:

 baixo

 médio

 alto

👤 CLIENTE

Mostrar:

 Nome

 Telefone

 Total gasto

 Quantidade de pedidos

Lista:

 Histórico completo de pedidos

💰 ABA: FINANÇAS

🎯 Objetivo

Permitir controle total do financeiro e visão clara de desempenho.

📊 RESUMO

Mostrar:

 Receita total

 Despesas

 Lucro líquido

 Valor a receber

Período:

 Semana

 Mês

 Personalizado

📈 GRÁFICOS

Receita vs Despesa

 Linha ou área

 Eixo temporal

Lucro por período

 Barras

Distribuição de gastos

 Donut ou barras

🎨 Regras visuais

 Usar cores do design system

 Visual limpo

 Sem efeitos exagerados

📋 TRANSAÇÕES

Lista com:

 Data

 Tipo

 Descrição

 Categoria

 Valor

Ações:

 Criar

 Editar

 Excluir

🔗 Integração com pedidos

 Pedido gera entrada automática

 Custos podem gerar saída

🧠 CÁLCULOS

 Receita = soma valor_recebido

 Despesa = soma saídas

 Lucro = receita - despesa

 A receber = valor_total - valor_recebido

📊 INDICADORES

 Ticket médio

 Total de pedidos

 Percentual de pedidos pagos

🧠 REGRAS DE NEGÓCIO

 Pedido cancelado não entra no lucro

 status_pagamento automático baseado nos valores

 valor_restante = valor_total - valor_recebido

 lucro = valor_total - valor_custo

⚙️ FUNCIONALIDADES IMPORTANTES

Cliente recorrente

 Buscar automaticamente por telefone

 Reutilizar cliente

WhatsApp (estrutura)

Gerar texto de pedido automaticamente com:

 data

 produto

 valor

 pagamento

Filtros

 por data

 por status

 por cliente

🚀 PRIORIDADE V1

 Pedidos

 Clientes

 Calendário

 Financeiro

 Dashboard

❌ NÃO FAZER

 Não usar emojis

 Não criar cadastro público

 Não complicar UX

 Não usar design genérico

 Não adicionar features desnecessárias

🎯 RESULTADO FINAL

O sistema deve permitir que a usuária:

 Organize todas as encomendas

 Visualize sua agenda semanal

 Controle pagamentos e sinal

 Entenda claramente seu lucro

 Tome decisões rápidas com base nos dados


siga rigorosamente  o design system no pdf em anexo

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://gerentelounitta.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/39cbd5f8-69f0-46b6-9127-ccf73c6e07a5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
