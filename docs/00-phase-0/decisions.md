# Decisões de Arquitetura (ADRs resumidos)

Formato: **Contexto → Decisão → Consequências**. Cada decisão estrutural relevante terá um ADR
completo em `docs/adr/NNNN-*.md` a partir da Fase 1; aqui estão os registros iniciais que orientam a
fundação.

---

## ADR-0001 — SPA estática local-first

**Contexto:** o produto deve rodar no GitHub Pages, sem backend obrigatório, sem conta, com dados
locais e IA opcional.
**Decisão:** React 19 + TypeScript strict + Vite, build 100% estático. Nenhuma rota de servidor para
funcionalidades principais. O único serviço remoto é o proxy de IA, opcional.
**Consequências:** offline após carga; sem SSR/SEO (irrelevante para app pessoal); agendamentos
dependem da abertura do app; custo de hospedagem zero.

## ADR-0002 — Dexie como fonte de verdade

**Contexto:** IndexedDB cru é verboso, sem migrações nem consultas compostas ergonômicas.
**Decisão:** Dexie 4 com schema versionado, índices explícitos, transações e `liveQuery`.
**Consequências:** leitura reativa sem cache paralelo; migrações testáveis; necessidade de disciplina
para não espalhar queries cruas (tudo passa por repositórios).

## ADR-0003 — Estado: reativo no banco, efêmero em Zustand

**Contexto:** estado global monolítico gera re-render e divergência com o banco.
**Decisão:** dados persistidos são lidos por `useLiveQuery`/repositórios. Zustand guarda apenas
estado de UI/sessão (sidebar, modais, seleção, filtros não salvos, fila de comandos).
**Consequências:** fonte única de verdade; stores pequenos por feature; nenhum "store de entidades".

## ADR-0004 — Hash routing

**Contexto:** GitHub Pages devolve 404 em deep links de SPA.
**Decisão:** `createHashRouter` (React Router) e links com `#/...`.
**Consequências:** deep links funcionam em reload e em qualquer host estático; URLs com `#` (aceitável
para app pessoal); sem necessidade de `404.html` com script de redirecionamento.

## ADR-0005 — Editor próprio, blocos em tabela separada

**Contexto:** o editor é o coração do produto e precisa de schema, migração, undo, virtualização e
segurança; bibliotecas rich-text impõem modelo de documento difícil de versionar.
**Decisão:** editor de blocos próprio. Blocos são linhas (`blocks`) com `pageId`, `parentBlockId`,
`orderIndex` fracionário, `type` e `data` validado por Zod. Texto rico limitado a *inline marks*
dentro de blocos de texto (não um documento HTML arbitrário).
**Consequências:** controle total e updates localizados; mais trabalho de UX; necessidade de testes
extensivos de edição e migração; sem HTML cru persistido.

## ADR-0006 — Módulos de domínio × databases genéricos

**Contexto:** duplicar tarefas como registros de database cria duas verdades.
**Decisão:** tarefas, projetos, metas, hábitos, finanças, estudos etc. têm tabelas próprias. Databases
são definidos pelo usuário. Módulos expõem `ModuleView` (read-only) para dashboards e visualizações.
**Consequências:** integridade e comportamento rico; dashboards precisam de adaptadores; usuário não
"edita tarefas como database" na v1 (pode visualizar/filtrar).

## ADR-0007 — Dinheiro inteiro, datas estruturadas

**Contexto:** floats quebram somas monetárias; `Date` perde semântica de data local e tz.
**Decisão:** `amountMinor: number` (safe integer) + `currency`; valores temporais como
`{ kind: 'date', date: 'YYYY-MM-DD' }` ou `{ kind: 'datetime', instant: ISO, tz?: IANA }`.
**Consequências:** precisão e portabilidade; conversão apenas na borda (UI/importação); testes de
arredondamento e DST obrigatórios.

## ADR-0008 — Fórmulas sem `eval`

**Contexto:** fórmulas definidas pelo usuário são superfície de execução de código.
**Decisão:** parser/AST próprio, funções em allowlist tipada, sem acesso ao escopo global, limite de
passos e detecção de ciclos. Avaliação por registro, memoizada por `rev`.
**Consequências:** seguro sob CSP; subconjunto de funções (documentado); erros por célula em vez de
quebrar a visualização.

## ADR-0009 — IA atrás de proxy, operações com aprovação

**Contexto:** chave privada não pode ir ao cliente; modelos erram e podem gerar ações perigosas.
**Decisão:** Cloudflare Worker como proxy (segredo em env), contrato Zod, streaming SSE, limites e
orçamento. O modelo devolve **operações estruturadas**; o cliente valida, simula o diff, exige
aprovação e aplica em transação única, com auditoria.
**Consequências:** segurança e auditabilidade; latência extra; IA indisponível não bloqueia o produto;
prompt injection tratado como dado não confiável.

## ADR-0010 — Análise adaptativa local + interpretação opcional

**Contexto:** "IA adaptativa" precisa de evidências e privacidade, sem enviar o workspace inteiro.
**Decisão:** observador registra metadados; rollups diários; analisador determinístico versionado
produz achados com evidência e tamanho de amostra; a IA só interpreta achados, sem inventar dados.
**Consequências:** funciona offline; auditável e reproduzível; recomendações genéricas quando não há
IA, porém honestas; requer governança de retenção e exclusão.

## ADR-0011 — Relatórios semanais idempotentes na abertura

**Contexto:** hospedagem estática não executa background.
**Decisão:** `periodId` ISO week como chave única; verificação no boot; geração local primeiro,
enriquecimento por IA depois; no máximo um relatório por período; semanas perdidas não são
retrogeradas em massa (apenas a última concluída, por padrão).
**Consequências:** sem duplicatas; sem falsa promessa de automação; latência de geração no boot deve
ser baixa (worker + queries agregadas).

## ADR-0012 — Extensões internas com permissões

**Contexto:** requisito de extensibilidade × proibição de código arbitrário.
**Decisão:** registro estático de módulos de primeira parte com manifesto, versão, dependências,
permissões e ciclo de vida. Contribuições declarativas (comandos, blocos, widgets, hooks) via ports.
**Consequências:** seguro e testável; não é um marketplace; adicionar extensão exige release.

## ADR-0013 — Preparação para sync sem implementá-la

**Contexto:** sincronização futura é requisito de arquitetura, não de v1.
**Decisão:** UUIDs, `rev`, `updatedAt`, tombstones, `deviceId`, `changeLog` append-only. Estratégia
futura LWW por entidade + detecção de conflito. Sem CRDT/OT na v1.
**Consequências:** pequeno overhead de escrita; caminho de sync viável; colaboração em tempo real
continua fora de escopo.

## ADR-0014 — Multi-aba com Web Locks e rev

**Contexto:** duas abas podem editar a mesma página.
**Decisão:** `liveQuery` mantém abas reativas; escritas verificam `rev`; jobs pesados (análise, export)
usam Web Locks para eleição de líder; conflito de escrita gera aviso e recarga do registro.
**Consequências:** consistência razoável sem servidor; último write vence com aviso; sem merge fino.

## ADR-0015 — Sem dependências de UI pesadas

**Contexto:** hardware modesto e identidade própria.
**Decisão:** CSS Modules + tokens; sem Tailwind, sem framer-motion, sem biblioteca de charts. Ícones
Lucide; gráficos em SVG próprio; animações em CSS (transform/opacity).
**Consequências:** bundle menor e visual autoral; mais código de UI a manter; disciplina de tokens
obrigatória.
