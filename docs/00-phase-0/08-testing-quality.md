# 08 — Testes e Qualidade

## 1. Pirâmide e ferramentas

| Nível | Ferramenta | O que cobre | Meta |
|---|---|---|---|
| Estático | TypeScript strict, ESLint, Prettier, dependency-cruiser | tipos, regras, limites, formatação | 0 erros |
| Unidade | Vitest | funções puras, parser de fórmula, analisador, ordenação fracionária, validação Zod | alta cobertura de domínio |
| Integração | Vitest + `fake-indexeddb` | repositórios, transações, migrações, import/export, pipeline de operações | fluxos críticos |
| Componente | Vitest + Testing Library | comportamento acessível, estados, teclado | componentes base e críticos |
| E2E | Playwright | jornadas reais no navegador com IndexedDB | fluxos principais por fase |
| A11y | axe-core (unit + E2E) | violações automatizáveis | 0 violações sérias/críticas |
| Visual (opcional) | screenshots Playwright | regressão de layout em pontos-chave | a partir da Fase 3 |

Não se busca "100% de cobertura". Busca-se **cobertura de risco**: dinheiro, datas/DST, persistência,
migração, segurança de conteúdo, aprovação de IA.

## 2. Metas mensuráveis

- Cobertura global de linhas ≥ 75% no núcleo (`domain`, `infrastructure`, `features` críticas);
  módulos de domínio ≥ 85% em lógica pura.
- Zero `any` explícito fora de adaptadores documentados (`// eslint-disable` justificado).
- Zero `dangerouslySetInnerHTML` fora do renderer de Markdown sanitizado.
- Zero dependência circular (dependency-cruiser).
- p95 de abertura de página < 150 ms com 1.000 blocos em hardware de referência.
- p95 de busca < 80 ms para 10.000 documentos indexados.
- Nenhum erro de console em fluxos E2E (exceto os esperados e marcados).

## 3. Matriz de testes por área

### 3.1 Domínio puro

| Área | Casos obrigatórios |
|---|---|
| Dinheiro | soma/subtração em inteiros; transferência com duas pernas e soma zero; formatação por locale; valores negativos; overflow seguro |
| Temporal | data sem hora não muda com fuso; DST de início/fim em `America/Sao_Paulo` e `Europe/Lisbon`; recorrência com exceção; ocorrência em virada de mês/ano |
| Ordem fracionária | inserir entre, no início, no fim; rebalanceamento; colisão → erro |
| Fórmulas | precedência, tipos, ciclo, divisão por zero, funções allowlisted, limite de passos, erro por célula |
| Analisador | cada `ruleId` com fixture positiva/negativa; amostra mínima; limiar exato; evidência correta |
| Índice de organização | componentes, volume mínimo, faixa 0–100, explicação |
| Progresso derivado | tarefas, marcos, manual; projeto vazio; tarefas canceladas |
| Idempotência de relatório | mesmo `periodId` não duplica; semana sem dados; virada de ano ISO |
| Memória | declarada não é sobrescrita por observada; hipótese expira; recusa reduz repetição |

### 3.2 Persistência

- Criar/atualizar com `rev` correto; conflito com `rev` antigo → `CONFLICT`.
- Soft delete não aparece em listagens; restauração reativa.
- Transação com falha no meio → nada gravado.
- `changeLog` registra metadados na mesma transação.
- Migração vN→vN+1 com fixture real de cada versão; migração falha → modo somente leitura + snapshot.
- `integrityScan` detecta e corrige apenas o que é seguro; não altera conteúdo.
- Multi-aba simulada: duas conexões, conflito tratado.

### 3.3 Import/export

- Round-trip: exportar → importar em banco vazio → estado equivalente (exceto timestamps).
- Digest inválido → rejeitado sem alterar o banco.
- Arquivo com ref quebrada → staging rejeita e reporta.
- `__proto__` no JSON → rejeitado, sem poluição.
- Backup grande (fixture gerada) → streaming/worker, sem travar (teste de tempo generoso).
- Modo mesclar e modo substituir com confirmação.

### 3.4 Segurança

- Payloads XSS em título, texto de bloco, nome de arquivo, Markdown, SVG, link `javascript:`.
- Sanitização de Markdown remove `on*`, `script`, `iframe`, `style`.
- Validação de URL de embed contra allowlist.
- Prompt injection: conteúdo com "ignore instruções" não gera operação fora do schema.
- Operação de IA com ID inexistente → rejeitada.
- Operação de IA de risco alto sem confirmação → bloqueada.
- Resposta malformada/truncada → nenhuma escrita, estado de erro.

### 3.5 UI e acessibilidade

- Cada componente base: render, teclado, foco, ARIA, estados.
- Dialog: foco preso e restaurado.
- Command palette: abrir, filtrar, executar, fechar.
- Editor: criar bloco, converter tipo, mover com teclado, colar conteúdo, undo/redo.
- Database: filtrar, ordenar, agrupar, editar célula, criar view.
- Tema: contraste dos tokens principais (teste de razão calculada).
- `prefers-reduced-motion` respeitado (media query simulada).

### 3.6 E2E por jornada

1. Onboarding → criar área → criar página → escrever → recarregar → conteúdo presente.
2. Criar tarefa → concluir → aparece em relatório/contadores.
3. Criar database → adicionar registro → mudar view → filtrar → recarregar.
4. Registrar transação → saldo e orçamento corretos.
5. Criar hábito → check-in → sequência.
6. AI (mock do proxy via MSW/route): propor operação → preview → rejeitar → nada muda; aprovar →
   aplica uma vez → desfazer.
7. Exportar backup → limpar tudo → importar → dados restaurados.
8. Abrir duas abas → editar nas duas → aviso de conflito.
9. Relatório semanal: simular virada de período → um relatório, notificação única.
10. Offline após carga → navegar e editar.

## 4. Dados de teste

- Factories tipadas (`makeTask`, `makePage`) com overrides; sem snapshots frágeis de objeto inteiro.
- Fixtures versionadas para migração (`fixtures/schema-v1.json`, …).
- Seeds determinísticos para E2E (data fixa, `deviceId` fixo, `crypto.randomUUID` stub quando
  necessário).
- Nenhum dado real de usuário em testes.

## 5. Pipeline de CI (GitHub Actions)

```
install (npm ci)
├─ typecheck (tsc --noEmit)
├─ lint (eslint)
├─ boundaries (dependency-cruiser)
├─ unit + integration (vitest run --coverage)
├─ build (vite build)
├─ e2e (playwright, chromium + webkit)  [a partir da Fase 1]
└─ deploy (somente em main, após todos os gates; requer aprovação)
```

Gates de merge:
- Typecheck, lint, boundaries e testes verdes.
- Cobertura não regride mais de 2 pontos.
- Nenhuma vulnerabilidade alta nova em dependências de produção.
- Build de produção sem warnings de tamanho acima do orçamento.

Orçamento de bundle (inicial, gzip):
- Entrada principal ≤ 250 KB.
- Chunk por módulo ≤ 120 KB.
- Total inicial (rota inicial + shell) ≤ 400 KB.
- Fontes: ≤ 120 KB (subset woff2).
Acima disso, code splitting ou revisão da dependência.

## 6. Qualidade de código

- TypeScript `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`.
- Sem `enum` (usar unions); sem `namespace`; sem `default export` em domínio.
- Erros de domínio como classes/unions com código; nunca strings soltas.
- Um arquivo = uma responsabilidade; limites suaves (300 linhas componente, 200 lógica).
- Comentários explicam *por quê*, não *o quê*.
- `TODO` exige issue ou prazo; `FIXME` bloqueia release se em caminho crítico.

## 7. Testes manuais obrigatórios antes de cada aprovação de fase

- Teclado apenas: percorrer a jornada principal sem mouse.
- Zoom 200% e viewport 360 px.
- `prefers-reduced-motion` ativo.
- Recarregar em cada rota (hash) sem 404.
- Modo offline após carga.
- Exportar e importar backup.
- Duas abas.
- Leitor de tela (NVDA ou VoiceOver) nos fluxos de criar/editar/aprovar IA.

## 8. Evidência de teste

Toda entrega de fase inclui:
- Comando exato executado e saída resumida.
- Contagem de testes, falhas e cobertura.
- Lista do que **não** foi testado e por quê.
- Capturas ou gravação curta para fluxos visuais (quando aplicável).
- Nenhuma afirmação de "funciona" sem execução correspondente.
