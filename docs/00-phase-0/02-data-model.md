# 02 — Modelo de Dados

## 1. Convenções

- **IDs:** `crypto.randomUUID()` (v4). Nunca autoincremento — pré-requisito para sincronização futura.
- **Campos opcionais:** `null` explícito (IndexedDB não indexa `undefined` de forma confiável).
- **Datas técnicas:** epochs em milissegundos (`createdAt`, `updatedAt`, `deletedAt`).
- **Datas de domínio:** strings tipadas (`YYYY-MM-DD` ou ISO-8601 UTC), nunca objetos `Date`.
- **Dinheiro:** inteiro em unidade mínima + moeda (`{ amountMinor: 1234, currency: 'BRL' }`).
- **Soft delete:** `deletedAt: number | null` (tombstone). Nada é apagado fisicamente sem passar pela
  lixeira, exceto blobs órfãos após retenção e limpeza explícita.
- **Concorrência:** `rev` incrementa a cada escrita; escrita com `rev` divergente é rejeitada com
  `CONFLICT` e a UI recarrega o registro.
- **Auditoria/sync:** `deviceId` na linha + `changeLog` append-only.
- **Índices:** só campos de topo. Campos derivados usados em consulta são desnormalizados
  (`dueDateKey`, `startAt`, `periodId`, `orderIndex`).
- **Ordem:** `orderIndex` é um índice fracionário base62 (ex.: `a0`, `a0V`, `a1`), permitindo inserir
  entre dois itens sem reescrever irmãos.

```ts
type Id = string;
type Instant = string;          // ISO-8601 UTC
type DateOnly = string;         // 'YYYY-MM-DD' (validado em runtime)
type TimeZone = string;         // IANA, ex.: 'America/Sao_Paulo'
type Money = { amountMinor: number; currency: string }; // currency ISO-4217

interface EntityBase {
  id: Id;
  createdAt: number;
  updatedAt: number;
  rev: number;
  deletedAt: number | null;
  deviceId: string;
}
```

### 1.1 Tipo temporal

```ts
type TemporalValue =
  | { kind: 'date'; date: DateOnly; endDate?: DateOnly }                    // sem horário
  | { kind: 'datetime'; instant: Instant; tz?: TimeZone; endInstant?: Instant }; // com horário
```

Regras:
- `kind: 'date'` nunca é convertido para UTC; representa um dia civil.
- `kind: 'datetime'` sem `tz` usa o fuso local do dispositivo para exibição, mas mantém o instante.
- Recorrência é armazenada como RRULE (`rrule`), com `exceptions: DateOnly[]` e `overrides`.
- Ocorrências são materializadas em `eventOccurrences` para consultas de intervalo; invalidadas quando
  a regra, o horário ou as exceções mudam.

---

## 2. Catálogo de entidades

| Entidade | Tabela | Papel |
|---|---|---|
| Workspace | `workspaces` | Metadados do workspace único (singleton lógico) |
| Área | `areas` | Espaço organizacional do workspace |
| Página | `pages` | Documento hierárquico (doc, nota, dashboard, template-fonte) |
| Propriedade de página | `pageProps` | Propriedades personalizadas por página |
| Bloco | `blocks` | Unidade de conteúdo do editor |
| Versão de página | `pageVersions` | Snapshot para histórico/recuperação |
| Database | `databases` | Schema de propriedades + visualizações |
| Registro | `dbRecords` | Linha de database |
| Link de registro | `recordLinks` | Índice reverso de relações |
| Tarefa | `tasks` | Unidade executável |
| Projeto | `projects` | Agrupador executável |
| Marco | `projectMilestones` | Etapa datada de projeto |
| Meta | `goals` | Objetivo mensurável |
| Hábito | `habits` | Rotina com cadência |
| Registro de hábito | `habitEntries` | Check-in diário |
| Evento | `events` | Compromisso/evento do calendário |
| Ocorrência | `eventOccurrences` | Materialização para consultas |
| Conta financeira | `financeAccounts` | Conta/carteira |
| Categoria financeira | `financeCategories` | Classificação de transações |
| Transação | `financeTransactions` | Receita/despesa/transferência |
| Orçamento | `budgets` | Limite por categoria/mês |
| Disciplina | `studySubjects` | Matéria/disciplina |
| Sessão de estudo | `studySessions` | Tempo estudado |
| Sessão de foco | `focusSessions` | Pomodoro/sessão de trabalho |
| Tag | `tags` | Rótulo compartilhado |
| Vínculo de tag | `entityTags` | Tag ↔ entidade polimórfica |
| Vínculo de entidade | `entityLinks` | Grafo/backlinks |
| Arquivo | `files` | Metadados de arquivo |
| Blob | `fileBlobs` | Bytes do arquivo |
| Pasta | `fileFolders` | Hierarquia de arquivos |
| Coleção | `collections` | Coleção de mídia/referências |
| Item de mídia | `mediaItems` | Música/álbum/artista/referência |
| Template | `templates` | Template pessoal/oficial |
| Automação | `automations` | Regra quando/se/então |
| Execução | `automationRuns` | Histórico de automação |
| Fila | `automationQueue` | Outbox persistida de jobs |
| Notificação | `notifications` | Central in-app |
| Preferência | `settings` | Chave/valor (tema, onboarding, privacidade) |
| Evento de uso | `usageEvents` | Observador (metadados) |
| Rollup de uso | `usageRollups` | Agregados diários |
| Conversa IA | `aiConversations` | Histórico de chat |
| Mensagem IA | `aiMessages` | Mensagens |
| Operação IA | `aiOperations` | Proposta/aplicação auditada |
| Memória IA | `aiMemory` | Preferências declaradas/observadas/hipóteses |
| Relatório | `reports` | Relatório semanal |
| Recomendação | `recommendations` | Recomendação com evidência e decisão |
| Snapshot do índice | `orgIndexSnapshots` | Evolução do índice de organização |
| Evento de vida | `lifeEvents` | Life timeline |
| Extensão | `extensions` | Estado/config de módulos internos |
| Change log | `changeLog` | Trilha para auditoria/sync |
| Cache de busca | `searchCache` | Índice serializado (opcional) |

---

## 3. Entidades detalhadas

### 3.1 Workspace e Área

```ts
interface Workspace extends EntityBase {
  name: string;
  icon: string | null;
  onboarding: { completedAt: number | null; mode: 'guided' | 'manual' | null; step: number };
  schemaVersion: number;      // versão do envelope de dados
}

interface Area extends EntityBase {
  name: string;
  icon: string | null;
  color: string | null;       // token, não hex cru obrigatório
  description: string | null;
  orderIndex: string;
  archivedAt: number | null;
}
```

Áreas são **planas** na v1 (ordenação por `orderIndex`). Aninhamento de áreas não é requisito e
adicionaria ambiguidade com a hierarquia de páginas. Arquivar área não apaga páginas.

### 3.2 Página

```ts
type PageKind = 'doc' | 'note' | 'dashboard' | 'database-host';

interface Page extends EntityBase {
  areaId: Id | null;
  parentPageId: Id | null;
  kind: PageKind;
  title: string;
  icon: string | null;
  description: string | null;
  coverFileId: Id | null;
  orderIndex: string;
  isFavorite: boolean;
  isPinned: boolean;
  archivedAt: number | null;
  blockCount: number;         // denormalizado, mantido em transação
  lastEditedBy: string;       // 'me' ou rótulo de ator
}

interface PageProperty extends EntityBase {
  pageId: Id;
  key: string;                // slug único por página
  label: string;
  type: PropertyType;
  value: PropertyValue;
}
```

`kind: 'note'` é uma página com apresentação enxuta e entrada no mapa de conhecimento; evita uma
segunda entidade "nota". `database-host` é a página que contém o embed principal de um database.

### 3.3 Bloco

```ts
interface Block extends EntityBase {
  pageId: Id;
  parentBlockId: Id | null;
  type: BlockType;
  orderIndex: string;
  data: BlockData;            // união discriminada validada por Zod
  collapsed: boolean;         // containers
  dataVersion: number;        // migração por tipo
}
```

Invariantes:
- Todo bloco pertence a exatamente uma página; `parentBlockId` pertence à mesma página.
- Containers permitidos: `columns`, `column`, `toggle`, `callout`, `list`, `listItem`.
- Profundidade máxima 6; acima disso, a UI impede a criação.
- `orderIndex` único entre irmãos (validado no repositório).
- Tipos desconhecidos são mantidos com `data.__raw` e renderizados como "bloco não suportado";
  nunca descartados silenciosamente.

### 3.4 Versões de página

```ts
interface PageVersion extends EntityBase {
  pageId: Id;
  reason: 'checkpoint' | 'manual' | 'pre-restore' | 'template-apply';
  title: string;
  blocks: SerializedBlock[];  // snapshot ordenado
  checksum: string;           // SHA-256 do conteúdo canônico
}
```

Política: snapshot a cada 2 min de edição contínua ou 50 operações; retenção de 20 versões + 1 por dia
nos últimos 7 dias; restauração cria nova versão `pre-restore` antes de aplicar.

### 3.5 Database

```ts
type PropertyType =
  | 'text' | 'number' | 'select' | 'multiSelect' | 'status' | 'date'
  | 'person' | 'checkbox' | 'url' | 'file' | 'relation'
  | 'formula' | 'rollup' | 'createdTime' | 'updatedTime';

interface PropertyDef {
  id: Id;
  name: string;
  type: PropertyType;
  config: Record<string, unknown>;  // options, precision, relationDatabaseId, formula...
  required: boolean;
  hidden: boolean;
  width: number | null;
}

type ViewType = 'table' | 'list' | 'kanban' | 'calendar' | 'gallery' | 'timeline';

interface ViewDef {
  id: Id;
  name: string;
  type: ViewType;
  filters: FilterGroup;       // AND/OR aninhado, profundidade máx. 3
  sorts: { propertyId: Id; direction: 'asc' | 'desc' }[];
  groups: { propertyId: Id; direction: 'asc' | 'desc' }[];
  visiblePropertyIds: Id[];
  config: Record<string, unknown>;  // groupBy, datePropertyId, coverPropertyId...
}

interface Database extends EntityBase {
  areaId: Id | null;
  pageId: Id | null;
  name: string;
  icon: string | null;
  properties: PropertyDef[];
  views: ViewDef[];
  defaultViewId: Id | null;
  archivedAt: number | null;
}

interface DbRecord extends EntityBase {
  databaseId: Id;
  values: Record<Id, PropertyValue>;
  orderIndex: string;
  archivedAt: number | null;
}

interface RecordLink {
  id: string;                 // `${sourceRecordId}:${propertyId}:${targetRecordId}`
  sourceRecordId: Id;
  targetRecordId: Id;
  propertyId: Id;
  databaseId: Id;
}
```

Observações:
- Valores são validados contra o `PropertyDef` na escrita; tipo divergente é rejeitado.
- Fórmulas e rollups **não** são persistidos como valores; são calculados na leitura.
- `recordLinks` existe para backlinks e rollups eficientes, mantido na mesma transação do registro.
- "Pessoa" usa `actorIds` com `me` + nomes livres; sem identidade multiusuário na v1.

### 3.6 Tarefas e projetos

```ts
type TaskStatus = 'inbox' | 'todo' | 'doing' | 'blocked' | 'done' | 'cancelled';
type Priority = 'none' | 'low' | 'medium' | 'high' | 'urgent';

interface Task extends EntityBase {
  title: string;
  description: string;
  status: TaskStatus;
  priority: Priority;
  due: TemporalValue | null;
  dueDateKey: DateOnly | null;        // denormalizado para indexação
  startDate: TemporalValue | null;
  completedAt: number | null;
  projectId: Id | null;
  areaId: Id | null;
  goalId: Id | null;
  parentTaskId: Id | null;
  orderIndex: string;
  estimateMinutes: number | null;
  recurrence: string | null;          // RRULE opcional (v1.1)
  actorIds: string[];
}

interface Project extends EntityBase {
  name: string;
  description: string;
  status: 'planned' | 'active' | 'paused' | 'done' | 'archived';
  priority: Priority;
  areaId: Id | null;
  goalId: Id | null;
  startDate: DateOnly | null;
  dueDate: DateOnly | null;
  dueDateKey: DateOnly | null;
  progressMode: 'tasks' | 'milestones' | 'manual';
  manualProgress: number | null;      // 0..100
  orderIndex: string;
}

interface ProjectMilestone extends EntityBase {
  projectId: Id;
  title: string;
  dueDate: DateOnly | null;
  dueDateKey: DateOnly | null;
  completedAt: number | null;
  orderIndex: string;
}
```

Progresso de projeto é **derivado** (não persistido) quando `progressMode !== 'manual'`, evitando
divergência.

### 3.7 Metas e hábitos

```ts
interface Goal extends EntityBase {
  title: string;
  description: string;
  category: string | null;
  areaId: Id | null;
  status: 'active' | 'paused' | 'achieved' | 'missed' | 'archived';
  startDate: DateOnly | null;
  dueDate: DateOnly | null;
  dueDateKey: DateOnly | null;
  progressMode: 'manual' | 'tasks' | 'projects' | 'milestones';
  targetValue: number | null;
  currentValue: number | null;
  unit: string | null;
}

interface Habit extends EntityBase {
  name: string;
  icon: string | null;
  color: string | null;
  areaId: Id | null;
  cadence: { kind: 'daily' | 'weekly' | 'custom'; timesPerPeriod: number; weekdays?: number[] };
  targetPerPeriod: number | null;     // ex.: 3x/semana
  startDate: DateOnly;
  pausedRanges: { from: DateOnly; to: DateOnly | null }[];
  archivedAt: number | null;
}

interface HabitEntry extends EntityBase {
  habitId: Id;
  dateKey: DateOnly;                  // dia local
  value: number;                      // 1 = feito; permite contagem
  note: string | null;
}
```

`&[habitId+dateKey]` é único. Falha pontual não gera penalidade visual; sequência é informativa.

### 3.8 Calendário

```ts
interface CalendarEvent extends EntityBase {
  title: string;
  description: string;
  start: TemporalValue;               // kind 'date' = dia inteiro
  end: TemporalValue | null;
  tz: TimeZone | null;                // quando aplicável
  recurrence: string | null;          // RRULE
  exceptions: DateOnly[];             // datas removidas
  overrides: { dateKey: DateOnly; start?: TemporalValue; end?: TemporalValue; title?: string }[];
  areaId: Id | null;
  location: string | null;
  links: EntityRef[];                 // página, tarefa, projeto, meta
  reminders: { minutesBefore: number; channel: 'in-app' }[];
  startAt: number | null;             // epoch, para consulta de intervalo
  endAt: number | null;
  startDateKey: DateOnly | null;      // dia inteiro
}

interface EventOccurrence {
  id: string;                         // `${eventId}:${startAt ?? dateKey}`
  eventId: Id;
  startAt: number;
  endAt: number;
  dateKey: DateOnly;
  isOverride: boolean;
}

interface EntityRef { type: EntityType; id: Id }
```

### 3.9 Finanças

```ts
interface FinanceAccount extends EntityBase {
  name: string;
  type: 'checking' | 'savings' | 'cash' | 'credit' | 'investment' | 'other';
  currency: string;
  openingBalanceMinor: number;        // inteiro
  archivedAt: number | null;
}

interface FinanceCategory extends EntityBase {
  name: string;
  kind: 'income' | 'expense';
  parentId: Id | null;
  color: string | null;
}

interface FinanceTransaction extends EntityBase {
  accountId: Id;
  categoryId: Id | null;
  kind: 'income' | 'expense' | 'transfer';
  amountMinor: number;                // sempre positivo; kind define o sinal
  currency: string;
  dateKey: DateOnly;
  description: string;
  tags: string[];
  transferGroupId: Id | null;         // liga as duas pernas de uma transferência
  goalId: Id | null;
}

interface Budget extends EntityBase {
  categoryId: Id;
  monthKey: string;                   // 'YYYY-MM'
  amountMinor: number;
  currency: string;
}
```

Somas sempre em inteiros; arredondamento só na formatação. Transferências exigem duas pernas com o
mesmo `transferGroupId` e soma zero por moeda (validado).

### 3.10 Estudos, foco, mídia, arquivos, conhecimento

```ts
interface StudySubject extends EntityBase {
  name: string; areaId: Id | null; color: string | null;
  targetMinutesPerWeek: number | null; archivedAt: number | null;
}
interface StudySession extends EntityBase {
  subjectId: Id; startAt: number; endAt: number; minutes: number;
  topic: string | null; notes: string | null; focusSessionId: Id | null;
  reviewOf: Id | null;                // sessão de revisão
}
interface FocusSession extends EntityBase {
  mode: 'work' | 'study' | 'break';
  startedAt: number; endedAt: number | null;
  plannedMinutes: number; actualMinutes: number | null;
  taskId: Id | null; studySessionId: Id | null;
  interruptions: number;
}
interface FileFolder extends EntityBase {
  name: string; parentId: Id | null; orderIndex: string;
}
interface FileAsset extends EntityBase {
  name: string; mime: string; size: number; checksum: string;
  folderId: Id | null; width: number | null; height: number | null;
  blobId: Id;                         // fileBlobs
}
interface FileBlob { id: Id; blob: Blob }
interface Collection extends EntityBase {
  name: string; kind: 'music' | 'reference' | 'mixed'; description: string | null;
  coverFileId: Id | null;
}
interface MediaItem extends EntityBase {
  type: 'track' | 'album' | 'artist' | 'playlist' | 'reference';
  title: string; creator: string | null; collectionId: Id | null;
  fileId: Id | null; externalUrl: string | null;
  metadata: Record<string, string | number | null>;
  favorite: boolean;
}
interface EntityLink extends EntityBase {
  fromType: EntityType; fromId: Id;
  toType: EntityType; toId: Id;
  kind: 'related' | 'mentions' | 'derived-from';
}
interface Tag extends EntityBase { name: string; color: string | null }
interface EntityTag { id: string; entityType: EntityType; entityId: Id; tagId: Id }
interface LifeEvent extends EntityBase {
  title: string; description: string;
  date: TemporalValue; dateKey: DateOnly | null;  // denormalizado p/ índice
  kind: 'milestone' | 'achievement' | 'memory' | 'event';
  areaId: Id | null; links: EntityRef[];
}
```

### 3.11 Templates, automações, notificações

```ts
interface Template extends EntityBase {
  name: string; description: string; category: string;
  formatVersion: 1; payload: TemplatePayload; isOfficial: boolean;
  sourceTemplateId: Id | null;
}

interface Automation extends EntityBase {
  name: string; description: string; enabled: boolean;
  trigger: AutomationTrigger;         // entity event, schedule, inbox, report
  conditions: ConditionGroup;
  actions: AutomationAction[];
  limits: { maxRunsPerHour: number; maxDepth: number };
  lastRunAt: number | null; failureCount: number;
}

interface AutomationRun extends EntityBase {
  automationId: Id; triggerEventId: string; startedAt: number; finishedAt: number;
  status: 'success' | 'skipped' | 'failed' | 'limit-reached';
  steps: { action: string; status: 'ok' | 'error'; message?: string }[];
  errorCode: string | null;
}

interface Notification extends EntityBase {
  category: 'reminder' | 'deadline' | 'update' | 'report' | 'recommendation' | 'alert' | 'event';
  title: string; body: string; priority: 'low' | 'normal' | 'high';
  readAt: number | null; archivedAt: number | null;
  link: string | null;                // rota interna
  dedupeKey: string;                  // único, evita duplicatas
}
```

### 3.12 IA, inteligência, relatórios

```ts
interface AiConversation extends EntityBase {
  title: string; scope: 'workspace' | 'page' | 'module' | 'report';
  scopeRef: EntityRef | null;
}
interface AiMessage extends EntityBase {
  conversationId: Id;
  role: 'user' | 'assistant' | 'system';
  content: string;                    // nunca renderizado como HTML
  model: string | null;
  usage: { inputTokens: number; outputTokens: number } | null;
  operationIds: Id[];
}
interface AiOperation extends EntityBase {
  conversationId: Id | null;
  kind: string;                       // op allowlisted
  args: unknown;                      // validado pelo schema da op
  preview: OperationPreview;          // diff legível + elementos afetados
  risk: 'low' | 'medium' | 'high' | 'destructive';
  status: 'pending' | 'approved' | 'rejected' | 'applied' | 'failed' | 'expired';
  appliedAt: number | null;
  resultDigest: string | null;
}
interface AiMemoryEntry extends EntityBase {
  kind: 'declared' | 'observed' | 'hypothesis';
  key: string;
  value: unknown;
  evidence: { metric: string; value: number | string; window: string }[];
  confidence: 'low' | 'medium' | 'high';
  status: 'active' | 'paused' | 'deleted';
  userConfirmed: boolean;
}
interface UsageEvent {
  id: Id; type: UsageEventType; at: number; sessionId: Id;
  dimension: string | null;           // hash/slug, nunca texto livre
  durationMs: number | null;
  result: 'ok' | 'error' | 'cancelled' | null;
}
interface UsageRollup {
  id: string;                         // `${dateKey}:${type}:${dimension}`
  dateKey: DateOnly; type: UsageEventType; dimension: string | null;
  count: number; totalDurationMs: number;
}
interface WeeklyReport extends EntityBase {
  periodId: string;                   // '2026-W48' (único)
  periodStart: number; periodEnd: number;
  generatedAt: number;
  status: 'local' | 'enriched' | 'failed';
  metrics: ReportMetrics;             // snapshot agregado
  findings: Finding[];
  narrative: string | null;           // texto da IA ou fallback local
  aiModel: string | null;
  aiError: string | null;
}
interface Recommendation extends EntityBase {
  reportId: Id | null;
  title: string; problem: string;
  evidence: Evidence[];
  rationale: string; expectedBenefit: string;
  impact: 'low' | 'medium' | 'high'; difficulty: 'low' | 'medium' | 'high';
  proposedOperations: unknown[];      // mesmas ops da IA, validadas
  status: 'pending' | 'approved' | 'rejected' | 'applied' | 'expired';
  decidedAt: number | null; appliedAt: number | null;
  outcome: string | null; outcomeMeasuredAt: number | null;
}
```

### 3.13 Tipos derivados e de apoio

```ts
type EntityType =
  | 'area' | 'page' | 'block' | 'database' | 'dbRecord'
  | 'task' | 'project' | 'milestone' | 'goal' | 'habit' | 'habitEntry'
  | 'event' | 'financeAccount' | 'financeCategory' | 'transaction' | 'budget'
  | 'studySubject' | 'studySession' | 'focusSession'
  | 'file' | 'folder' | 'collection' | 'mediaItem'
  | 'tag' | 'lifeEvent' | 'template' | 'automation' | 'report' | 'recommendation';

type PropertyValue =
  | { kind: 'text'; value: string }
  | { kind: 'number'; value: number | null }
  | { kind: 'select'; optionId: Id | null }
  | { kind: 'multiSelect'; optionIds: Id[] }
  | { kind: 'status'; optionId: Id | null }
  | { kind: 'date'; value: TemporalValue | null }
  | { kind: 'person'; actorIds: string[] }
  | { kind: 'checkbox'; value: boolean }
  | { kind: 'url'; value: string | null }
  | { kind: 'file'; fileIds: Id[] }
  | { kind: 'relation'; recordIds: Id[] };

type FilterOperator =
  | 'is' | 'isNot' | 'contains' | 'notContains' | 'startsWith'
  | 'before' | 'after' | 'onOrBefore' | 'onOrAfter'
  | 'equals' | 'notEquals' | 'gt' | 'lt' | 'gte' | 'lte'
  | 'isEmpty' | 'isNotEmpty';

interface FilterCondition {
  id: Id;
  propertyId: Id;
  operator: FilterOperator;
  value: unknown;                     // validado contra o tipo da propriedade
}

interface FilterGroup {
  id: Id;
  conjunction: 'and' | 'or';
  conditions: (FilterCondition | FilterGroup)[]; // profundidade ≤ 3
}

interface ConditionGroup extends FilterGroup {}     // automações reutilizam o formato

type BlockType =
  | 'paragraph' | 'heading' | 'quote' | 'divider' | 'callout' | 'code' | 'markdown'
  | 'list' | 'listItem' | 'toggle' | 'columns' | 'column'
  | 'image' | 'gallery' | 'file' | 'link' | 'embed' | 'table'
  | 'database' | 'chart' | 'stat' | 'progress' | 'stats'
  | 'task' | 'goal' | 'habit' | 'project'
  | 'financeSummary' | 'studySummary' | 'media' | 'calendar'
  | 'ai' | 'quickCapture';

type BlockData = { type: BlockType; [key: string]: unknown }; // refinado por Zod no registry

interface OperationPreview {
  summary: string;
  affected: EntityRef[];
  diffs: { entityType: EntityType; entityId: Id | null; before: unknown; after: unknown }[];
  consequences: string[];
  destructive: boolean;
}

interface ReportMetrics {
  usage: { moduleId: string; opens: number; minutes: number }[];
  tasks: { open: number; completed: number; overdue: number; medianDelayDays: number | null };
  projects: { active: number; stale: number; completed: number };
  goals: { active: number; achieved: number; atRisk: number };
  habits: { active: number; checkInRate: number | null; paused: number };
  organization: { brokenRefs: number; orphanPages: number; duplicatePairs: number } | null;
  sampleSize: number;
  window: { start: DateOnly; end: DateOnly };
}

interface Evidence {
  metric: string;
  value: number | string;
  window: string;
  sampleSize: number;
  threshold: string;
}

type ViewField = {
  key: string;
  label: string;
  type: PropertyType | 'computed';
  format?: string;
};
```

Observações:
- `BlockData` é validado pelo schema do tipo concreto no registry; o tipo genérico existe só para
  armazenamento e migração.
- `Finding` está definido em `05-ai-adaptive-intelligence.md` e é reutilizado por relatórios e
  recomendações; não é persistido como tabela, e sim dentro de `reports.findings`.
- `Evidence` é o mesmo formato exigido em recomendações e no índice de organização.

### 3.14 Change log

```ts
interface ChangeLogEntry {
  id: Id;
  entityType: EntityType; entityId: Id;
  op: 'create' | 'update' | 'delete' | 'restore';
  rev: number;
  at: number;
  deviceId: string;
  fieldMask: string[];                // nomes de campos alterados, sem conteúdo
}
```

Guarda **metadados** (não valores) por padrão. Retenção 180 dias. Serve para auditoria, diagnóstico e
base de sync futura; não é backup (o backup é o export).

### 3.15 Tabelas de apoio

```ts
interface AutomationQueueItem {
  id: Id;                             // chave de idempotência
  automationId: Id;
  triggerEntityType: EntityType;
  triggerEntityId: Id;
  triggerRev: number;
  actionIndex: number;
  depth: number;
  status: 'pending' | 'running' | 'done' | 'failed' | 'skipped';
  createdAt: number;
  startedAt: number | null;
  attempts: number;
  lastError: string | null;
}

interface ExtensionState {
  id: string;                         // manifest.id
  enabled: boolean;
  config: Record<string, unknown>;    // validado pelo settings schema da extensão
  installedAt: number;
  activatedAt: number | null;
  lastError: string | null;
}

interface OrgIndexSnapshot {
  id: Id;
  computedAt: number;
  score: number;                      // 0..100
  components: { key: string; weight: number; score: number }[];
  sampleSize: number;
  insufficientSample: boolean;
}

interface SearchCacheEntry {
  id: string;                         // 'main' (singleton por índice)
  builtAt: number;
  schemaRev: number;
  documentCount: number;
  serializedIndex: string;            // índice MiniSearch serializado
}

interface TemplatePayload {
  format: 'personal-os.template';
  formatVersion: 1;
  resources: Record<string, unknown[]>;   // chaves = tabelas públicas
  variables: { key: string; label: string; type: 'text' | 'number' | 'date'; required: boolean }[];
}
```

`searchCache` é descartável: se a desserialização falhar ou `schemaRev` divergir, o índice é
reconstruído e a linha substituída. `automationQueue` é durável e sobrevive a reload.

---

## 4. Relações principais

```mermaid
erDiagram
  WORKSPACE ||--o{ AREA : contains
  AREA ||--o{ PAGE : groups
  PAGE ||--o{ PAGE : parent_of
  PAGE ||--o{ BLOCK : contains
  PAGE ||--o{ PAGE_VERSION : snapshots
  PAGE ||--o{ PAGE_PROPERTY : has
  PAGE ||--o| DATABASE : hosts
  DATABASE ||--o{ DB_RECORD : stores
  DB_RECORD ||--o{ RECORD_LINK : links
  AREA ||--o{ TASK : groups
  AREA ||--o{ PROJECT : groups
  PROJECT ||--o{ TASK : contains
  PROJECT ||--o{ MILESTONE : contains
  GOAL ||--o{ PROJECT : aligns
  GOAL ||--o{ TASK : aligns
  HABIT ||--o{ HABIT_ENTRY : logs
  EVENT ||--o{ EVENT_OCCURRENCE : expands
  FINANCE_ACCOUNT ||--o{ TRANSACTION : posts
  FINANCE_CATEGORY ||--o{ TRANSACTION : classifies
  FINANCE_CATEGORY ||--o{ BUDGET : limits
  STUDY_SUBJECT ||--o{ STUDY_SESSION : logs
  FOCUS_SESSION ||--o{ STUDY_SESSION : groups
  FILE_FOLDER ||--o{ FILE_ASSET : contains
  FILE_ASSET ||--o{ FILE_BLOB : stores
  COLLECTION ||--o{ MEDIA_ITEM : contains
  REPORT ||--o{ RECOMMENDATION : yields
  AUTOMATION ||--o{ AUTOMATION_RUN : executes
  ENTITY ||--o{ ENTITY_TAG : tagged
  TAG ||--o{ ENTITY_TAG : labels
  ENTITY ||--o{ ENTITY_LINK : connects
```

Relações transversais (tarefa↔projeto↔meta↔área, evento↔entidade) usam **IDs**, nunca cópias.
`entityLinks` é usado para grafo/backlinks e para relações livres; relações estruturais (ex.:
`task.projectId`) têm coluna própria e índice.

---

## 5. Índices e schema Dexie (v1)

```ts
db.version(1).stores({
  workspaces: 'id',
  areas: 'id, orderIndex, archivedAt, name',

  pages: 'id, areaId, parentPageId, kind, orderIndex, isFavorite, isPinned, archivedAt, updatedAt, [areaId+orderIndex], [parentPageId+orderIndex], [kind+updatedAt]',
  pageProps: 'id, pageId, key, &[pageId+key]',
  blocks: 'id, pageId, parentBlockId, type, [pageId+orderIndex], [parentBlockId+orderIndex]',
  pageVersions: 'id, pageId, createdAt, [pageId+createdAt]',

  databases: 'id, areaId, pageId, archivedAt, updatedAt',
  dbRecords: 'id, databaseId, archivedAt, orderIndex, [databaseId+archivedAt], [databaseId+orderIndex]',
  recordLinks: 'id, sourceRecordId, targetRecordId, propertyId, [sourceRecordId+propertyId], [targetRecordId+propertyId]',

  tasks: 'id, status, priority, projectId, areaId, goalId, parentTaskId, dueDateKey, completedAt, updatedAt, [status+dueDateKey], [projectId+status], [areaId+status], [goalId+status]',
  projects: 'id, status, areaId, goalId, dueDateKey, updatedAt, [areaId+status]',
  projectMilestones: 'id, projectId, dueDateKey, [projectId+orderIndex]',
  goals: 'id, status, areaId, dueDateKey, [areaId+status]',

  habits: 'id, areaId, archivedAt',
  habitEntries: 'id, habitId, dateKey, &[habitId+dateKey]',

  events: 'id, startAt, endAt, startDateKey, areaId, updatedAt, [startAt+endAt]',
  eventOccurrences: 'id, eventId, startAt, dateKey, [startAt+endAt], [dateKey+startAt]',

  financeAccounts: 'id, archivedAt',
  financeCategories: 'id, kind, parentId',
  financeTransactions: 'id, accountId, categoryId, kind, dateKey, transferGroupId, [accountId+dateKey], [categoryId+dateKey], [kind+dateKey]',
  budgets: 'id, categoryId, monthKey, &[categoryId+monthKey]',

  studySubjects: 'id, areaId, archivedAt',
  studySessions: 'id, subjectId, startAt, [subjectId+startAt]',
  focusSessions: 'id, mode, startedAt, taskId, studySessionId',

  tags: 'id, &name',
  entityTags: 'id, tagId, [entityType+entityId], [entityType+tagId]',
  entityLinks: 'id, fromType, fromId, toType, toId, [fromType+fromId], [toType+toId]',

  files: 'id, folderId, mime, createdAt, checksum',
  fileBlobs: 'id',
  fileFolders: 'id, parentId, orderIndex',

  collections: 'id, kind',
  mediaItems: 'id, type, collectionId, favorite, title',

  templates: 'id, category, isOfficial, createdAt',
  automations: 'id, enabled, updatedAt',
  automationRuns: 'id, automationId, startedAt, status, [automationId+startedAt]',
  automationQueue: 'id, createdAt, status, [status+createdAt]',
  notifications: 'id, category, createdAt, readAt, &dedupeKey, [readAt+createdAt]',

  settings: 'key',
  usageEvents: 'id, type, at, [type+at], [at+type]',
  usageRollups: 'id, dateKey, type, [dateKey+type]',

  aiConversations: 'id, createdAt, updatedAt',
  aiMessages: 'id, conversationId, createdAt, [conversationId+createdAt]',
  aiOperations: 'id, status, createdAt, conversationId, [status+createdAt]',
  aiMemory: 'id, kind, status, key',
  reports: 'id, status, generatedAt, &periodId',
  recommendations: 'id, reportId, status, createdAt, [status+createdAt]',
  orgIndexSnapshots: 'id, computedAt',

  lifeEvents: 'id, dateKey, kind',
  extensions: 'id, state',
  changeLog: 'id, entityType, entityId, at, [entityType+entityId]',
  searchCache: 'id, builtAt'
});
```

Notas:
- `&` marca índice único. `notification.dedupeKey` único é o mecanismo de idempotência de avisos.
- `[a+b]` são índices compostos suportados pelo Dexie.
- Campos booleanos (`isFavorite`) são indexados como `0/1` internamente; consultas usam o índice.
- `searchCache` é opcional; se ausente, o índice é reconstruído no worker.

---

## 6. Política de exclusão / lixeira

| Operação | Comportamento | Cascata |
|---|---|---|
| Excluir página | `deletedAt` na página | Filhos ocultos por ancestral; nenhum `deletedAt` em cascata |
| Excluir área | Exige escolher área destino ou arquivar | Nunca apaga páginas |
| Excluir projeto | Tarefas são desvinculadas (`projectId=null`) com aviso | Nunca apaga tarefas |
| Excluir database | Database + registros marcados | Blobs não são apagados |
| Excluir arquivo | `deletedAt` + blob mantido por 30 dias | Purga somente se sem referências |
| Excluir meta/hábito | Soft delete; histórico preservado | Entries preservadas |
| Restaurar | `deletedAt=null`; se pai excluído, restaura ancestral ou coloca na raiz | — |

Purga física: apenas por comando explícito "Esvaziar lixeira" + rotina de blobs órfãos, com
confirmação digitada. Retenção padrão de 30 dias é configurável.

---

## 7. Invariantes e verificação de integridade

1. Todo `pageId` de bloco existe e não está excluído.
2. `orderIndex` único entre irmãos.
3. `parentBlockId` e `parentPageId` não formam ciclos.
4. `task.projectId`, `goalId`, `areaId` apontam para entidades existentes (ou são `null`).
5. `habitEntries` únicos por `(habitId, dateKey)`.
6. Transferências financeiras têm exatamente duas pernas com o mesmo `transferGroupId`.
7. `eventOccurrences` nunca sobrevivem a mudança de regra sem invalidação.
8. `recordLinks` refletem exatamente as relações declaradas em `dbRecords.values`.
9. `notification.dedupeKey` único.
10. `reports.periodId` único.

Verificação:
- **Em escrita:** Zod + regras no repositório + transação.
- **Periódica:** `integrityScan()` (worker) no boot a cada 24h e antes de exportar; gera relatório
  com correções seguras (recriar índices reversos, remover ocorrências órfãs) e lista itens que
  exigem decisão do usuário (nunca corrige silenciosamente dados de conteúdo).

---

## 8. Estratégia de migração de dados

- Schema Dexie versionado; cada versão tem `upgrade` puro e idempotente.
- Antes de migrar: snapshot lógico (export JSON comprimido das tabelas afetadas) salvo em
  `fileBlobs`/download temporário; se a migração falhar, abre em modo somente leitura com opção de
  restaurar.
- Migrações de **conteúdo** (blocos, templates, relatórios) usam `dataVersion` + funções
  `migrateBlockVnToVn1`; desconhecido → preservar e sinalizar.
- Testes obrigatórios com fixtures de cada versão anterior (ver 08-testing-quality.md).
