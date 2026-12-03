# 01 — Arquitetura

## 1. Visão em camadas

```
┌──────────────────────────────────────────────────────────────────────┐
│ app/            bootstrap, router, providers, error boundaries       │
├──────────────────────────────────────────────────────────────────────┤
│ routes/         composição de telas (lazy)                           │
├──────────────────────────────────────────────────────────────────────┤
│ features/*/ui   componentes de feature (consomem hooks/selectors)    │
│ features/*/hooks, features/*/model (regras de negócio da feature)    │
├──────────────────────────────────────────────────────────────────────┤
│ core/           ids, tempo, dinheiro, result, validação, log, events │
│ design-system/  tokens + primitivas + padrões visuais                 │
├──────────────────────────────────────────────────────────────────────┤
│ infrastructure/ db (Dexie), migrations, repositories, storage,       │
│                 search worker, telemetry, crypto                     │
└──────────────────────────────────────────────────────────────────────┘
```

**Regra de dependência (unidirecional):**

`app → routes → features → (core, design-system) → infrastructure`

- `infrastructure` não importa `features`, `routes` ou `app`.
- `core` não importa `infrastructure` nem React (exceto tipos puros; idealmente zero React).
- `design-system` não importa `features` nem `infrastructure`.
- Features **não** importam arquivos internos de outras features; consomem apenas o `index.ts`
  público (contrato) ou `core`.
- Nenhum ciclo. Validado em CI por `dependency-cruiser` (dev-only) e revisão.

## 2. Por que não um único "store" global

Dados persistidos têm uma única fonte de verdade (IndexedDB). Um store global paralelo cria
inconsistência, invalidação manual e re-render em cascata. Portanto:

- **Persistente:** Dexie + `liveQuery` → hooks tipados por repositório.
- **UI/sessão:** Zustand (um store pequeno por preocupação: layout, command palette, modais, seleção,
  filtros temporários, editor session).
- **Derivado:** seletores puros memoizados.
- **Efêmero:** `useState` local.

## 3. Estrutura de diretórios

```
personal-os/
├─ docs/
├─ public/                       # assets estáticos, fontes self-hosted, ícones
├─ workers/
│  └─ ai-proxy/                  # Cloudflare Worker (deploy separado)
│     ├─ src/index.ts
│     ├─ src/limits.ts
│     ├─ src/providers/grok.ts
│     ├─ src/schema.ts
│     └─ wrangler.toml
├─ src/
│  ├─ app/
│  │  ├─ App.tsx
│  │  ├─ router.tsx
│  │  ├─ providers/              # theme, i18n, error boundary, toaster
│  │  └─ bootstrap/              # abertura do DB, migrações, catch-up de jobs
│  ├─ routes/
│  │  ├─ dashboard/
│  │  ├─ page/
│  │  ├─ database/
│  │  ├─ tasks/
│  │  ├─ projects/
│  │  ├─ goals/
│  │  ├─ habits/
│  │  ├─ calendar/
│  │  ├─ finance/
│  │  ├─ studies/
│  │  ├─ knowledge/
│  │  ├─ media/
│  │  ├─ files/
│  │  ├─ timeline/
│  │  ├─ focus/
│  │  ├─ templates/
│  │  ├─ automation/
│  │  ├─ intelligence/
│  │  ├─ inbox/
│  │  ├─ search/
│  │  └─ settings/
│  ├─ features/
│  │  ├─ workspace/              # áreas, árvore, favoritos, recentes
│  │  ├─ pages/                  # CRUD, hierarquia, versões, lixeira
│  │  ├─ blocks/                 # registry de tipos + render/edit
│  │  ├─ databases/              # schema, records, views, filtros, fórmulas
│  │  ├─ capture/                # quick capture + inbox
│  │  ├─ search/                 # índice, ranking, highlight
│  │  ├─ command-palette/
│  │  ├─ tasks/
│  │  ├─ projects/
│  │  ├─ goals/
│  │  ├─ habits/
│  │  ├─ calendar/               # temporal, recorrência, ocorrências
│  │  ├─ focus/
│  │  ├─ notifications/
│  │  ├─ finance/
│  │  ├─ studies/
│  │  ├─ media/
│  │  ├─ files/
│  │  ├─ knowledge/              # tags, links, grafo
│  │  ├─ timeline/
│  │  ├─ dashboards/
│  │  ├─ templates/
│  │  ├─ automation/
│  │  ├─ ai/                     # cliente, chat, propostas
│  │  ├─ intelligence/           # observador, analisador, relatórios
│  │  ├─ extensions/
│  │  └─ settings/
│  ├─ core/
│  │  ├─ ids.ts                  # uuid, fractional index
│  │  ├─ time/                   # temporal, week, tz helpers
│  │  ├─ money/
│  │  ├─ result.ts
│  │  ├─ errors.ts               # AppError + códigos
│  │  ├─ validation/             # schemas compartilhados (Zod)
│  │  ├─ events/                 # domain events (in-process)
│  │  └─ logger.ts
│  ├─ infrastructure/
│  │  ├─ db/
│  │  │  ├─ db.ts                # Dexie + versões
│  │  │  ├─ migrations/
│  │  │  ├─ tables/              # tipos de linha
│  │  │  └─ repositories/        # um por agregado
│  │  ├─ storage/                # blobs, quota, persistência
│  │  ├─ search/                 # worker + índice
│  │  ├─ backup/                 # export/import (zip/JSON)
│  │  ├─ analysis/               # worker do analisador
│  │  └─ telemetry/              # usage events (metadados)
│  ├─ design-system/
│  │  ├─ tokens/                 # CSS variables por tema
│  │  ├─ primitives/             # Button, Input, Menu, Dialog...
│  │  ├─ patterns/               # PageHeader, EmptyState, DataGrid...
│  │  └─ motion/
│  └─ styles/                    # reset, base, themes
├─ tests/
│  ├─ unit/
│  ├─ integration/
│  ├─ e2e/
│  └─ fixtures/
├─ index.html
├─ vite.config.ts
├─ tsconfig.json
├─ eslint.config.js
├─ playwright.config.ts
└─ package.json
```

Cada feature segue o mesmo formato interno:

```
features/<nome>/
├─ model/        # tipos, regras puras, validação
├─ api/          # repositórios/hooks de dados (usa infrastructure)
├─ ui/           # componentes
├─ hooks/
└─ index.ts      # superfície pública (o único import permitido por outras features)
```

## 4. Contratos entre módulos

### 4.1 Domain events (in-process)

Escritas de domínio publicam eventos após commit: `task.completed`, `page.created`,
`habit.checked`, `inbox.captured`, `report.generated`, `recommendation.applied`.
Consumidores: automações, notificações, indexador de busca, observador de uso.

- Eventos são **após** a transação (outbox em memória + `automationQueue` persistida para jobs que
  precisam sobreviver a reload).
- Sem chamadas síncronas em cadeia que possam recursar.

### 4.2 ModuleView (leitura unificada para dashboards)

```ts
interface ModuleView<T> {
  id: string;                        // 'tasks.open', 'finance.month'
  title: string;
  query(params: Record<string, unknown>): Promise<T[]>;
  schema: ViewField[];               // colunas tipadas para configurar widgets
}
```

Permite que dashboards e visualizações leiam módulos sem duplicar dados e sem acoplamento direto à
tabela do módulo.

### 4.3 Capability ports (para extensões e IA)

Toda operação sensível passa por um port com permissão declarada:
`pages.read`, `pages.write`, `tasks.write`, `finance.read`, `ai.invoke`, `notifications.write`.
A IA e extensões nunca recebem a instância do Dexie.

## 5. Fluxo de uma escrita

```
UI intent
  → feature action (valida com Zod, aplica regra)
  → repository.write (Dexie transaction: row + rev + changeLog [+ outbox])
  → commit OK → publica domain events
  → liveQuery re-renderiza consumidores
  → autosave status = 'saved' (somente após commit)
```

Falha em qualquer etapa → `AppError` com código, toast compreensível, log técnico local (ring buffer,
sem conteúdo sensível), estado `error` no indicador de salvamento.

## 6. Renderização e code splitting

- Rotas carregadas com `React.lazy` + `Suspense` (skeleton por rota).
- Features pesadas (databases, calendário, grafo, finanças, IA, análise) em chunks próprios.
- Workers separados para busca, análise e exportação.
- Sem `import` de barrel gigante em caminho crítico; ícones por import nominal.
- Pré-carregamento por intenção (hover/foco em link) apenas em desktop.

## 7. Rotas (GitHub Pages)

| Rota | Tela |
|---|---|
| `#/` | Dashboard principal |
| `#/a/:areaId` | Área |
| `#/p/:pageId` | Página |
| `#/db/:databaseId` | Database |
| `#/tasks`, `#/projects`, `#/goals`, `#/habits` | Módulos |
| `#/calendar`, `#/focus`, `#/finance`, `#/studies` | Módulos |
| `#/knowledge`, `#/knowledge/graph`, `#/timeline` | Conhecimento |
| `#/media`, `#/files` | Mídia e arquivos |
| `#/templates`, `#/automation`, `#/intelligence` | Sistema |
| `#/inbox`, `#/search`, `#/settings` | Utilitários |

`base` do Vite configurável por `VITE_BASE_PATH` (default `./`). Assets sempre relativos.

## 8. Tratamento de erros e recuperação

- `ErrorBoundary` por rota + boundary global com "recarregar", "exportar dados" e "abrir modo
  recuperação".
- Falha de abertura do IndexedDB → tela dedicada (navegador privado/quota/corrupção) com instruções.
- Migração falhou → modo somente leitura + snapshot pré-migração + relatório técnico copiável.
- Erros de validação de conteúdo importado nunca derrubam o app: item inválido é rejeitado com
  relatório por linha/caminho.

## 9. Decisões de escopo arquitetural

- **Sem backend de dados.** Nada de Supabase/Firebase (custo/segredo/vendor lock-in).
- **Sem SSR.** Não agrega valor a um app local-first.
- **Sem colaboração em tempo real.** Preparado por IDs/rev, não implementado.
- **Sem plugin runtime.** Extensões compiladas junto ao app.
