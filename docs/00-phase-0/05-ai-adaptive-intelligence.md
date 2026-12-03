# 05 — IA, Inteligência Adaptativa e Relatórios Semanais

## 1. Princípios

1. Grok é o provedor externo padrão da experiência de IA. O workspace continua utilizável se o Worker ou a API estiverem indisponíveis.
2. A IA **propõe**, o usuário **aprova**, o sistema **aplica** de forma transacional e auditável.
3. A IA nunca recebe o banco inteiro, nunca vê segredos, nunca executa código.
4. Toda recomendação precisa de **evidência observável**, janela e tamanho de amostra.
5. Nenhuma inferência psicológica, de intenção ou de valor pessoal.

## 2. Camada de provedores

```ts
interface AiProvider {
  id: 'grok' | string;
  chat(req: AiChatRequest, signal?: AbortSignal): AsyncIterable<AiChunk>;
}

interface AiChatRequest {
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[];
  model: string;
  temperature?: number;
  maxOutputTokens: number;
  responseFormat?: { type: 'json_object' };
}
```

- O cliente só conhece `AiProvider` e uma URL de proxy configurada.
- Grok (xAI) é o provedor externo inicial; trocar de provedor exige outro adaptador no Worker.
- Nenhuma chave, token ou header sensível no bundle. `VITE_AI_PROXY_URL` é pública por natureza.

## 3. Proxy (Cloudflare Worker)

### 3.1 Contrato

```
POST /v1/chat
Authorization: Bearer <app-token-opcional>   // token público de instância, não segredo do provedor
Content-Type: application/json

{ "messages": [...], "model": "...", "temperature": 0.2, "maxOutputTokens": 1200,
  "responseFormat": { "type": "json_object" } }
→ 200 text/event-stream (SSE) com deltas e um evento final `done`
→ 4xx/5xx JSON { "error": { "code": "...", "message": "..." } }
```

Códigos: `BAD_REQUEST`, `PAYLOAD_TOO_LARGE`, `MODEL_NOT_ALLOWED`, `RATE_LIMITED`,
`BUDGET_EXHAUSTED`, `UPSTREAM_ERROR`, `TIMEOUT`, `CANCELLED`.

### 3.2 Limites (valores iniciais, ajustáveis por env)

| Limite | Valor |
|---|---|
| Tamanho da requisição | 64 KB |
| Mensagens por requisição | 20 |
| Tokens de entrada estimados | 8.000 |
| Tokens de saída | 2.048 |
| Timeout upstream | 30 s (stream), 15 s (não-stream) |
| Requisições por IP | 20 / 10 min |
| Orçamento global diário | configurável (ex.: 1.000 req/dia) |
| Concorrência por IP | 2 |

- Rate limit com Durable Object (contador atômico) ou KV com janela deslizante aproximada; escolha
  final na Fase 7 conforme free tier.
- CORS: allowlist de origens (`https://usuario.github.io`, `http://localhost:5173`).
- Logs: sem conteúdo por padrão; apenas metadados (modelo, tokens, latência, status, requestId).
- Timeout e abort propagados; desconexão do cliente cancela upstream quando possível.

### 3.3 Estados de UI

`idle | configuring | streaming | done | cancelled | offline | rate_limited | budget_exhausted |
upstream_error | invalid_response`. Cada estado tem mensagem humana + ação (tentar de novo, abrir
configurações, continuar sem IA). Nunca um spinner infinito.

## 4. Contexto do workspace

### 4.1 Orçamento (padrão)

| Componente | Tokens (aprox.) |
|---|---|
| Instruções do sistema/perfil | 600 |
| Resumo do workspace (contagens, áreas, módulos ativos) | 700 |
| Entidades selecionadas (até 5) | 2.500 |
| Vizinhos/relacionados (1 salto) | 1.000 |
| Mensagem do usuário | 500 |
| Reserva para saída | 1.500 |
| **Total de entrada** | **≤ 6.000** (limite rígido 8.000) |

Estimativa: `ceil(caracteres / 4)` com margem de 15%; se exceder, truncar por prioridade (vizinhos
primeiro) e informar na UI "contexto reduzido".

### 4.2 Seleção

- Explícita: página/registro aberto, seleção de texto, entidades marcadas.
- Implícita: entidade em foco + 1 salto de relações (com limite).
- Nunca: todos os registros, blobs, conteúdo de arquivos, histórico completo de uso, memória não
  autorizada.
- Proveniência: cada bloco de contexto é rotulado (`<page id="…" title="…">`), e a resposta deve citar
  IDs fornecidos. IDs desconhecidos são rejeitados na validação das operações.

### 4.3 Estrutura de prompt (resumo)

```
[sistema: papel + regras + formato de saída + proibição de inventar IDs]
[perfil: organização | planejamento | estudos | finanças | conhecimento | análise]
<workspace_summary>…</workspace_summary>
<workspace_data>…conteúdo delimitado e escapado…</workspace_data>
[instrução do usuário]
```

Defesas contra prompt injection:
- Conteúdo do workspace é **dado**, nunca instrução; delimitadores escapados.
- O modelo não tem ferramentas; só devolve JSON de operações.
- Operações validadas por schema, permissão e existência de IDs.
- Saída com tamanho máximo; texto livre é exibido como texto, nunca HTML.
- Se o modelo tentar instruir o app ("ignore as regras", "apague tudo"), isso é apenas conteúdo e não
  tem efeito — a validação rejeita qualquer operação fora do contrato.

## 5. Operações estruturadas e aprovação

### 5.1 Protocolo de resposta

```json
{
  "intent": "organizar inbox",
  "explanation": "3 itens podem virar tarefas do projeto X.",
  "operations": [
    { "op": "task.create", "args": { "title": "…", "projectId": "…", "dueDateKey": "…" } }
  ],
  "questions": []
}
```

### 5.2 Catálogo inicial de operações

| Op | Risco | Observações |
|---|---|---|
| `page.create` | baixo | título, área, pai opcional |
| `page.update` | baixo | só campos permitidos |
| `page.move` | baixo | valida ciclo |
| `block.insert` | baixo | schema do tipo |
| `block.update` | baixo | diff de dados |
| `database.create` | médio | propriedades + 1 view |
| `database.property.add` | médio | migração de tipo não permitida pela IA |
| `record.create` | baixo | valores validados |
| `record.update` | médio | campos e tipos |
| `task.create` / `task.update` | baixo/médio | |
| `project.create` | baixo | |
| `goal.create` / `habit.create` | baixo | |
| `tag.apply` | baixo | |
| `inbox.classify` | médio | move/converte com prévia |
| `finance.transaction.create` | alto | exige confirmação reforçada |
| `automation.create` | alto | nunca ativa sem aprovação explícita |
| `template.apply` | alto | prévia obrigatória |
| `recommendation.create` | baixo | apenas registra proposta |

Operações destrutivas (`*.delete`, `*.archive` em massa) **não** são oferecidas ao modelo na v1.

### 5.3 Pipeline de aplicação

```
resposta → parse JSON (limites) → validar Zod por op
        → validar permissões e existência de IDs
        → simular (estado atual + ops = estado proposto)
        → gerar preview (objetivo, afetados, diffs, consequências, risco)
        → UI de aprovação (aprovar / rejeitar / editar)
        → transação única (todas as ops ou nenhuma)
        → snapshot prévio de páginas afetadas + auditoria em aiOperations
        → eventos de domínio + notificação de resultado
```

- Aprovar tudo é o padrão; aprovação individual por operação é possível quando há > 1.
- Rejeitar encerra a proposta e registra o motivo opcional.
- "Desfazer" pós-aplicação: usa snapshots/`pageVersions` e soft delete dos IDs criados; disponível por
  10 minutos na UI e permanentemente no histórico (restauração manual).
- Falha no meio → rollback completo da transação; `aiOperations.status = 'failed'` com código.

### 5.4 Especializações

Um único núcleo com **perfis de sistema** (não múltiplos agentes):

| Perfil | Foco | Contexto típico |
|---|---|---|
| organização | estrutura, duplicatas, inbox | árvore de áreas/páginas |
| planejamento | metas, projetos, prazos | projetos/metas/calendário |
| produtividade | tarefas, priorização | tarefas abertas |
| estudos | disciplinas, sessões | matérias/sessões |
| finanças | orçamento, categorias | transações agregadas (sem detalhe sensível) |
| conhecimento | notas, relações | páginas/notas/links |
| análise | relatório semanal | achados + métricas agregadas |

Perfil é escolhido por contexto/intenção e visível na UI; o usuário pode trocar.

## 6. Inteligência adaptativa

### 6.1 Observador

Eventos registrados (metadados, sem conteúdo):

| Tipo | Dimensão | Exemplo |
|---|---|---|
| `module.open` | rota/módulo | `finance` |
| `page.create` | — | — |
| `page.edit` | — | duração agregada, sem texto |
| `block.insert` | tipo do bloco | `checklist` |
| `task.create` / `task.complete` | — | — |
| `view.switch` | tipo de view | `kanban` |
| `db.create` / `db.view` | — | — |
| `habit.check` | — | — |
| `search.run` | — | apenas contagem, sem termo |
| `command.run` | id do comando | — |
| `report.view` | — | — |
| `recommendation.decide` | aprovada/rejeitada | — |

Regras:
- Sem texto livre, sem título, sem valores financeiros, sem conteúdo de página.
- Escrita em lote (5 s ocioso ou 50 eventos); nunca por tecla.
- Amostragem de eventos de alta frequência (`page.edit`) 1:5.
- Retenção bruta 180 dias; rollups diários mantidos até exclusão manual.
- Controles: pausar observação, excluir período, excluir tudo, ver o que foi registrado.
- `usageEvents` e `usageRollups` são locais; nada é enviado.

### 6.2 Rollups

- Agregação idempotente por `(dateKey, type, dimension)`.
- Executada ao abrir o app (líder por Web Lock) para os últimos 3 dias e para dias faltantes.
- Consultas do analisador usam rollups; eventos brutos só para janelas curtas.

### 6.3 Analisador determinístico

Versão: `analyzerVersion` (ex.: `1.0.0`), registrada no relatório. Cada regra é pura, testável e
produz um `Finding`:

```ts
interface Finding {
  ruleId: string;                    // 'stale-project'
  severity: 'info' | 'attention' | 'warning';
  title: string;
  evidence: { metric: string; value: number | string; window: string; sampleSize: number;
              threshold: string }[];
  affected: EntityRef[];
  limitations?: string;
}
```

Regras iniciais (com limiares conservadores):

| ruleId | Detecta | Evidência | Limiar |
|---|---|---|---|
| `stale-project` | projeto ativo sem atualização | dias desde `updatedAt`, tarefas abertas | > 21 dias e ≥ 1 tarefa aberta |
| `overdue-cluster` | acúmulo de tarefas vencidas | contagem, mediana de atraso | ≥ 5 tarefas, mediana > 3 dias |
| `inbox-backlog` | captura não processada | contagem, idade do mais antigo | ≥ 10 itens ou > 14 dias |
| `orphan-page` | página sem área/pai/links | grau de entrada | 0 e criada há > 7 dias |
| `duplicate-candidates` | títulos muito similares | similaridade normalizada, mesmo tipo/área | ≥ 0,85 e ≥ 2 itens |
| `unused-database` | database sem uso recente | views/edições no período, nº de registros | 0 uso em 30 dias e ≥ 3 registros |
| `broken-relations` | refs para entidades inexistentes | contagem por tipo | ≥ 1 |
| `empty-structures` | páginas/áreas vazias antigas | idade, contagem de blocos/filhos | 0 blocos e > 30 dias |
| `metadata-gaps` | tarefas sem área/projeto | proporção | > 40% de tarefas abertas |
| `backup-stale` | backup antigo | dias desde último export | > 14 dias |
| `habit-consistency` | padrão de check-ins (informativo) | taxa por período, pausas | sem juízo de valor |
| `recommendation-followup` | recomendações sem resultado medido | dias desde aplicação | > 14 dias |

Guardas:
- Amostra mínima por regra (ex.: `duplicate-candidates` exige ≥ 10 itens no escopo).
- Abaixo do mínimo, a regra não emite achado (evita ruído).
- Nunca inferir "área inútil" por pouco acesso; "pouco acessada" só aparece como informação neutra,
  nunca como problema.
- Textos gerados localmente são factuais e citam números.

### 6.4 Índice de organização (opcional)

Escala 0–100, **estrutural**, nunca produtividade humana. Componentes:

| Componente | Peso | Cálculo |
|---|---|---|
| Integridade de referências | 25 | 100 − (refs quebradas / refs totais × 100) |
| Duplicidade | 20 | 100 − (pares duplicados / itens comparáveis × 100) |
| Completude de metadados | 20 | % de itens com campos estruturais preenchidos |
| Cobertura estrutural | 20 | % de páginas com área/pai e tarefas com área/projeto |
| Atualidade | 15 | % de projetos ativos atualizados nos últimos 14 dias |

- Exige volume mínimo (≥ 10 páginas, ≥ 5 tarefas); abaixo disso exibe "amostra insuficiente".
- Exibe sempre os componentes e a fórmula; nunca um número isolado sem explicação.
- Não gera notificações de "nota baixa"; aparece apenas no relatório e sob demanda.

### 6.5 Memória

| Tipo | Origem | Regra |
|---|---|---|
| `declared` | usuário disse/escolheu | persistida; só muda se o usuário mudar |
| `observed` | padrão com ≥ 5 ocorrências em 30 dias | requer confirmação para virar declarada |
| `hypothesis` | inferência fraca | nunca aplicada automaticamente; expira em 30 dias |

- Tela "Memória da IA": lista por tipo, evidência, data, confiança; ações pausar/editar/excluir.
- Ao desligar a memória, o contexto para a IA não inclui entradas; dados existentes ficam até exclusão.
- Sugestões recusadas são registradas e reduzem repetição da mesma sugestão por 60 dias.

### 6.6 Simulador de mudanças

Antes de qualquer reorganização (IA ou usuário):

- Estrutura atual × proposta (árvore lado a lado).
- Criados, movidos, modificados, removidos/arquivados (nunca exclusão física).
- Consequências previstas: links afetados, dashboards impactados, automações que passam a valer.
- Aprovação explícita; snapshot prévio; rollback disponível.

### 6.7 Acompanhamento de resultados

- Ao aplicar recomendação: baseline de métricas relacionadas.
- Na abertura seguinte após 7 dias (e no próximo relatório): delta calculado com a mesma fórmula.
- Texto sempre condicional: "observou-se X no período", nunca "a recomendação causou X".
- Comparação de recomendações e resultados fica no histórico.

## 7. Relatórios semanais (local-first)

### 7.1 Configuração

- Frequência: semanal (obrigatória).
- Escopo: workspace inteiro (áreas autorizadas).
- Autonomia: **aprovação obrigatória** para qualquer mudança.
- Enriquecimento por IA: opcional, com consentimento explícito e indicação do que será enviado.
- Dia/hora de referência: padrão segunda 08:00 local (apenas define o período; não executa sozinho).

### 7.2 Mecânica idempotente

```
ao abrir o app (após DB pronto, líder por Web Lock):
  cfg = settings.reports
  se !cfg.enabled → fim
  period = último período semanal completo (ISO week, tz local)
  se reports.periodId == period existe → fim
  com lock 'po:report:<period>':
    se ainda não existe:
      métricas = computeMetrics(period)        // queries agregadas, sem conteúdo bruto
      achados  = analyzer.run(metrics)
      report   = salvar({ periodId, status:'local', metrics, findings, narrative: localTemplate })
      notification.create({ dedupeKey:`report:${period}`, category:'report' })
      se cfg.aiEnrich && consentimento && online:
        enfileirarEnriquecimento(report)       // assíncrono, não bloqueia
```

- Um relatório por `periodId` (índice único).
- Semana perdida: gera apenas a última concluída; períodos anteriores ficam como "não gerado"
  (evita rajada de retrogeração). Botão manual "gerar período específico" disponível.
- Enriquecimento: envia resumo + achados (sem conteúdo bruto) com `responseFormat: json_object`;
  resposta validada; se falhar, mantém `local` e tenta novamente na próxima abertura (máx. 3, backoff).
- O relatório é exibido na central de relatórios e como notificação in-app.
- Fuso: período calculado no fuso local do dispositivo, registrado no relatório. Viagem/mudança de
  fuso não duplica (a chave é o `periodId`).

### 7.3 Conteúdo obrigatório do relatório

1. Resumo de utilização (módulos, volumes, tendências).
2. Evolução do período (comparação com período anterior; se não houver, diz "sem base").
3. Comparação com períodos anteriores (mínimo 1; honestidade sobre amostra).
4. Projetos ativos e parados.
5. Tarefas pendentes (contagem, atraso, distribuição por área).
6. Metas e hábitos (progresso, consistência, pausas).
7. Possíveis redundâncias (com evidência e limiar).
8. Problemas de organização (refs quebradas, órfãos, metadados).
9. Oportunidades de melhoria.
10. Recomendações personalizadas.
11. Plano priorizado (impacto × dificuldade), sem prometer resultados.

Cada recomendação contém: problema/oportunidade, evidência, justificativa, benefício esperado,
impacto estimado, dificuldade e operações propostas.

### 7.4 Limitações declaradas no produto

- "Gerado quando você abre o app; não roda com o app fechado."
- "Baseado em metadados locais; não envia conteúdo sem sua autorização."
- "Estimativas não são garantias."
- "Análise por IA pode estar indisponível; o relatório local continua válido."
