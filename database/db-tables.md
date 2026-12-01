# Modelagem do Banco de Dados — MediPro v1.0 (PostgreSQL)

Este documento define a modelagem relacional completa do **MediPro v1.0** para suporte à API **.NET** e banco **PostgreSQL**, cobrindo todas as funcionalidades presentes no protótipo web: multi-tenancy (Empresa e Autônomo/SOLO), RBAC contextual, identidade visual / papel timbrado, assinatura digital obrigatória com nome do signatário, catálogo unificado (`labor`, `material`, `subcontract`), orçamentos comerciais (base + aditivos + link público), pastas de projetos com rota GUID, obras com equipe e escopo, medições com trava elástica e auditoria de excedentes/extras, acessos recentes, timeline 24h, agrupamento temporal estilo Outlook, consolidação financeira e outbox de integração.

---

## 1. Arquitetura de Banco, Autenticação & Multi-Tenancy

### 1.1. Fronteira com a Identity API (Autenticação Externa)
- **Zero tabelas de autenticação**: senhas, credenciais, refresh tokens e fluxo de login residem exclusivamente na **Identity API** apartada.
- A API .NET do MediPro valida o JWT localmente via `JwtBearer` (assinatura, `iss`, `aud` e `exp`) e extrai a claim imutável `sub` (`identity_user_id` do tipo `UUID`).
- **Papel Global vs. Papel de Tenant**:
  - `MASTER` é uma role administrativa global da plataforma identificada diretamente pela claim do JWT — não exige vínculo em `tenancy.tenant_memberships`.
  - `MANAGER`, `PROJECT_SUPERVISOR`, `MEMBER` e `SOLO` pertencem ao contexto de autorização dentro de um `tenant_id`, resolvidas localmente na tabela `tenancy.tenant_memberships`.
- O campo `identity_user_id` **não possui FK física** com outro banco, apenas índice e unicidade composta por tenant (`(tenant_id, identity_user_id)`).

### 1.2. Organização em 8 Schemas Lógicos (PostgreSQL)

Todas as tabelas residem em **um único banco PostgreSQL**, organizadas em 8 schemas lógicos (`30 tabelas` no total):

| Schema Lógico | Responsabilidade | Tabelas |
| :--- | :--- | :--- |
| **`tenancy`** | Empresas/contas SOLO, papel timbrado, membros/assinaturas, convites MFA, plano, acessos recentes e timeline 24h | `tenants`, `tenant_settings`, `tenant_memberships`, `team_invitations`, `tenant_entitlements`, `member_recent_accesses`, `activity_events` |
| **`customers`** | Carteira de clientes e múltiplos endereços | `clients`, `client_addresses` |
| **`catalog`** | Unidades de medida e catálogo unificado de composições (`labor`, `material`, `subcontract`) | `measurement_units`, `catalog_items`, `member_catalog_items` |
| **`commercial`** | Orçamentos base e aditivos, snapshots de itens, histórico comercial e links públicos | `budgets`, `budget_items`, `budget_status_history`, `budget_public_links` |
| **`projects`** | Pastas (GUID), obras, equipe alocada e escopo contratado | `project_folders`, `projects`, `project_members`, `project_scope_items` |
| **`measurements`** | Medições, apontamentos, trava elástica, múltiplas fotos de evidência, auditoria e custos | `measurements`, `measurement_items`, `measurement_item_evidences`, `measurement_item_reviews`, `measurement_costs`, `measurement_status_history` |
| **`finance`** | Fechamento financeiro e repasse aos profissionais | `payout_statements`, `payout_statement_items` |
| **`integration`** | Publicação confiável de eventos (Outbox) e vínculo com CRM/IA externos | `integration_outbox`, `external_references` |

> **Convenções adotadas:**
> - Todas as tabelas de negócio carregam `tenant_id` (UUID) para isolamento multi-tenant (compatível com Row-Level Security / filtros globais no EF Core).
> - Todas as chaves primárias são `UUID` (`gen_random_uuid()`), incluindo `project_folders.id`, utilizado diretamente nas rotas do frontend (`/projetos/pasta/:folderId`).
> - Valores monetários utilizam `NUMERIC(14,2)` e quantidades utilizam `NUMERIC(12,3)`.
> - Timestamps utilizam `TIMESTAMPTZ` em UTC.

---

## 2. Diagrama Entidade-Relacionamento (Visão Geral)

```mermaid
erDiagram
    tenants ||--|| tenant_settings : "possui identidade visual"
    tenants ||--|| tenant_entitlements : "possui limites do plano"
    tenants ||--o{ tenant_memberships : "possui membros"
    tenant_memberships ||--o{ team_invitations : "rastreia convites MFA"
    tenant_memberships ||--o{ member_recent_accesses : "registra acessos"
    tenants ||--o{ activity_events : "registra pulso 24h"

    tenants ||--o{ clients : "cadastra"
    clients ||--o{ client_addresses : "possui enderecos"

    measurement_units ||--o{ catalog_items : "padroniza unidade"
    tenants ||--o{ catalog_items : "mantem catalogo"
    catalog_items ||--o{ member_catalog_items : "define preco/execucao"
    tenant_memberships ||--o{ member_catalog_items : "executa"

    clients ||--o{ budgets : "recebe propostas"
    tenants ||--o{ budgets : "emite"
    budgets ||--o{ budgets : "origina aditivos"
    budgets ||--o{ budget_items : "compoe"
    budgets ||--o{ budget_status_history : "audita status"
    budgets ||--o{ budget_public_links : "compartilha via link"

    tenants ||--o{ project_folders : "organiza"
    project_folders ||--o{ projects : "agrupa"
    clients ||--o{ projects : "contrata"
    budgets ||--o{ projects : "converte em obra base"
    projects ||--o{ project_members : "aloca equipe"
    tenant_memberships ||--o{ project_members : "participa"
    projects ||--o{ project_scope_items : "define escopo"
    budget_items ||--o{ project_scope_items : "origina saldo previsto"

    projects ||--o{ measurements : "recebe medicoes"
    clients ||--o{ measurements : "vincula medicao"
    tenant_memberships ||--o{ measurements : "aponta"
    measurements ||--o{ measurement_items : "detalha itens"
    project_scope_items ||--o{ measurement_items : "consome saldo"
    measurement_items ||--o{ measurement_item_evidences : "anexa fotos"
    measurement_items ||--o{ measurement_item_reviews : "audita excedentes"
    measurements ||--o{ measurement_costs : "incorpora despesas"
    measurements ||--o{ measurement_status_history : "registra transicoes"

    tenant_memberships ||--o{ payout_statements : "recebe fechamentos"
    payout_statements ||--o{ payout_statement_items : "consolida"
    measurements ||--o{ payout_statement_items : "fatura"
```

---

## 3. Domínio 1 — `tenancy` (Empresas, Perfis, Assinatura Digital e Workspace)

### 3.1. `tenancy.tenants`
Representa a organização contratante (empresa com equipe ou conta individual autônoma).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. Identificador único do tenant. |
| `name` | `VARCHAR(160)` | Não | — | Nome principal do ambiente / conta. |
| `slug` | `VARCHAR(120)` | Não | — | Identificador amigável único (`UNIQUE`). |
| `tenant_type` | `VARCHAR(20)` | Não | `'company'` | `CHECK (tenant_type IN ('company', 'solo'))`. |
| `status` | `VARCHAR(20)` | Não | `'active'` | `CHECK (status IN ('active', 'suspended', 'cancelled'))`. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Data de criação da conta. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Última atualização. |

- **Relacionamentos**: Pai (`1:1`) de `tenant_settings` e `tenant_entitlements`; pai (`1:N`) de praticamente todas as entidades operacionais via `tenant_id`.

---

### 3.2. `tenancy.tenant_settings`
Armazena a **Identidade Visual / Papel Timbrado** configurada por `MANAGER` ou `SOLO` (`/configuracoes` ou `/perfil?tab=branding`) e aplicada em propostas comerciais e impressão A4.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `tenant_id` | `UUID` | Não | — | **PK / FK** (`1:1`) -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `company_name` | `VARCHAR(180)` | Não | — | Nome Fantasia / Nome Comercial exibido no timbrado. |
| `legal_name` | `VARCHAR(200)` | Sim | `NULL` | Razão Social (quando pessoa jurídica). |
| `document_number` | `VARCHAR(30)` | Sim | `NULL` | CPF ou CNPJ comercial formatado. |
| `phone` | `VARCHAR(40)` | Sim | `NULL` | Telefone / WhatsApp comercial. |
| `whatsapp` | `VARCHAR(40)` | Sim | `NULL` | WhatsApp direto para contato no timbrado. |
| `email` | `VARCHAR(180)` | Sim | `NULL` | E-mail comercial exibido no rodapé/cabeçalho da proposta. |
| `address` | `VARCHAR(300)` | Sim | `NULL` | Endereço comercial completo. |
| `logo_url` | `TEXT` | Sim | `NULL` | URL pública/assinada da logomarca no object storage. |
| `logo_storage_key` | `VARCHAR(255)` | Sim | `NULL` | Chave do objeto no Storage (S3/Blob) para remoção/substituição. |
| `primary_color` | `VARCHAR(20)` | Não | `'#0f172a'` | Código hexadecimal da cor destaque do papel timbrado. |
| `default_terms` | `TEXT` | Sim | `NULL` | Termos e condições padrão pré-preenchidos em novos orçamentos. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Última atualização da identidade visual. |

---

### 3.3. `tenancy.tenant_memberships`
Vínculo contextual entre o usuário autenticado pela Identity API (`identity_user_id`), a empresa (`tenant_id`), seu papel RBAC, dados do perfil, gestão de equipe e **Assinatura Digital (PNG/SVG)**.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. Identificador do vínculo do membro no tenant. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `identity_user_id` | `UUID` | Sim | `NULL` | Claim `sub` imutável da Identity API. Permanece `NULL` enquanto `status = 'invite_sent'` (até a confirmação da senha temporária + MFA). |
| `role` | `VARCHAR(30)` | Não | `'MEMBER'` | `CHECK (role IN ('MANAGER', 'PROJECT_SUPERVISOR', 'MEMBER', 'SOLO'))`. |
| `status` | `VARCHAR(30)` | Não | `'invite_sent'` | `CHECK (status IN ('invite_sent', 'active', 'inactive', 'revoked'))`. |
| `display_name` | `VARCHAR(160)` | Não | — | Nome de exibição do profissional/usuário na conta. |
| `email` | `VARCHAR(180)` | Não | — | E-mail corporativo ou de convite. |
| `phone` | `VARCHAR(40)` | Sim | `NULL` | Telefone / WhatsApp do usuário (`ProfilePage`). |
| `avatar_url` | `TEXT` | Sim | `NULL` | URL da foto de perfil. |
| `specialty` | `VARCHAR(120)` | Sim | `NULL` | Cargo / especialidade preenchido no perfil do usuário. |
| `base_rate` | `NUMERIC(14,2)` | Sim | `NULL` | Diária/valor base de referência opcional para fechamento financeiro. |
| `signature_url` | `TEXT` | Sim | `NULL` | URL/Data do arquivo **PNG ou SVG** da assinatura digital do usuário. |
| `signature_storage_key` | `VARCHAR(255)` | Sim | `NULL` | Chave do arquivo de assinatura no Storage. |
| `signature_name` | `VARCHAR(180)` | Sim | `NULL` | Nome obrigatório exibido abaixo da assinatura em orçamentos, medições e PDFs. |
| `invited_at` | `TIMESTAMPTZ` | Sim | `NULL` | Data do envio do convite na tela de **Minha Equipe** (`/equipe`). |
| `joined_at` | `TIMESTAMPTZ` | Sim | `NULL` | Data de conclusão do primeiro login + validação MFA e ativação efetiva do acesso. |
| `last_active_at` | `TIMESTAMPTZ` | Sim | `NULL` | Última atividade registrada. |
| `deleted_at` | `TIMESTAMPTZ` | Sim | `NULL` | Data de exclusão lógica quando o Manager remove o usuário em **Minha Equipe** (preserva histórico operacional e libera vaga no plano). |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação do registro. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Última atualização. |

- **Constraints & Regras**:
  - `UNIQUE (tenant_id, identity_user_id) WHERE identity_user_id IS NOT NULL AND deleted_at IS NULL` — um usuário da Identity API pode pertencer a múltiplos tenants com papéis diferentes, mantendo unicidade por vínculo ativo no tenant.
  - `UNIQUE (tenant_id, email) WHERE deleted_at IS NULL AND status <> 'revoked'` — impede convites duplicados para o mesmo e-mail ativo/pendente, mas permite recadastrar futuramente caso tenha sido excluído.
  - `CHECK (signature_url IS NULL OR (signature_name IS NOT NULL AND length(btrim(signature_name)) > 0))` — garante no nível do banco a regra de que **toda assinatura digital configurada possui um nome definido obrigatoriamente pelo usuário**.
- **Nota de Contadores**: Métricas de uso da equipe (`usedLicenses`) consideram apenas registros com `deleted_at IS NULL AND status IN ('invite_sent', 'active')` dentro do `tenant_id`.

---

### 3.4. `tenancy.team_invitations`
Gerencia o ciclo de vida dos convites gerados pelo `MANAGER` na página **Minha Equipe** (`/equipe`), rastreando o status do onboarding até a confirmação de login com senha temporária e desafio MFA por e-mail na **Identity API**.

> **Fronteira de Segurança:** Nenhuma senha temporária ou código MFA é armazenado no PostgreSQL do MediPro. A Identity API gera, envia o e-mail (link da plataforma + senha temporária + código MFA), valida a troca de senha/MFA e notifica o MediPro.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. Identificador do convite de acesso. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `membership_id` | `UUID` | Não | — | **FK** -> `tenancy.tenant_memberships(id)` `ON DELETE CASCADE`. Vínculo criado no estado `invite_sent`. |
| `invited_by_membership_id` | `UUID` | Não | — | **FK** -> `tenancy.tenant_memberships(id)`. Manager/Master que cadastrou o novo membro. |
| `invited_name` | `VARCHAR(160)` | Não | — | Nome informado no modal de cadastro. |
| `invited_email` | `VARCHAR(180)` | Não | — | E-mail destino do link de acesso, senha temporária e código MFA. |
| `account_role` | `VARCHAR(30)` | Não | — | `CHECK (account_role IN ('PROJECT_SUPERVISOR', 'MEMBER'))`. Tipo de conta definido no cadastro. |
| `status` | `VARCHAR(30)` | Não | `'sent'` | `CHECK (status IN ('sent', 'mfa_pending', 'accepted', 'expired', 'revoked'))`. |
| `identity_invitation_id` | `VARCHAR(160)` | Sim | `NULL` | ID de correlação do provisionamento criado na Identity API. |
| `requires_mfa_verification` | `BOOLEAN` | Não | `true` | Exige confirmação do código MFA por e-mail no primeiro acesso para liberar a plataforma. |
| `mfa_channel` | `VARCHAR(20)` | Não | `'email'` | `CHECK (mfa_channel IN ('email'))`. Canal da verificação multifatorial de ativação. |
| `sent_at` | `TIMESTAMPTZ` | Não | `now()` | Timestamp do disparo inicial do convite. |
| `last_resent_at` | `TIMESTAMPTZ` | Sim | `NULL` | Timestamp do último reenvio acionado pelo Manager na tabela. |
| `resend_count` | `INTEGER` | Não | `0` | Quantidade de reenvios realizados. |
| `expires_at` | `TIMESTAMPTZ` | Não | `now() + interval '7 days'` | Validade da credencial temporária / convite. |
| `accepted_at` | `TIMESTAMPTZ` | Sim | `NULL` | Timestamp em que o usuário confirmou o código MFA por e-mail e concluiu a ativação. |
| `revoked_at` | `TIMESTAMPTZ` | Sim | `NULL` | Data de cancelamento/exclusão pelo Manager antes da aceitação. |
| `revoked_by_membership_id` | `UUID` | Sim | `NULL` | **FK** -> `tenancy.tenant_memberships(id)`. Manager que revogou/excluiu o convite. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação do registro. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Última atualização. |

- **Índices**:
  - `INDEX (tenant_id, status, invited_email)` para consulta rápida de convites abertos e reenvio.
  - `UNIQUE (membership_id) WHERE status IN ('sent', 'mfa_pending')` — garante no máximo um convite ativo em aberto por membro.

---

### 3.5. `tenancy.tenant_entitlements`
Projeção local dos limites comerciais contratados no serviço central de licenciamento (Plano Básico / Plano Pro / Enterprise).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `tenant_id` | `UUID` | Não | — | **PK / FK** (`1:1`) -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `external_license_id` | `VARCHAR(120)` | Sim | `NULL` | Identificador da assinatura no serviço de licenciamento. |
| `plan_code` | `VARCHAR(50)` | Não | `'basic'` | Código do plano (`basic`, `pro`, `enterprise`). |
| `plan_name` | `VARCHAR(100)` | Não | `'Plano Pro'` | Nome amigável exibido em Minha Conta / Equipe (`TeamUsageBanner`). |
| `max_team_licenses` | `INTEGER` | Não | `5` | Limite total de colaboradores ativos/convidados do tenant (`LimitReachedDialog`). |
| `max_active_projects` | `INTEGER` | Não | `20` | Limite de projetos ativos simultâneos. |
| `max_members_per_project` | `INTEGER` | Não | `5` | Limite padrão herdado ao criar um novo projeto (`Project.maxMembers`). |
| `status` | `VARCHAR(30)` | Não | `'active'` | `CHECK (status IN ('active', 'trial', 'past_due', 'expired', 'cancelled'))`. |
| `valid_until` | `TIMESTAMPTZ` | Sim | `NULL` | Data de expiração / próxima renovação da licença. |
| `synced_at` | `TIMESTAMPTZ` | Não | `now()` | Timestamp da última sincronização com o serviço de licenciamento. |

---

### 3.6. `tenancy.member_recent_accesses`
Sustenta o histórico **Últimos Projetos Acessados** e **Últimas Medições Acessadas** exibido em `HomePage` e na faixa de atalhos de `ProjectsPage` (isolado por usuário/membro).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `membership_id` | `UUID` | Não | — | **FK** -> `tenancy.tenant_memberships(id)` `ON DELETE CASCADE`. |
| `entity_type` | `VARCHAR(20)` | Não | — | `CHECK (entity_type IN ('project', 'measurement'))`. |
| `entity_id` | `UUID` | Não | — | ID do projeto ou da medição acessada. |
| `accessed_at` | `TIMESTAMPTZ` | Não | `now()` | Atualizado via `UPSERT` a cada abertura da página de detalhe. |

- **Índices**:
  - `UNIQUE (membership_id, entity_type, entity_id)` para `UPSERT` idempotente.
  - `INDEX (membership_id, entity_type, accessed_at DESC)` para retornar rapidamente os últimos 4–5 itens.

---

### 3.7. `tenancy.activity_events`
Sustenta o componente **Timeline 24h / Pulso Diário** (`ActivityTimeline24h` na `HomePage`) com notificações operacionais e controle de leitura.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `actor_membership_id` | `UUID` | Sim | `NULL` | **FK** -> `tenancy.tenant_memberships(id)` `ON DELETE SET NULL`. Quem executou a ação. |
| `actor_name` | `VARCHAR(160)` | Não | — | Snapshot do nome do ator para exibição direta na timeline. |
| `event_type` | `VARCHAR(40)` | Não | — | `CHECK (event_type IN ('measurement_created', 'measurement_approved', 'measurement_rejected', 'team_member_joined', 'team_member_left'))`. |
| `target_entity_type` | `VARCHAR(30)` | Sim | `NULL` | Ex: `'measurement'`, `'project'`, `'membership'`. |
| `target_entity_id` | `UUID` | Sim | `NULL` | ID da entidade associada para navegação. |
| `target_title` | `VARCHAR(220)` | Não | — | Título do evento exibido no feed. |
| `amount` | `NUMERIC(14,2)` | Sim | `NULL` | Valor monetário associado (quando evento de medição). |
| `reason` | `TEXT` | Sim | `NULL` | Motivo/nota (ex.: justificativa de rejeição/ajuste). |
| `target_route` | `VARCHAR(255)` | Não | — | Rota sugerida no front (`/dashboard`, `/medicoes/:id`, `/projetos/:id`). |
| `is_read` | `BOOLEAN` | Não | `false` | Indica se o evento foi lido pelo gestor (`markAsRead` / `markAllAsRead`). |
| `occurred_at` | `TIMESTAMPTZ` | Não | `now()` | Timestamp do ocorrido (filtrado em janelas de 24h). |

---

## 4. Domínio 2 — `customers` (Clientes e Endereços)

### 4.1. `customers.clients`
Cadastro central de clientes do tenant (residenciais, construtoras/obras e arquitetos parceiros).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `name` | `VARCHAR(180)` | Não | — | Nome completo do contato/cliente. |
| `company_name` | `VARCHAR(180)` | Sim | `NULL` | Razão social, escritório ou nome da residência/condomínio. |
| `client_type` | `VARCHAR(30)` | Não | `'residential'` | `CHECK (client_type IN ('residential', 'commercial', 'architect_partner'))`. |
| `document_number` | `VARCHAR(30)` | Sim | `NULL` | CPF ou CNPJ. |
| `email` | `VARCHAR(180)` | Sim | `NULL` | E-mail do cliente. |
| `phone` | `VARCHAR(40)` | Não | — | Telefone principal. |
| `whatsapp` | `VARCHAR(40)` | Sim | `NULL` | WhatsApp para disparo rápido de propostas/medições. |
| `notes` | `TEXT` | Sim | `NULL` | Observações operacionais (ex.: horários de portaria, exigência de EPI). |
| `status` | `VARCHAR(20)` | Não | `'active'` | `CHECK (status IN ('active', 'inactive'))`. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Última atualização. |

- **Observação**: Os campos `totalMeasurementsCount` e `totalBilledAmount` apresentados nos cards/tabela de clientes são computados dinamicamente na API via agregação em `measurements.measurements`.

---

### 4.2. `customers.client_addresses`
Endereços vinculados ao cliente (`ClientAddress` no protótipo), permitindo suporte a múltiplos locais de obra por cliente ou construtora.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `client_id` | `UUID` | Não | — | **FK** -> `customers.clients(id)` `ON DELETE CASCADE`. |
| `label` | `VARCHAR(80)` | Sim | `'Principal'` | Identificação do endereço (Matriz, Obra Jardins, Residência). |
| `street` | `VARCHAR(180)` | Sim | `NULL` | Logradouro. |
| `number` | `VARCHAR(30)` | Sim | `NULL` | Número. |
| `complement` | `VARCHAR(100)` | Sim | `NULL` | Complemento (bloco, apto, casa). |
| `neighborhood` | `VARCHAR(120)` | Sim | `NULL` | Bairro. |
| `city` | `VARCHAR(120)` | Não | — | Cidade (obrigatório conforme interface `ClientAddress`). |
| `state` | `VARCHAR(10)` | Sim | `NULL` | UF (ex: `SP`). |
| `zip_code` | `VARCHAR(20)` | Sim | `NULL` | CEP. |
| `is_primary` | `BOOLEAN` | Não | `true` | Define o endereço principal pré-selecionado em novos orçamentos/medições. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Atualização. |

---

## 5. Domínio 3 — `catalog` (Catálogo Unificado de Composições)

### 5.1. `catalog.measurement_units`
Tabela de domínio que padroniza todas as unidades de medida utilizadas no cadastro de serviços, orçamentos (itens manuais/catálogo) e medições, correspondendo a `MEASUREMENT_UNIT_OPTIONS`.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `code` | `VARCHAR(30)` | Não | — | Código único (`UNIQUE`): `m2`, `m_linear`, `cm`, `un`, `diaria`, `kg`, `saco`. |
| `symbol` | `VARCHAR(30)` | Não | — | Rótulo curto de exibição: `m²`, `m linear`, `cm`, `unidade`, `diária`, `kg`, `saco`. |
| `name` | `VARCHAR(80)` | Não | — | Nome descritivo: `Metro Quadrado`, `Metro Linear`, `Centímetro`, etc. |
| `sort_order` | `INTEGER` | Não | `0` | Ordem de exibição nos selects. |
| `is_active` | `BOOLEAN` | Não | `true` | Permite desativar unidades obsoletas sem quebrar registros antigos. |

---

### 5.2. `catalog.catalog_items`
Catálogo unificado do tenant (unifica os tipos conceituais de `MasterServiceType` e `ServiceItem` para composições de **Mão de Obra**, **Materiais** e **Ajudantes / Terceiros**).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `item_type` | `VARCHAR(20)` | Não | — | `CHECK (item_type IN ('labor', 'material', 'subcontract'))`. |
| `name` | `VARCHAR(180)` | Não | — | Nome do serviço, insumo ou diária/terceiro. |
| `description` | `TEXT` | Sim | `NULL` | Detalhamento técnico do item. |
| `category` | `VARCHAR(80)` | Não | — | Categoria (`Corte`, `Assentamento`, `Acabamento`, `Furação`, `Instalação`, `Materiais`, `Equipe Auxiliar`, `Outros`). |
| `unit_id` | `UUID` | Não | — | **FK** -> `catalog.measurement_units(id)`. Unidade padrão. |
| `default_unit_price` | `NUMERIC(14,2)` | Não | `0` | Preço comercial sugerido pela empresa na elaboração de orçamentos e serviços avulsos. |
| `complexity_tags` | `TEXT[]` | Não | `'{}'` | Etiquetas de complexidade / aplicação (`complexityTags`). |
| `is_active` | `BOOLEAN` | Não | `true` | Soft-disable para preservar histórico de orçamentos/medições antigas. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Última atualização. |

---

### 5.3. `catalog.member_catalog_items`
Tabela de preços e serviços habilitados por profissional/colaborador (no modo empresa, representa o **valor de repasse negociado com o colaborador** na execução de medição; no modo `SOLO`, permite ajustar ou criar serviços próprios no catálogo pessoal).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `membership_id` | `UUID` | Não | — | **FK** -> `tenancy.tenant_memberships(id)` `ON DELETE CASCADE`. |
| `catalog_item_id` | `UUID` | Sim | `NULL` | **FK** -> `catalog.catalog_items(id)` `ON DELETE SET NULL`. Item mestre vinculado (opcional se serviço avulso `SOLO`). |
| `custom_name` | `VARCHAR(180)` | Sim | `NULL` | Nome customizado (para serviços avulsos pessoais quando `catalog_item_id` é `NULL`). |
| `item_type` | `VARCHAR(20)` | Não | `'labor'` | `CHECK (item_type IN ('labor', 'material', 'subcontract'))`. |
| `unit_id` | `UUID` | Sim | `NULL` | **FK** -> `catalog.measurement_units(id)`. Override de unidade se necessário. |
| `unit_price` | `NUMERIC(14,2)` | Não | `0` | Preço negociado por unidade para este membro (remuneração do instalador ou preço base do `SOLO`). |
| `complexity_tags` | `TEXT[]` | Não | `'{}'` | Tags específicas de complexidade. |
| `description` | `TEXT` | Sim | `NULL` | Observações técnicas específicas. |
| `is_active` | `BOOLEAN` | Não | `true` | Disponibilidade no catálogo do membro. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Atualização. |

- **Índice**: `UNIQUE (membership_id, catalog_item_id) WHERE catalog_item_id IS NOT NULL`.

---

## 6. Domínio 4 — `commercial` (Orçamentos Comerciais & Propostas)

### 6.1. `commercial.budgets`
Cabeçalho unificado para **Orçamento Base** (`budget_type = 'base'`) e **Orçamento Aditivo** (`budget_type = 'additive'`), incluindo suporte a relação **1 Projeto : N Orçamentos**, assinatura digital automática do proponente e ordenação temporal (agrupamento estilo Outlook por `COALESCE(updated_at, created_at)`).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `code` | `VARCHAR(30)` | Não | — | Código sequencial por tenant/ano (ex: `ORC-2026-001`), `UNIQUE (tenant_id, code)`. |
| `client_id` | `UUID` | Não | — | **FK** -> `customers.clients(id)`. Cliente destinatário. |
| `project_id` | `UUID` | Sim | `NULL` | **FK** -> `projects.projects(id)` `ON DELETE SET NULL`. Preenchido após conversão em obra ou quando `budget_type = 'additive'`. |
| `parent_budget_id` | `UUID` | Sim | `NULL` | **FK** -> `commercial.budgets(id)`. Referência ao orçamento base quando aplicável. |
| `created_by_membership_id` | `UUID` | Não | — | **FK** -> `tenancy.tenant_memberships(id)`. Autor da proposta. |
| `budget_type` | `VARCHAR(20)` | Não | `'base'` | `CHECK (budget_type IN ('base', 'additive'))`. |
| `status` | `VARCHAR(20)` | Não | `'draft'` | `CHECK (status IN ('draft', 'sent', 'approved', 'rejected', 'expired', 'cancelled'))`. |
| `title` | `VARCHAR(220)` | Não | — | Título da proposta comercial. |
| `description` | `TEXT` | Sim | `NULL` | Descrição geral / escopo resumido. |
| `valid_until` | `DATE` | Não | — | Data de validade da proposta. |
| `payment_terms` | `VARCHAR(240)` | Não | `''` | Condições de pagamento (ex: `50% entrada + 50% entrega`). |
| `execution_deadline` | `VARCHAR(120)` | Não | `''` | Prazo estimado (ex: `12 dias úteis`). |
| `terms_and_conditions` | `TEXT` | Não | `''` | Cláusulas e garantias da proposta. |
| `labor_total` | `NUMERIC(14,2)` | Não | `0` | Consolidado de Mão de Obra (`item_type = 'labor'`). |
| `material_total` | `NUMERIC(14,2)` | Não | `0` | Consolidado de Materiais (`item_type = 'material'`). |
| `subcontract_total` | `NUMERIC(14,2)` | Não | `0` | Consolidado de Ajudantes / Terceiros (`item_type = 'subcontract'`). |
| `subtotal` | `NUMERIC(14,2)` | Não | `0` | Soma bruta dos itens (`labor + material + subcontract`). |
| `discount_amount` | `NUMERIC(14,2)` | Não | `0` | Eventual desconto comercial concedido. |
| `total_amount` | `NUMERIC(14,2)` | Não | `0` | Valor final da proposta (`subtotal - discount_amount`). |
| `signature_url` | `TEXT` | Sim | `NULL` | Snapshot da assinatura digital (PNG/SVG) capturado no momento da emissão/edição. |
| `signature_name` | `VARCHAR(180)` | Sim | `NULL` | Snapshot do nome obrigatório do signatário exibido no documento/PDF. |
| `sent_at` | `TIMESTAMPTZ` | Sim | `NULL` | Data/hora em que foi enviado ao cliente. |
| `approved_at` | `TIMESTAMPTZ` | Sim | `NULL` | Data/hora de aprovação. |
| `rejected_at` | `TIMESTAMPTZ` | Sim | `NULL` | Data/hora de recusa. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Última atualização (usada na ordenação/agrupamento estilo Outlook). |

- **Constraints & Índices**:
  - `CHECK (budget_type <> 'additive' OR project_id IS NOT NULL)` — todo aditivo deve estar vinculado a um projeto existente.
  - `INDEX (tenant_id, COALESCE(updated_at, created_at) DESC)` — otimiza o agrupamento temporal (`Hoje`, `Ontem`, `Últimos 7 dias`, `Por Mês`).

---

### 6.2. `commercial.budget_items`
Itens comerciais do orçamento. Armazena um **snapshot completo** de descrição, natureza, unidade e preço para que alterações futuras em `catalog.catalog_items` nunca alterem propostas emitidas no passado.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `budget_id` | `UUID` | Não | — | **FK** -> `commercial.budgets(id)` `ON DELETE CASCADE`. |
| `catalog_item_id` | `UUID` | Sim | `NULL` | **FK** -> `catalog.catalog_items(id)` `ON DELETE SET NULL`. Origem opcional (itens avulsos manuais ficam `NULL`). |
| `item_type` | `VARCHAR(20)` | Não | — | `CHECK (item_type IN ('labor', 'material', 'subcontract'))`. |
| `environment` | `VARCHAR(140)` | Sim | `NULL` | Ambiente / cômodo / local (ex: `Cozinha Gourmet`, `Suíte Master`). |
| `item_name` | `VARCHAR(220)` | Não | — | Snapshot da descrição do serviço/material/terceiro. |
| `description` | `TEXT` | Sim | `NULL` | Detalhamento técnico complementar opcional. |
| `unit_id` | `UUID` | Sim | `NULL` | **FK** -> `catalog.measurement_units(id)`. |
| `unit_code` | `VARCHAR(30)` | Não | — | Snapshot textual da unidade (`m²`, `m linear`, `unidade`, `diária`, `saco`, etc.). |
| `quantity` | `NUMERIC(12,3)` | Não | — | Quantidade prevista (`CHECK (quantity > 0)`). |
| `unit_price` | `NUMERIC(14,2)` | Não | `0` | Preço unitário congelado no orçamento. |
| `discount_amount` | `NUMERIC(14,2)` | Não | `0` | Desconto opcional por item. |
| `subtotal` | `NUMERIC(14,2)` | Não | `0` | `(quantity * unit_price) - discount_amount`. |
| `sort_order` | `INTEGER` | Não | `0` | Ordem de exibição na proposta e impressão A4. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |

---

### 6.3. `commercial.budget_status_history`
Trilha de auditoria das transições comerciais do orçamento (`draft` -> `sent` -> `approved`/`rejected`).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `budget_id` | `UUID` | Não | — | **FK** -> `commercial.budgets(id)` `ON DELETE CASCADE`. |
| `changed_by_membership_id` | `UUID` | Sim | `NULL` | **FK** -> `tenancy.tenant_memberships(id)`. |
| `previous_status` | `VARCHAR(20)` | Sim | `NULL` | Status anterior. |
| `new_status` | `VARCHAR(20)` | Não | — | Novo status assumido. |
| `notes` | `TEXT` | Sim | `NULL` | Observações da mudança de status. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Momento da transição. |

---

### 6.4. `commercial.budget_public_links`
Controla os links públicos compartilháveis com clientes via WhatsApp (`/proposta/:token`), exibindo a proposta timbrada e a assinatura sem exigir autenticação.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `budget_id` | `UUID` | Não | — | **FK** -> `commercial.budgets(id)` `ON DELETE CASCADE`. |
| `public_token` | `VARCHAR(120)` | Não | — | Token único e não previsível (`UNIQUE`). |
| `is_active` | `BOOLEAN` | Não | `true` | Permite revogar o acesso público a qualquer momento. |
| `expires_at` | `TIMESTAMPTZ` | Sim | `NULL` | Expiração opcional do link. |
| `view_count` | `INTEGER` | Não | `0` | Contador de visualizações pelo cliente. |
| `last_viewed_at` | `TIMESTAMPTZ` | Sim | `NULL` | Último acesso externo registrado. |
| `created_by_membership_id` | `UUID` | Sim | `NULL` | **FK** -> `tenancy.tenant_memberships(id)`. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação do link. |

---

## 7. Domínio 5 — `projects` (Pastas GUID, Obras, Equipe Alocada e Escopo)

### 7.1. `projects.project_folders`
Pastas de organização de projetos. O `id` (UUID/GUID) é utilizado diretamente nas rotas do navegador (`/projetos/pasta/:folderId` e breadcrumb `Projetos > Pasta > Obra`).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK (GUID de rota)**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `name` | `VARCHAR(140)` | Não | — | Nome da pasta exibido como cabeçalho ao abrir a rota da pasta. |
| `color` | `VARCHAR(30)` | Sim | `'amber'` | Cor identificadora (`amber`, `blue`, `emerald`, `purple`, `slate`, etc.). |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Atualização. |

---

### 7.2. `projects.projects`
Cadastro das obras/projetos (criados diretamente ou convertidos a partir de um orçamento aprovado).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `folder_id` | `UUID` | Sim | `NULL` | **FK** -> `projects.project_folders(id)` `ON DELETE SET NULL`. Ao excluir uma pasta, o projeto retorna para a raiz (`NULL`). |
| `client_id` | `UUID` | Não | — | **FK** -> `customers.clients(id)`. |
| `origin_budget_id` | `UUID` | Sim | `NULL` | **FK** -> `commercial.budgets(id)`. Orçamento base que originou a obra. |
| `title` | `VARCHAR(220)` | Não | — | Título da obra. |
| `description` | `TEXT` | Sim | `NULL` | Descrição do escopo geral. |
| `address` | `VARCHAR(300)` | Sim | `NULL` | Endereço de execução da obra. |
| `start_date` | `DATE` | Sim | `NULL` | Data de início. |
| `expected_end_date` | `DATE` | Sim | `NULL` | Data prevista de entrega (`endDate`). |
| `actual_end_date` | `DATE` | Sim | `NULL` | Data real de conclusão. |
| `status` | `VARCHAR(20)` | Não | `'active'` | `CHECK (status IN ('active', 'planning', 'paused', 'completed'))`. |
| `approved_budget_total` | `NUMERIC(14,2)` | Não | `0` | Valor contratado/orçado consolidado (`budgetedAmount`), atualizado na conversão e na aprovação de aditivos. |
| `labor_cost_cap` | `NUMERIC(14,2)` | Não | `0` | Teto de custo estimado para mão de obra (`laborCostCap`). |
| `billing_condition` | `VARCHAR(30)` | Sim | `NULL` | `CHECK (billing_condition IN ('weekly', 'biweekly', 'by_stage', 'on_completion'))`. |
| `total_area_expected` | `NUMERIC(12,3)` | Sim | `NULL` | Metragem total prevista configurada no projeto (`totalAreaExpected`). |
| `area_unit` | `VARCHAR(30)` | Sim | `NULL` | Unidade da metragem prevista (`areaUnit`). |
| `materials_involved` | `TEXT` | Sim | `NULL` | Principais materiais informados no cadastro da obra. |
| `access_rules` | `TEXT` | Sim | `NULL` | Regras de acesso ao local / condomínio (`accessRules`). |
| `max_members` | `INTEGER` | Não | `5` | Limite de colaboradores ativos permitidos na obra (herdado do plano ou configurado pelo gestor). |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Atualização. |

---

### 7.3. `projects.project_members`
Alocação de membros (`PROJECT_SUPERVISOR` e `MEMBER`) em projetos específicos. Colaboradores só visualizam obras em que estão alocados e ativos.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `project_id` | `UUID` | Não | — | **FK** -> `projects.projects(id)` `ON DELETE CASCADE`. |
| `membership_id` | `UUID` | Não | — | **FK** -> `tenancy.tenant_memberships(id)` `ON DELETE CASCADE`. |
| `project_role` | `VARCHAR(30)` | Não | `'MEMBER'` | `CHECK (project_role IN ('PROJECT_SUPERVISOR', 'MEMBER'))`. |
| `specialty_tag` | `VARCHAR(100)` | Não | `''` | Função/especialidade nesta obra (ex: `Encarregado Geral`, `Marceneiro`). |
| `status` | `VARCHAR(20)` | Não | `'active'` | `CHECK (status IN ('active', 'inactive'))`. |
| `assigned_at` | `TIMESTAMPTZ` | Não | `now()` | Data de alocação. |
| `removed_at` | `TIMESTAMPTZ` | Sim | `NULL` | Data de inativação/remoção da obra. |

- **Constraint**: `UNIQUE (project_id, membership_id)`.

---

### 7.4. `projects.project_scope_items`
Representa a **planilha de quantidades contratadas (escopo previsto)** da obra. Cada orçamento base ou aditivo aprovado gera novas linhas vinculadas ao `budget_item_id`, preservando a rastreabilidade entre o contrato inicial e os aditivos posteriores sem sobrescrever históricos.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `project_id` | `UUID` | Não | — | **FK** -> `projects.projects(id)` `ON DELETE CASCADE`. |
| `budget_item_id` | `UUID` | Sim | `NULL` | **FK** -> `commercial.budget_items(id)` `ON DELETE SET NULL`. Identifica se veio do orçamento base ou de qual aditivo. |
| `catalog_item_id` | `UUID` | Sim | `NULL` | **FK** -> `catalog.catalog_items(id)` `ON DELETE SET NULL`. |
| `item_name` | `VARCHAR(220)` | Não | — | Nome do serviço/item previsto (`serviceName`). |
| `item_type` | `VARCHAR(20)` | Não | `'labor'` | `CHECK (item_type IN ('labor', 'material', 'subcontract'))`. |
| `environment` | `VARCHAR(140)` | Sim | `NULL` | Ambiente contratado. |
| `unit_id` | `UUID` | Sim | `NULL` | **FK** -> `catalog.measurement_units(id)`. |
| `unit_code` | `VARCHAR(30)` | Não | — | Unidade (`m²`, `m linear`, `unidade`, etc.). |
| `planned_quantity` | `NUMERIC(12,3)` | Não | — | Quantidade contratada para esta linha (`maxQuantity`). |
| `unit_sale_price` | `NUMERIC(14,2)` | Não | `0` | Valor comercial aprovado por unidade no orçamento de origem. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |

- **Regra de Saldo Disponível**: A quantidade já executada (`executedQuantity`) é apurada dinamicamente somando `measurements.measurement_items.quantity` onde `project_scope_item_id = id` e a medição não está `rejected`.

---

## 8. Domínio 6 — `measurements` (Medições, Trava Elástica, Auditoria e Custos)

### 8.1. `measurements.measurements`
Cabeçalho da medição de obra ou serviço avulso (`SOLO` / `MANAGER`). Contém snapshot da assinatura digital do responsável/executor e totais consolidados.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `project_id` | `UUID` | Sim | `NULL` | **FK** -> `projects.projects(id)` `ON DELETE SET NULL`. Obrigatório para `MEMBER`/`PROJECT_SUPERVISOR`; opcional para medição avulsa (`SOLO`/`MANAGER`). |
| `client_id` | `UUID` | Sim | `NULL` | **FK** -> `customers.clients(id)`. |
| `created_by_membership_id` | `UUID` | Não | — | **FK** -> `tenancy.tenant_memberships(id)`. Colaborador/usuário executor da medição. |
| `leader_membership_id` | `UUID` | Sim | `NULL` | **FK** -> `tenancy.tenant_memberships(id)`. Gestor/líder quando `is_team_context = true`. |
| `title` | `VARCHAR(220)` | Não | — | Título da medição. |
| `measurement_date` | `DATE` | Não | — | Data de execução (`date`). |
| `location` | `VARCHAR(300)` | Sim | `NULL` | Endereço / localização. |
| `is_team_context` | `BOOLEAN` | Não | `true` | Indica medição em contexto de equipe/obra vs. atendimento direto ao cliente. |
| `status` | `VARCHAR(20)` | Não | `'draft'` | `CHECK (status IN ('draft', 'pending', 'approved', 'rejected', 'rework'))`. |
| `rework_note` | `TEXT` | Sim | `NULL` | Observação do gestor quando solicitada revisão (`rework`). |
| `services_total` | `NUMERIC(14,2)` | Não | `0` | Soma de todos os itens (`measurement_items`). |
| `labor_total` | `NUMERIC(14,2)` | Não | `0` | Parcela de Mão de Obra. |
| `materials_total` | `NUMERIC(14,2)` | Não | `0` | Parcela de Materiais. |
| `subcontract_total` | `NUMERIC(14,2)` | Não | `0` | Parcela de Ajudantes / Terceiros. |
| `operational_costs_total` | `NUMERIC(14,2)` | Não | `0` | Soma das despesas operacionais (`measurement_costs`). |
| `grand_total` | `NUMERIC(14,2)` | Não | `0` | Total geral do documento (`services_total + operational_costs_total`). |
| `shareable_url_token` | `VARCHAR(120)` | Não | — | Token único para compartilhamento WhatsApp / relatório (`UNIQUE`). |
| `signature_url` | `TEXT` | Sim | `NULL` | Snapshot da assinatura digital (PNG/SVG) do executor no momento da criação/edição. |
| `signature_name` | `VARCHAR(180)` | Sim | `NULL` | Snapshot do nome obrigatório exibido abaixo da assinatura no documento e PDF. |
| `submitted_at` | `TIMESTAMPTZ` | Sim | `NULL` | Momento do envio para aprovação (`pending`). |
| `approved_at` | `TIMESTAMPTZ` | Sim | `NULL` | Momento da aprovação pelo gestor. |
| `approved_by_membership_id` | `UUID` | Sim | `NULL` | **FK** -> `tenancy.tenant_memberships(id)`. Aprovador. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Última atualização (usada na ordenação/agrupamento estilo Outlook). |

- **Índice**: `INDEX (tenant_id, COALESCE(updated_at, created_at) DESC)` e `INDEX (project_id, status)`.

---

### 8.2. `measurements.measurement_items`
Itens executados na medição, suportando itens vinculados ao escopo, serviços avulsos fora de escopo (`is_out_of_scope`) e excedentes de quantidade (`is_exceeded` / Trava Elástica).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `measurement_id` | `UUID` | Não | — | **FK** -> `measurements.measurements(id)` `ON DELETE CASCADE`. |
| `project_scope_item_id` | `UUID` | Sim | `NULL` | **FK** -> `projects.project_scope_items(id)` `ON DELETE SET NULL`. Preenchido quando o item consome saldo de escopo. |
| `catalog_item_id` | `UUID` | Sim | `NULL` | **FK** -> `catalog.catalog_items(id)` `ON DELETE SET NULL`. Origem opcional no catálogo. |
| `item_name` | `VARCHAR(220)` | Não | — | Snapshot do nome do serviço/material/terceiro (`serviceName`). |
| `item_type` | `VARCHAR(20)` | Não | `'labor'` | `CHECK (item_type IN ('labor', 'material', 'subcontract'))`. |
| `environment` | `VARCHAR(140)` | Sim | `NULL` | Ambiente da obra (`environment`). |
| `material_name` | `VARCHAR(200)` | Sim | `NULL` | Especificação do material trabalhado (`materialName`, ex: `Mármore Travertino Navona`). |
| `unit_id` | `UUID` | Sim | `NULL` | **FK** -> `catalog.measurement_units(id)`. |
| `unit_code` | `VARCHAR(30)` | Não | — | Snapshot da unidade (`m²`, `m linear`, `unidade`, `diária`, `saco`, etc.). |
| `quantity` | `NUMERIC(12,3)` | Não | — | Quantidade apontada (`CHECK (quantity > 0)`). |
| `unit_price` | `NUMERIC(14,2)` | Não | `0` | Valor unitário cobrado. |
| `subtotal` | `NUMERIC(14,2)` | Não | `0` | `quantity * unit_price`. |
| `is_out_of_scope` | `BOOLEAN` | Não | `false` | Item extra não previsto inicialmente no escopo do projeto. |
| `is_exceeded` | `BOOLEAN` | Não | `false` | Indica se o apontamento ultrapassou o saldo contratado em `project_scope_items`. |
| `exceeded_quantity` | `NUMERIC(12,3)` | Não | `0` | Parcela excedente apurada transacionalmente contra o saldo do escopo. |
| `exceeded_reason` | `VARCHAR(40)` | Sim | `NULL` | `CHECK (exceeded_reason IN ('client_additive', 'third_party_rework', 'measurement_difference', 'internal_error'))`. |
| `justification_notes` | `TEXT` | Sim | `NULL` | Justificativa textual obrigatória para item extra/excedente. |
| `audit_status` | `VARCHAR(20)` | Não | `'not_required'` | `CHECK (audit_status IN ('not_required', 'pending', 'approved', 'rejected'))`. |
| `sort_order` | `INTEGER` | Não | `0` | Ordem na lista da medição. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |

---

### 8.3. `measurements.measurement_item_evidences`
Armazena múltiplas fotos/evidências por item de medição (substitui a coluna única `evidencePhotoUrl` do protótipo por relacionamento `1:N`).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `measurement_item_id` | `UUID` | Não | — | **FK** -> `measurements.measurement_items(id)` `ON DELETE CASCADE`. |
| `file_url` | `TEXT` | Não | — | URL da imagem de evidência no object storage. |
| `storage_key` | `VARCHAR(255)` | Não | — | Chave interna no Storage. |
| `file_name` | `VARCHAR(200)` | Não | — | Nome original do arquivo. |
| `content_type` | `VARCHAR(80)` | Não | — | MIME type (`image/jpeg`, `image/png`, `image/webp`). |
| `uploaded_by_membership_id` | `UUID` | Sim | `NULL` | **FK** -> `tenancy.tenant_memberships(id)`. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Data do upload. |

---

### 8.4. `measurements.measurement_item_reviews`
Histórico imutável de decisões de auditoria (`updateItemAuditStatus`) em itens excedentes ou fora de escopo.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `measurement_item_id` | `UUID` | Não | — | **FK** -> `measurements.measurement_items(id)` `ON DELETE CASCADE`. |
| `reviewed_by_membership_id` | `UUID` | Não | — | **FK** -> `tenancy.tenant_memberships(id)`. Auditor (`MANAGER` / `PROJECT_SUPERVISOR`). |
| `previous_status` | `VARCHAR(20)` | Não | — | Status de auditoria anterior. |
| `new_status` | `VARCHAR(20)` | Não | — | Novo status (`approved` ou `rejected`). |
| `notes` | `TEXT` | Sim | `NULL` | Justificativa da decisão do auditor. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Data da decisão. |

---

### 8.5. `measurements.measurement_costs`
Despesas operacionais de campo associadas à medição (substitui o objeto `OperationalCosts` com extensibilidade por linha).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `measurement_id` | `UUID` | Não | — | **FK** -> `measurements.measurements(id)` `ON DELETE CASCADE`. |
| `cost_type` | `VARCHAR(30)` | Não | — | `CHECK (cost_type IN ('transport', 'lodging', 'food', 'extra_setup', 'other'))`. |
| `description` | `VARCHAR(260)` | Sim | `NULL` | Justificativa / descrição da despesa (`notes`). |
| `amount` | `NUMERIC(14,2)` | Não | `0` | Valor monetário (`CHECK (amount >= 0)`). |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |

---

### 8.6. `measurements.measurement_status_history`
Histórico de transições do fluxo da medição (`draft` -> `pending` -> `rework` / `approved` / `rejected`).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `measurement_id` | `UUID` | Não | — | **FK** -> `measurements.measurements(id)` `ON DELETE CASCADE`. |
| `changed_by_membership_id` | `UUID` | Sim | `NULL` | **FK** -> `tenancy.tenant_memberships(id)`. |
| `previous_status` | `VARCHAR(20)` | Sim | `NULL` | Status anterior. |
| `new_status` | `VARCHAR(20)` | Não | — | Novo status. |
| `notes` | `TEXT` | Sim | `NULL` | Nota de revisão ou aprovação. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Data da mudança. |

---

## 9. Domínio 7 — `finance` (Consolidação de Repasses e Pagamentos)

Separa o evento operacional de **Aprovação da Medição** do evento financeiro de **Fechamento e Pagamento** ao colaborador.

### 9.1. `finance.payout_statements`
Lote/fechamento financeiro gerado para pagamento de um colaborador com base nas medições aprovadas em um período.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `membership_id` | `UUID` | Não | — | **FK** -> `tenancy.tenant_memberships(id)`. Profissional beneficiário. |
| `code` | `VARCHAR(30)` | Não | — | Código do fechamento (ex: `FECH-2026-001`), `UNIQUE (tenant_id, code)`. |
| `period_start` | `DATE` | Não | — | Início da competência. |
| `period_end` | `DATE` | Não | — | Fim da competência. |
| `total_services_amount` | `NUMERIC(14,2)` | Não | `0` | Soma dos itens de medição aprovados incluídos. |
| `total_reimbursable_costs` | `NUMERIC(14,2)` | Não | `0` | Soma dos custos operacionais reembolsáveis. |
| `adjustments_amount` | `NUMERIC(14,2)` | Não | `0` | Acréscimos ou descontos manuais no fechamento. |
| `net_amount` | `NUMERIC(14,2)` | Não | `0` | Valor líquido final a pagar. |
| `status` | `VARCHAR(20)` | Não | `'open'` | `CHECK (status IN ('open', 'approved', 'paid', 'cancelled'))`. |
| `paid_at` | `TIMESTAMPTZ` | Sim | `NULL` | Data/hora da liquidação efetiva. |
| `payment_reference` | `VARCHAR(140)` | Sim | `NULL` | Identificador de comprovante / PIX / TED. |
| `notes` | `TEXT` | Sim | `NULL` | Observações financeiras. |
| `created_by_membership_id` | `UUID` | Sim | `NULL` | **FK** -> `tenancy.tenant_memberships(id)`. Gestor que gerou o fechamento. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Atualização. |

---

### 9.2. `finance.payout_statement_items`
Relaciona quais medições / itens aprovados / custos compõem cada fechamento, impedindo pagamento em duplicidade do mesmo apontamento.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `payout_statement_id` | `UUID` | Não | — | **FK** -> `finance.payout_statements(id)` `ON DELETE CASCADE`. |
| `measurement_id` | `UUID` | Não | — | **FK** -> `measurements.measurements(id)`. |
| `measurement_item_id` | `UUID` | Sim | `NULL` | **FK** -> `measurements.measurement_items(id)`. Preenchido quando repasse for granular por item aprovado. |
| `measurement_cost_id` | `UUID` | Sim | `NULL` | **FK** -> `measurements.measurement_costs(id)`. Preenchido quando repasse reembolsar uma despesa operacional. |
| `amount` | `NUMERIC(14,2)` | Não | — | Valor incluído no fechamento. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Inclusão. |

- **Constraints**:
  - `UNIQUE (measurement_item_id) WHERE measurement_item_id IS NOT NULL` — impede pagar duas vezes o mesmo item.
  - `UNIQUE (measurement_cost_id) WHERE measurement_cost_id IS NOT NULL` — impede reembolsar duas vezes a mesma despesa.

---

## 10. Domínio 8 — `integration` (Outbox de Eventos & CRM/IA)

### 10.1. `integration.integration_outbox`
Garante entrega atômica de eventos de domínio (Transactional Outbox Pattern) para consumo assíncrono por CRM, serviço de IA ou webhooks sem acoplar bancos.

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `aggregate_type` | `VARCHAR(60)` | Não | — | Ex: `Budget`, `Project`, `Measurement`. |
| `aggregate_id` | `UUID` | Não | — | ID da entidade que gerou o evento. |
| `event_type` | `VARCHAR(100)` | Não | — | Ex: `budget.approved`, `project.created`, `measurement.submitted`, `measurement.approved`, `measurement.rejected`. |
| `payload` | `JSONB` | Não | — | Carga serializada do evento. |
| `status` | `VARCHAR(20)` | Não | `'pending'` | `CHECK (status IN ('pending', 'processed', 'failed'))`. |
| `retry_count` | `INTEGER` | Não | `0` | Tentativas de publicação. |
| `error_message` | `TEXT` | Sim | `NULL` | Último erro caso tenha falhado. |
| `occurred_at` | `TIMESTAMPTZ` | Não | `now()` | Momento do evento na transação. |
| `processed_at` | `TIMESTAMPTZ` | Sim | `NULL` | Momento em que o worker publicou o evento. |

- **Índice**: `INDEX (status, occurred_at) WHERE status = 'pending'`.

---

### 10.2. `integration.external_references`
Correlaciona entidades internas do MediPro com IDs de plataformas externas (CRM próprio, módulo de atendimento com IA, ERP ou gateway de licenciamento).

| Coluna | Tipo PostgreSQL | Nulo | Default | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | Não | `gen_random_uuid()` | **PK**. |
| `tenant_id` | `UUID` | Não | — | **FK** -> `tenancy.tenants(id)` `ON DELETE CASCADE`. |
| `source_system` | `VARCHAR(40)` | Não | — | Ex: `CRM`, `AI_SERVICE`, `LICENSING`, `ERP`. |
| `entity_type` | `VARCHAR(40)` | Não | — | Ex: `tenant`, `client`, `project`, `budget`, `measurement`. |
| `internal_entity_id` | `UUID` | Não | — | UUID da entidade correspondente no MediPro. |
| `external_id` | `VARCHAR(160)` | Não | — | Identificador no sistema externo. |
| `metadata` | `JSONB` | Sim | `NULL` | Metadados auxiliares de sincronização. |
| `created_at` | `TIMESTAMPTZ` | Não | `now()` | Criação. |
| `updated_at` | `TIMESTAMPTZ` | Não | `now()` | Atualização. |

- **Constraint**: `UNIQUE (tenant_id, source_system, entity_type, internal_entity_id)` e `INDEX (tenant_id, source_system, external_id)`.

---

## 11. Regras Transacionais Chave na Implementação .NET

1. **Conversão de Orçamento Base em Projeto (`budget` -> `project`)**:
   - Exige `budgets.status = 'approved'`, `budgets.budget_type = 'base'` e `budgets.project_id IS NULL`.
   - Em uma única transação: valida `tenant_entitlements.max_active_projects`, cria a linha em `projects.projects` com `origin_budget_id = budget.id`, copia todos os `commercial.budget_items` para `projects.project_scope_items` mantendo o vínculo `budget_item_id`, atualiza `commercial.budgets.project_id` e grava evento `project.created` em `integration.integration_outbox`.
2. **Aprovação de Orçamento Aditivo (`budget_type = 'additive'`)**:
   - Ao transicionar `commercial.budgets.status` para `approved`, soma `total_amount` em `projects.projects.approved_budget_total` e `labor_total` em `projects.projects.labor_cost_cap`, inserindo novas linhas em `projects.project_scope_items` referenciando cada `budget_item_id` do aditivo (sem sobrescrever o escopo original).
3. **Submissão de Medição com Trava Elástica & Assinatura Automática**:
   - Ao criar/submeter uma medição ou orçamento, a API resolve `signature_url` e `signature_name` diretamente de `tenancy.tenant_memberships` do usuário autenticado (`created_by_membership_id`), persistindo o snapshot no documento para visualização, link público e exportação PDF.
   - Ao submeter a medição (`status = 'pending'`), a API trava logicamente o saldo de `projects.project_scope_items` comparando com medições válidas (`status <> 'rejected'`). Caso exceda o saldo ou seja fora de escopo (`is_out_of_scope`), exige justificativa e ao menos 1 registro em `measurements.measurement_item_evidences`, definindo `audit_status = 'pending'`.
4. **Agrupamento Temporal Estilo Outlook (`/orcamentos` e `/medicoes`)**:
   - Tanto `commercial.budgets` quanto `measurements.measurements` possuem índices em `(tenant_id, COALESCE(updated_at, created_at) DESC)`, permitindo paginar e agrupar no backend ou frontend exatamente pelos grupos **Hoje**, **Ontem**, **Últimos 7 dias** e **Por Mês/Ano**.
5. **Gestão de Equipe (`/equipe`) — Cadastro, Senha Temporária + MFA por E-mail e Exclusão**:
   - **Cadastro pelo `MANAGER` (`POST /api/team/members`)**: Em transação atômica, bloqueia a linha de `tenancy.tenant_entitlements` (`SELECT ... FOR UPDATE`), conta os registros em `tenancy.tenant_memberships` com `deleted_at IS NULL AND status IN ('invite_sent', 'active')` e rejeita se atingir `max_team_licenses`. Caso haja vaga disponível, valida `role IN ('PROJECT_SUPERVISOR', 'MEMBER')`, cria o vínculo em `tenancy.tenant_memberships` com `status = 'invite_sent'`, registra o convite em `tenancy.team_invitations` com `status = 'sent'` e grava evento `team.member_invited` em `integration.integration_outbox`.
   - **Onboarding na Identity API (Link + Senha Temporária + MFA por E-mail)**: O worker consumidor do Outbox aciona a Identity API apartada, que cria/localiza a conta com senha temporária e envia o e-mail contendo o link da plataforma, credenciais iniciais e fluxo de confirmação do código MFA por e-mail. Durante o primeiro login e digitação do código MFA, o convite pode transicionar para `mfa_pending`.
   - **Ativação pós-MFA (`identity.user_onboarding_completed`)**: Quando o usuário valida o código MFA enviado ao seu e-mail na Identity API, o webhook/evento preenche `tenancy.tenant_memberships.identity_user_id` (claim `sub`), atualiza `status = 'active'`, `joined_at = now()`, marca `tenancy.team_invitations.status = 'accepted'` e libera o acesso completo ao sistema conforme a role (`PROJECT_SUPERVISOR` ou `MEMBER`).
   - **Exclusão pelo `MANAGER` (`DELETE /api/team/members/{id}`)**: Revoga qualquer convite aberto em `tenancy.team_invitations` (`status = 'revoked'`), aplica soft-delete em `tenancy.tenant_memberships` (`deleted_at = now()`, `status = 'revoked'`), inativa alocações abertas em `projects.project_members` (`status = 'inactive'`, `removed_at = now()`), libera imediatamente a vaga em `tenant_entitlements` e publica `team.member_removed` no Outbox para que a Identity API revogue sessões/refresh tokens daquele usuário no tenant.
