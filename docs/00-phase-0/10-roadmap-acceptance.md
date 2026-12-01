# 10 — Roadmap e Critérios de Aceitação

Cada fase termina com **entrega demonstrável + evidência de teste + aprovação explícita**. Nenhuma
fase começa sem aprovação da anterior. Critérios são verificáveis, não aspiracionais.

---

## Fase 1 — Fundação executável

**Escopo**
- Scaffold Vite + React 19 + TS strict; ESLint/Prettier/Vitest/Playwright; CI.
- Design tokens, shell (sidebar, topbar, área de conteúdo), tema escuro, fontes self-hosted.
- HashRouter com rotas vazias; error boundary; tela de diagnóstico.
- Dexie schema v1 com todas as tabelas do modelo (vazias), repositórios base, `WriteContext`,
  `changeLog`, `integrityScan` mínimo.
- Settings store, onboarding inicial (nome do workspace, persistência de storage).
- Página de desenvolvimento do design system.

**Aceitação**
- [ ] `npm.cmd run typecheck`, `lint`, `test`, `build` passam localmente (saída registrada).
- [ ] CI verde em PR; deploy de preview (ou build artefato) sem erro.
- [ ] App abre em `/#/`, recarrega em qualquer rota sem 404.
- [ ] Criar workspace e recarregar mantém o nome (IndexedDB verificado por teste de integração).
- [ ] Nenhum `any` explícito; dependency-cruiser sem ciclos.
- [ ] axe sem violações sérias no shell.
- [ ] Bundle inicial ≤ 400 KB gzip.
- [ ] Indicador de persistência de storage funcional e honesto.

---

## Fase 2 — Editor de páginas e blocos

**Escopo**
- Áreas e páginas (criar, renomear, mover, favoritar, arquivar, lixeira).
- Editor com tipos essenciais: parágrafo, h1–h3, lista, checklist, citação, divisor, callout, código,
  toggle, colunas, imagem, link, captura rápida.
- Autosave com estados reais; undo/redo; snapshots `pageVersions`.
- Command palette; atalhos; menu `/`; drag and drop acessível.
- Busca global inicial (páginas).
- Sanitização de Markdown/colagem.

**Aceitação**
- [ ] Criar página com 200 blocos, editar, recarregar, conteúdo idêntico (teste E2E).
- [ ] Tecla → paint < 16 ms em página de 1.000 blocos (medição registrada).
- [ ] Abrir página < 150 ms p95 local (medição registrada).
- [ ] Indicador "Salvo" só após commit; falha simulada mostra erro e permite retry.
- [ ] Mover bloco por teclado funciona e é anunciado.
- [ ] Undo/redo 200 passos sem corromper ordem.
- [ ] Snapshot criado em 2 min/50 operações; restauração cria `pre-restore`.
- [ ] Payloads XSS neutralizados (testes com `<script>`, `onerror`, `javascript:`).
- [ ] Tipos desconhecidos preservados (`__raw`) e visíveis como não suportados.
- [ ] Busca retorna página por título e corpo em < 80 ms com 5.000 páginas.

---

## Fase 3 — Databases e templates

**Escopo**
- Databases com propriedades (todos os tipos exceto formula/rollup), views tabela/lista/kanban/
  calendário/galeria.
- Filtros AND/OR, ordenação, agrupamento, edição de célula, criação de views.
- Relações e backlinks (`recordLinks`).
- Busca em registros.
- Templates: formato v1, aplicação com prévia, remap de IDs, export/import.
- Backup/export/import completo com validação e staging.

**Aceitação**
- [ ] Criar database com 10 propriedades, 500 registros, alternar 4 views sem erro.
- [ ] Filtro composto profundidade 3 retorna conjunto correto (testes de tabela).
- [ ] Relação bidirecional aparece em backlinks e sobrevive a reload.
- [ ] Excluir propriedade move valores para arquivo morto e restaura em 30 dias (simulado).
- [ ] Template com 3 páginas + database aplica em transação única; falha não cria nada.
- [ ] Prévia de template lista contagens e conflitos antes de aplicar.
- [ ] Export → apagar tudo → import restaura contagens e conteúdo (E2E).
- [ ] Import com digest inválido/`__proto__` rejeitado sem tocar no banco.
- [ ] Transferência com duas pernas e soma zero validada (teste de domínio).

---

## Fase 4 — Produtividade: tarefas, projetos, metas, hábitos

**Escopo**
- Inbox, tarefas (status, prioridade, datas, recorrência básica), projetos, marcos, metas, hábitos.
- Visões "Hoje", "Próximos", "Inbox"; agrupamentos por área/projeto.
- Progresso derivado; check-ins de hábito; sequência informativa.
- Widgets/blocos de tarefa, projeto, meta, hábito.
- Notificações in-app de prazos e lembretes enquanto aberto.

**Aceitação**
- [ ] Capturar 20 itens no inbox e classificar em ≤ 2 min (fluxo E2E).
- [ ] Concluir tarefa atualiza progresso de projeto/meta corretamente (testes de domínio).
- [ ] Tarefa com data sem hora não desloca em fuso diferente (teste DST).
- [ ] Recorrência gera ocorrências corretas com exceção (teste com fixture).
- [ ] Check-in duplicado no mesmo dia é bloqueado pelo índice único.
- [ ] Lembrete dispara uma única vez (dedupe) com app aberto.
- [ ] Arquivar projeto não apaga tarefas; desvincular pede confirmação.
- [ ] Nenhuma tarefa "perdida" ao mudar status/filtro (teste de consistência).

---

## Fase 5 — Finanças

**Escopo**
- Contas, categorias, transações, transferências, orçamentos mensais.
- Visão de saldo, fluxo do mês, orçamento vs. realizado, categorias.
- Blocos/widgets financeiros; entrada rápida.
- Exportação CSV do período (além do backup).

**Aceitação**
- [ ] Saldo = abertura + receitas − despesas + transferências (teste com 1.000 transações).
- [ ] Somas em inteiros; nenhum erro de centavo em 10.000 lançamentos (teste de propriedade).
- [ ] Transferência cria duas pernas e soma zero; editar uma perna mantém consistência.
- [ ] Orçamento mostra estouro sem bloquear lançamento.
- [ ] Filtro por mês/categoria/ conta correto em virada de mês.
- [ ] Valores nunca renderizados como float binário (teste de formatação).
- [ ] Excluir categoria exige realocação ou mantém transações órfãs visíveis (decisão explícita).

---

## Fase 6 — Estudos, foco, calendário, arquivos, mídia, conhecimento

**Escopo**
- Disciplinas, sessões de estudo, revisões; sessões de foco (pomodoro).
- Calendário dia/semana/mês com eventos, recorrência, ocorrências materializadas.
- Arquivos/pastas com blobs, miniaturas, limites e limpeza.
- Coleções de mídia e referências; reprodução local suportada.
- Tags, links de entidade, timeline de vida, mapa de conhecimento (limite 2.000 nós).

**Aceitação**
- [ ] Sessão de foco concluída registra minutos reais e aparece no relatório de estudo.
- [ ] Evento recorrente aparece corretamente em 3 meses, com exceção aplicada.
- [ ] Evento de dia inteiro não muda de dia em fuso diferente.
- [ ] Upload de arquivo 25 MB funciona; 26 MB é rejeitado com mensagem clara.
- [ ] Arquivo excluído mantém blob por 30 dias; purga só sem referências.
- [ ] Mapa com 2.000 nós abre e interage; 2.001 exige filtro com aviso.
- [ ] Alternativa por teclado ao mapa funciona (lista navegável).
- [ ] Blob URLs revogados (sem vazamento de memória em navegação repetida).

---

## Fase 7 — Proxy de IA e chat

**Escopo**
- Cloudflare Worker: `/v1/chat`, streaming SSE, CORS, rate limit, orçamento, allowlist de modelos.
- Cliente: configuração, estados, cancelamento, retry com backoff.
- Chat contextual com seleção explícita; perfil de sistema; orçamento de contexto.
- Sem operações de escrita ainda (somente leitura/resposta).

**Aceitação**
- [ ] Nenhum segredo no bundle (`grep` por chave e por `GROQ` no build; evidência registrada).
- [ ] Requisição acima do limite → 413 com código; modelo não permitido → 403.
- [ ] Rate limit retorna 429 com `Retry-After`; UI mostra estado e ação.
- [ ] Desconexão do cliente aborta upstream (teste no Worker).
- [ ] Timeout produz erro tratado, sem spinner infinito.
- [ ] Contexto enviado ≤ 6.000 tokens estimados; UI indica "contexto reduzido" quando truncar.
- [ ] CORS rejeita origem não autorizada.
- [ ] Funciona com IA desligada: produto 100% navegável.

---

## Fase 8 — Operações de IA com aprovação

**Escopo**
- Catálogo de operações allowlisted; schema Zod por op; simulação; preview/diff; aprovação;
  transação única; auditoria; undo 10 min.
- Perfis especializados; quick actions (organizar inbox, resumir página, propor plano).
- Testes adversariais de prompt injection.

**Aceitação**
- [ ] Resposta inválida (JSON quebrado, ID inexistente, op desconhecida) → nada aplicado.
- [ ] Aprovar 3 operações aplica todas ou nenhuma (falha injetada no meio).
- [ ] Rejeitar não altera dados e registra decisão.
- [ ] Undo pós-aplicação restaura estado anterior (snapshot + soft delete dos criados).
- [ ] Operação de risco alto exige confirmação adicional.
- [ ] Conteúdo com instrução maliciosa não produz operação fora do schema (teste adversarial).
- [ ] Auditoria em `aiOperations` contém op, risco, status e resultado, sem conteúdo desnecessário.
- [ ] Nenhuma operação destrutiva em massa disponível ao modelo.

---

## Fase 9 — Inteligência adaptativa e relatórios semanais

**Escopo**
- Observador de uso com controles; rollups; analisador determinístico com todas as regras.
- Índice de organização; memória da IA; simulador de mudanças; acompanhamento de resultados.
- Relatório semanal idempotente com 11 seções; enriquecimento por IA opcional.
- Central de recomendações com decisão e histórico.

**Aceitação**
- [ ] Nenhum evento de uso contém texto livre/valor financeiro (teste de schema e inspeção).
- [ ] Pausar observação impede novos eventos; excluir período remove eventos e rollups.
- [ ] Cada regra do analisador tem teste positivo e negativo com limiar exato.
- [ ] Amostra insuficiente não emite achado (teste dedicado).
- [ ] Relatório de `2026-W48` gerado uma única vez mesmo com 5 aberturas e 2 abas (teste de concorrência).
- [ ] Virada de ano ISO (`2026-W53`/`2027-W01`) calcula período correto.
- [ ] Relatório local funciona offline; enriquecimento falha e mantém `status: 'local'`.
- [ ] Recomendação exibe evidência, janela, amostra, impacto e dificuldade.
- [ ] Aplicar recomendação registra baseline; após 7 dias (simulado) calcula delta sem afirmar causalidade.
- [ ] Memória declarada não é sobrescrita; observada exige confirmação.

---

## Fase 10 — Dashboards, templates oficiais, extensões, mídia avançada e polimento

**Escopo**
- Dashboard com widgets (grid responsivo), blocos de gráfico/stat/progresso.
- Templates oficiais embarcados; extensões internas com manifesto e permissões.
- Automações (quando/se/então) com fila, limites e dry-run.
- Service Worker de shell offline; tema claro opcional; auditoria de a11y; performance final.
- Export criptografado opcional (se viável sem senha obrigatória).

**Aceitação**
- [ ] Dashboard reordena/adiciona/remove widgets e persiste após reload.
- [ ] Gráficos têm resumo textual e tabela alternativa; axe sem violações.
- [ ] Template oficial aplica sem erro em workspace novo e em workspace com dados.
- [ ] Extensão sem permissão recebe `PERMISSION_DENIED` (teste de port).
- [ ] Automação em loop para ao atingir profundidade 5 e registra `limit-reached`.
- [ ] Dry-run não escreve nada (teste de banco).
- [ ] Cold start offline carrega o shell (Playwright com contexto offline).
- [ ] Lighthouse: performance ≥ 90, acessibilidade ≥ 95, boas práticas ≥ 95 (mobile, build de produção).
- [ ] Zoom 200%, 360 px e reduced motion sem quebra.

---

## Fase 11 — Endurecimento e release

**Escopo**
- Auditoria de segurança completa (CSP, dependências, XSS, import).
- Testes de carga/dados grandes (10k páginas? não — 5k páginas, 50k blocos, 10k transações).
- Documentação de usuário, onboarding final, textos de privacidade.
- Verificação de GitHub Pages (base path, 404, cache), versionamento e changelog.
- Revisão de acessibilidade manual com leitor de tela.

**Aceitação**
- [ ] Todos os gates de CI verdes em `main`.
- [ ] Nenhuma vulnerabilidade alta/crítica em dependências de produção.
- [ ] Restauração de backup validada em navegador limpo.
- [ ] Matriz de navegadores: Chromium, Firefox, WebKit — jornadas principais passam.
- [ ] Orçamentos de performance mantidos com dados de estresse.
- [ ] Documentação cobre: instalação, uso, backup, IA (configurar/desligar), limitações declaradas.
- [ ] Nenhuma promessa de background/notificação com app fechado no produto.
- [ ] Aprovação final explícita antes de qualquer deploy público.

---

## Regras de governança das fases

1. Uma fase por vez; sem começar a próxima antes da aprovação.
2. Critério não atendido é reportado como não atendido — nunca "quase pronto".
3. Ajustes de escopo exigem registro em `decisions.md` (novo ADR) e aprovação.
4. Testes não executados são listados explicitamente.
5. Nenhum commit/push/deploy sem autorização.
6. Se um risco residual for aceito, fica escrito em `11-risks.md` com justificativa.
