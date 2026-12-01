# 04 — Editor, Databases, Busca, Templates e Extensões

## 1. Editor de blocos

### 1.1 Modelo de edição

- Cada página é uma árvore de blocos (profundidade máx. 6) com ordem fracionária.
- Texto rico é limitado a **inline marks** dentro de blocos de texto: `bold`, `italic`,
  `strikethrough`, `code`, `link`. Não há HTML arbitrário persistido.
- O modelo canônico do texto é uma string Markdown restrita + um mapa de marks? **Decisão:** armazenar
  `richText` como array de spans (`{ text, marks[] }`) — determinístico, sem HTML, fácil de migrar e
  renderizar com React (sem `innerHTML`). Markdown é um formato de import/export, não o armazenamento.
- `contentEditable` é usado **apenas** dentro de um bloco de texto, com `beforeinput` controlado e
  normalização no `blur`/commit. Nunca se edita a árvore inteira como um documento contentEditable.

```ts
type RichText = { spans: { text: string; marks?: InlineMark[] }[] };
type InlineMark =
  | { type: 'bold' } | { type: 'italic' } | { type: 'strike' }
  | { type: 'code' } | { type: 'link'; href: string };
```

### 1.2 Catálogo de tipos (v1 → v1.1)

| Tipo | Container | Dados principais |
|---|---|---|
| `paragraph` | — | `text: RichText` |
| `heading` | — | `level: 1\|2\|3`, `text` |
| `quote` | — | `text`, `attribution?` |
| `divider` | — | — |
| `callout` | sim | `tone: info\|success\|warning\|danger\|neutral`, `icon?`, filhos |
| `code` | — | `language`, `code: string`, `wrap` |
| `markdown` | — | `source: string` (renderizado sanitizado; somente leitura até "editar") |
| `list` | sim | `ordered: boolean`, `checked?: boolean` (checklist), filhos `listItem` |
| `listItem` | sim | `text`, `checked?` |
| `toggle` | sim | `title`, `open`, filhos |
| `columns` | sim | `widths: number[]`, filhos `column` |
| `column` | sim | filhos |
| `image` | — | `fileId`, `alt`, `caption?`, `width?` |
| `gallery` | — | `fileIds[]`, `layout: grid\|carousel` |
| `file` | — | `fileId`, `label?` |
| `link` | — | `url`, `title?`, `description?`, `favicon?` |
| `embed` | — | `provider` (allowlist), `url`, `title` (sem iframe arbitrário) |
| `table` | — | `rows: RichText[][]`, `header: boolean` (tabela estática, ≠ database) |
| `database` | — | `databaseId`, `viewId?`, `height?` |
| `chart` | — | `source` (moduleView/databaseView), `kind: bar\|line\|donut`, `config` |
| `stat` | — | `source`, `metric`, `label`, `format` |
| `progress` | — | `source` ou `manualValue`, `label` |
| `task` | — | `taskId` (referência, não cópia) |
| `goal` | — | `goalId` |
| `habit` | — | `habitId` |
| `project` | — | `projectId` |
| `financeSummary` | — | `period`, `accountIds?` |
| `studySummary` | — | `subjectIds?`, `period` |
| `media` | — | `mediaItemId` ou `collectionId` |
| `stats` | — | `metricRefs[]` |
| `ai` | — | `promptPreset?`, `lastOperationId?` (a IA só age com aprovação) |
| `quickCapture` | — | `placeholder?` |
| `calendar` | — | `view: day\|week\|month`, `filters?` |

Blocos `unknown`/`unsupported` preservam `data.__raw` e exibem aviso com opção de exportar o JSON.

### 1.3 Interações e atalhos

| Ação | Atalho |
|---|---|
| Command palette | `Ctrl/Cmd+K` |
| Menu de inserção no bloco | `/` no início do texto vazio |
| Salvar (flush) | `Ctrl/Cmd+S` (previne o browser) |
| Desfazer/refazer | `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z` |
| Duplicar bloco | `Ctrl/Cmd+D` |
| Mover bloco | `Alt+↑/↓` (com foco no handle) |
| Converter tipo | `Ctrl/Cmd+Alt+1..3` (heading), `Ctrl/Cmd+Shift+7/8/9` (listas) |
| Marcar checklist | `Ctrl/Cmd+Enter` |
| Link para página | `[[` abre seletor |
| Fechar overlay | `Esc` |
| Navegar menus | setas + `Enter`, `Home/End`, type-ahead |

Drag and drop com **dnd-kit** (acessível por teclado: sensor de teclado + anúncios ARIA). O handle é
um botão real com `aria-label`; a ordem é anunciada após soltar.

### 1.4 Menu de inserção e comandos

- Registry de comandos por contexto (global, editor, database, calendário, módulo).
- Cada comando declara: id, título, ícone, atalho, `isAvailable(ctx)`, `run(ctx)`, `confirm?`.
- Comandos destrutivos exigem confirmação; comandos assíncronos mostram progresso e erro.
- A paleta mostra seções (Abrir, Criar, Navegar, Ações, IA) e busca com fuzzy matching.

### 1.5 Undo/redo e integridade

- Pilha local de comandos inversos por sessão de página (máx. 200).
- Snapshots automáticos em `pageVersions` (2 min de edição contínua ou 50 operações).
- Colar conteúdo externo: normalização para spans, limite de 100 KB, remoção de estilos/HTML,
  imagens coladas viram `file` somente após confirmação de tamanho.
- Conteúdo inválido no carregamento: bloco isolado vai para estado "recuperável" com o JSON original;
  a página continua editável.
- Nunca se renderiza HTML não sanitizado. Markdown usa `marked` + `DOMPurify` com allowlist estrita.

### 1.6 Desempenho do editor

- Virtualização por bloco quando `blockCount > 150` (`@tanstack/react-virtual`).
- Atualização de texto local (estado do componente) e commit no debounce; o banco não é escrito por
  tecla.
- Inserção/remoção não recalcula a lista inteira: `orderIndex` fracionário + atualização localizada.
- Meta: tecla → paint < 16 ms em página de 1.000 blocos; abrir página < 150 ms p95 local.

## 2. Engine de databases

### 2.1 Propriedades

| Tipo | Configuração | Validação |
|---|---|---|
| `text` | — | string ≤ 10k |
| `number` | precisão, unidade, min/max | número finito |
| `select` | opções (id, nome, cor) | opção existente |
| `multiSelect` | opções | subset existente |
| `status` | grupos + opções | opção existente |
| `date` | incluir hora? | `TemporalValue` válido |
| `person` | atores disponíveis | ids de ator conhecidos |
| `checkbox` | — | boolean |
| `url` | — | URL http(s), comprimento |
| `file` | tipos permitidos | ids de arquivo existentes |
| `relation` | database alvo, permitir múltiplos | ids existentes no alvo |
| `formula` | expressão | AST válido, sem ciclos |
| `rollup` | relação + propriedade alvo + agregação | relação válida |
| `createdTime` / `updatedTime` | — | somente leitura |

### 2.2 Consulta, filtros e ordenação

- Filtros em árvore AND/OR (profundidade ≤ 3) com operadores por tipo (`is`, `isNot`, `contains`,
  `before`, `after`, `isEmpty`, `isNotEmpty`, `equals`, `gt`, `lt`).
- Ordenação múltipla com desempate estável por `orderIndex`/`id`.
- Agrupamento por select/status/data (dia/mês)/checkbox; grupos vazios opcionais.
- Paginação por cursor (`orderIndex` + `id`) em 50 registros; a UI virtualiza.
- Consultas sempre por índice (`databaseId`, `archivedAt`, `orderIndex`); nunca varredura global.
- Agregações (somas/contagens) executadas em query dedicada, não em memória sobre todos os registros.

### 2.3 Fórmulas

```
// sintaxe
prop("Valor") * 2
if(prop("Status") = "Done", 1, 0)
dateDiff(prop("Fim"), prop("Início"), "days")
round(prop("Horas") / 60, 1)
```

- Parser próprio (lexer + AST tipado); sem `eval`, sem acesso a globais, sem funções do usuário.
- Funções allowlisted: `if, and, or, not, concat, upper, lower, trim, length, contains, startsWith,
  round, floor, ceil, abs, min, max, sum, avg, dateAdd, dateDiff, formatDate, now, empty, toNumber,
  toString`.
- Type checking em tempo de compilação; erro vira valor `#ERROR(código)` na célula, sem quebrar a view.
- Limite de 10k passos por avaliação, profundidade de AST 32, detecção de ciclo entre fórmulas.
- Memoização por `(recordId, rev, formulaHash)`; invalidação em mudança de registro/propriedade.

### 2.4 Rollups

- Definidos sobre uma propriedade `relation`; agregações: `count`, `sum`, `avg`, `min`, `max`,
  `percentChecked`, `earliestDate`, `latestDate`.
- Calculados na leitura com consulta indexada em `recordLinks`; cache LRU por `(rollupId, recordRev)`.
- Relação sem alvo → `0`/`null` explícito, nunca erro de renderização.

### 2.5 Visualizações

Todas compartilham os mesmos registros; apenas configuração muda.

| View | Configuração específica |
|---|---|
| Tabela | largura de colunas, congelar primeira, densidade |
| Lista | propriedades visíveis, agrupamento, capa |
| Kanban | `groupBy` (status/select), limite por coluna, ordenação |
| Calendário | propriedade de data, modo mês/semana |
| Galeria | propriedade de capa, tamanho de card |
| Timeline | início/fim, escala, zoom |

Salvar view = atualizar `databases.views` (transação). Criar view = clone de configuração, sem tocar
em registros. Propriedades ocultas são por view.

### 2.6 Edição de registros e concorrência

- Célula entra em edição local; commit no `blur`/`Enter`; update otimista com rollback em erro.
- Mudança de tipo de propriedade é migração explícita: mostra prévia, conta conversões e valores que
  serão perdidos; exige confirmação.
- Excluir propriedade move valores para "arquivo morto" no registro (`__archivedValues`) por 30 dias,
  permitindo restauração.

## 3. Busca global

- Índice **MiniSearch** construído e consultado em Web Worker.
- Documentos indexados: páginas (título, descrição, texto dos blocos), tarefas, projetos, metas,
  hábitos, databases (nome + registros por campos text), arquivos (nome), mídia, eventos, timeline.
- Campos com pesos: título (3), tags (2), corpo (1); prefixo e fuzzy leve.
- Atualização incremental por domain events (debounce 2 s), reconstrução completa no boot se o cache
  estiver velho (`schemaRev`, contagem ou idade > 24 h).
- Busca: debounce 150 ms, mínimo 2 caracteres, limite 50, destaque de termos, filtros por tipo/área.
- Resultado sempre navegável por teclado; sem resultados → sugestões (criar página, capturar).
- Privacidade: índice é local; nunca sai do dispositivo.

## 4. Templates

### 4.1 Formato `personal-os.template/v1`

```jsonc
{
  "format": "personal-os.template",
  "formatVersion": 1,
  "id": "tpl_study_weekly",
  "name": "Rotina de estudos semanal",
  "description": "…",
  "category": "studies",
  "appVersion": "1.0.0",
  "createdAt": "2026-11-30T…",
  "resources": {
    "areas": [], "pages": [], "pageProps": [], "blocks": [],
    "databases": [], "dbRecords": [], "views": [],
    "goals": [], "habits": [], "templates": []
  },
  "variables": [ { "key": "courseName", "label": "Curso", "type": "text", "required": true } ],
  "checksum": "sha256-…"
}
```

- IDs internos são locais ao template; a aplicação faz **remap** para UUIDs novos, preservando
  referências internas via `refMap`.
- Variáveis substituem placeholders `{{courseName}}` em títulos/textos.
- Formato independente do schema Dexie: só entidades públicas e campos estáveis.

### 4.2 Aplicação

```
validar (Zod + checksum + versão)
 → resolver variáveis
 → remap de IDs
 → prévia: o que será criado, onde, quantos itens, conflitos
 → transação única (cria tudo ou nada)
 → registrar IDs criados (permite "desfazer criação" = soft delete em bloco)
 → navegar para o resultado
```

- Nunca sobrescreve: se houver colisão de nome, sufixa ("(2)").
- Templates que criam múltiplos elementos **sempre** mostram prévia (requisito).
- Aplicar template dentro de página existente insere blocos no final, com opção "substituir conteúdo"
  apenas após confirmação explícita.
- Exportar template = mesmo envelope, sem dados pessoais além dos placeholders.

## 5. Extensões internas

### 5.1 Manifesto

```ts
interface ExtensionManifest {
  id: string;                      // 'core.finance'
  name: string;
  version: string;                 // semver
  description: string;
  engines: { personalOS: string }; // range semver
  dependencies: { id: string; range: string }[];
  permissions: Permission[];       // declaradas, aplicadas em runtime
  contributes: {
    commands?: CommandContribution[];
    blockTypes?: string[];
    moduleViews?: ModuleViewContribution[];
    dashboardWidgets?: WidgetContribution[];
    settings?: SettingSchema[];
    routes?: RouteContribution[];
  };
  lifecycle: { onInstall?: string; onActivate?: string; onDeactivate?: string };
}
```

Permissões (exemplos): `entities:read:pages`, `entities:write:tasks`, `finance:read`,
`notifications:write`, `ai:invoke`, `commands:register`, `blocks:register`.

### 5.2 Regras

- Registro **estático** compilado no bundle. Sem download, sem `eval`, sem iframe de terceiros.
- Permissões verificadas no *port*, não na UI; negar acesso lança `PERMISSION_DENIED`.
- Extensão com erro na ativação é desativada e isolada; o app continua funcional.
- Dependências resolvidas por ordem topológica; ciclo → recusa a ativação com mensagem clara.
- Estado e configurações persistidos em `extensions`.
- Desativar remove contribuições (comandos, widgets), mas **não** apaga dados do usuário.

## 6. Automações

### 6.1 Modelo

```ts
type AutomationTrigger =
  | { type: 'entity.created' | 'entity.updated' | 'entity.completed'; entity: EntityType }
  | { type: 'inbox.captured' }
  | { type: 'schedule.local'; at: string /* HH:mm */; weekdays: number[] }
  | { type: 'report.generated' };

type AutomationAction =
  | { type: 'task.create'; args: {...} }
  | { type: 'record.update'; args: {...} }
  | { type: 'entity.tag'; args: {...} }
  | { type: 'notification.create'; args: {...} }
  | { type: 'project.recalc' }
  | { type: 'ai.suggest'; args: {...} };  // sempre gera proposta, nunca aplica
```

Condições: comparadores de campo (`=`, `≠`, `>`, `<`, `contains`, `isEmpty`) combinados com AND/OR.

### 6.2 Execução e segurança

- Eventos são enfileirados em `automationQueue` **após** o commit; processados em microtask/loop
  controlado, nunca dentro da transação de origem.
- Limites: profundidade máx. 5 (encadeamento), 20 ações por execução, 60 execuções/hora por automação,
  timeout de 2 s por ação, 10 s por execução.
- Idempotência: chave `(automationId, triggerEntityId, triggerRev, actionIndex)` evita repetição.
- Loop: ação que dispara o mesmo gatilho incrementa profundidade; ao exceder, para e registra
  `limit-reached`.
- Falha: 3 falhas consecutivas → automação desativada + notificação com link para o log.
- `ai.suggest` só cria `AiOperation` pendente; aplicação exige aprovação (mesmo pipeline da seção 05).
- "Testar" executa em modo dry-run, mostrando o que mudaria sem escrever.

## 7. Mapa de conhecimento

- Nós: páginas/notas, projetos, áreas, databases, referências, mídia.
- Arestas: hierarquia, `entityLinks`, relações de database, tags compartilhadas (opcional).
- Layout de força (`d3-force`, apenas o pacote de força) em Web Worker; render em canvas.
- Limites: 2.000 nós por padrão; acima, agrupar por área e exigir filtro. Aviso explícito.
- Interações: zoom/pan, busca, filtro por tipo/área, clique abre entidade, destaque de vizinhos,
  painel lateral com relações.
- Alternativa acessível: lista de nós/arestas navegável por teclado (o mapa não é o único caminho).
- O grafo é analítico (encontrar conexões e órfãos), não decorativo: modo "isolados" e
  "sem links de entrada" são filtros de primeira classe.

## 8. Gráficos e indicadores

- SVG próprio, tokens do design system, sem biblioteca de charts.
- Tipos: barra, linha, área, donut, sparkline, progresso.
- Fonte de dados: `ModuleView` ou view de database; configuração versionada no bloco/widget.
- Acessibilidade: `<figure>` com título, resumo textual e tabela de dados alternativa (visualmente
  oculta quando apropriado). Nunca cor como único canal.
