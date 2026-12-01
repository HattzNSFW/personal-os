# 09 — Avaliação de Dependências

## 1. Critérios

1. Necessidade real (não "talvez um dia").
2. Tamanho e impacto no bundle.
3. Manutenção ativa e licença compatível (MIT/ISC/Apache-2.0).
4. Superfície de segurança (sem `eval`, sem script remoto, sem binário opaco).
5. Compatibilidade com GitHub Pages e navegadores modernos.
6. Substituibilidade (conseguir trocar sem reescrever o domínio).

## 2. Dependências de produção

| Pacote | Versão alvo | Papel | Por quê | Custo/risco |
|---|---|---|---|---|
| `react`, `react-dom` | 19.x | UI | requisito; ecossistema maduro | — |
| `react-router-dom` | 7.x | rotas | `createHashRouter`, nests, loaders leves | API muda entre majors; fixar major |
| `dexie` | 4.x | IndexedDB | transações, índices, migrações, `liveQuery` | específico de IDB (aceitável) |
| `dexie-react-hooks` | 1.x | `useLiveQuery` | reatividade oficial | pequeno |
| `zod` | 3.x/4.x | validação runtime | borda de dados, IA, import | custo de bundle (~13 KB gzip) |
| `zustand` | 5.x | estado de UI | mínimo, sem provider, seletor fino | — |
| `@dnd-kit/core` + `@dnd-kit/sortable` | 6.x/8.x | drag and drop | acessível por teclado, sem HTML5 DnD frágil | API verbosa |
| `@tanstack/react-virtual` | 3.x | virtualização | páginas/listas grandes | requer medição correta |
| `minisearch` | 7.x | busca local | índice em memória, fuzzy, pequeno | reconstrução em worker |
| `dompurify` | 3.x | sanitização | Markdown/colagem | precisa allowlist correta |
| `marked` | 15.x | Markdown → HTML | render de bloco markdown | saída sempre sanitizada |
| `rrule` | 2.x | recorrência | RRULE testada, sem reinventar | parsing de string do usuário |
| `fflate` | 0.8.x | zip | backup/import | API baixa (ok) |
| `lucide-react` | 0.4xx | ícones | consistente, tree-shakeable | importar ícone a ícone |
| `d3-force` | 3.x | layout de grafo | apenas simulação, render próprio | não usar `d3` inteiro |
| `date-fns` | 4.x | utilidades de data | tree-shakeable, sem mutação | usar só o necessário; domínio continua com strings |

Observações:
- `date-fns` é permitido **apenas na borda** (formatação/cálculo de calendário). O domínio não
  depende de `Date` persistido.
- `zod` pode ser substituído por validação manual se o bundle apertar; hoje o ganho de segurança
  justifica.
- Todas as versões ficam travadas no `package-lock.json`; atualização é PR dedicado com testes.

## 3. Dependências de desenvolvimento

| Pacote | Papel |
|---|---|
| `vite`, `@vitejs/plugin-react` | build/dev server |
| `typescript` | tipos |
| `vitest`, `@vitest/coverage-v8` | testes |
| `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` | testes de componente |
| `fake-indexeddb` | IDB em Node |
| `jsdom` | ambiente de teste |
| `msw` | mock de rede (proxy de IA) |
| `@playwright/test` | E2E |
| `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y` | lint |
| `prettier` | formatação |
| `dependency-cruiser` | limites/ ciclos |
| `axe-core`, `@axe-core/playwright` | acessibilidade |
| `wrangler` | dev/deploy do Worker (Fase 7) |

## 4. Rejeições conscientes

| Rejeitado | Motivo |
|---|---|
| Tailwind CSS | identidade autoral e tokens explícitos; CSS Modules evita classe utilitária dispersa |
| `framer-motion` | custo alto para animações simples; CSS cobre o necessário |
| Biblioteca de charts (Recharts, Chart.js, ECharts) | peso e estilo difícil de alinhar; SVG próprio é suficiente |
| ProseMirror / TipTap / Slate | modelo de documento difícil de versionar/migrar; editor próprio dá controle |
| Moment.js | pesado e mutável; `date-fns` cobre |
| lodash | funções pontuais não justificam o pacote; utilitários próprios |
| Yjs / Automerge | colaboração em tempo real fora de escopo; custo conceitual alto |
| Supabase / Firebase | backend obrigatório e custo/vendor lock-in; contradiz local-first |
| Redux / Redux Toolkit | estado persistido vive no Dexie; Zustand basta |
| `react-hook-form` | formulários são simples e controlados; validação com Zod |
| `i18next` | i18n leve própria (dicionário + `t()`) evita dependência |
| `dayjs` | redundante com `date-fns` |
| Ícones de fonte (Font Awesome) | peso e requisição extra; Lucide tree-shaken |
| Google Fonts | privacidade e offline; self-host |
| Sentry/analytics SaaS | privacidade e custo; logger local + diagnóstico |

## 5. Versões e atualização

- `package.json` com ranges conservadores (`^` no minor) + lock obrigatório.
- Renovação: PR mensal agrupado; majors avaliados individualmente.
- Critério de upgrade: testes verdes, bundle dentro do orçamento, nenhuma regressão de a11y.
- Dependência sem manutenção há > 12 meses e com alternativa viável entra em revisão.

## 6. Riscos de dependência e planos B

| Risco | Sinal | Plano B |
|---|---|---|
| Dexie descontinuado | sem releases/ issues | camada `Repository` isola; migrar para `idb` exige reescrever infraestrutura |
| React Router muda API | breaking em major | rotas centralizadas em `app/router.tsx` |
| `rrule` limitações de performance | lentidão em regras complexas | materialização em `eventOccurrences` já limita custo |
| `minisearch` memory-heavy | índice grande | indexar resumos; reconstruir sob demanda |
| `marked`/`dompurify` falha de segurança | CVE | atualização imediata + allowlist restritiva + testes de XSS |
| Bundle acima do orçamento | warning no CI | code splitting por módulo; trocar `zod` por validação manual |

## 7. Itens que **não** serão instalados agora

Nenhum pacote será instalado na Fase 0. A instalação ocorre na Fase 1, com comandos registrados e
`package-lock.json` versionado. `npm` no Windows deste ambiente exige `npm.cmd` (política de execução
do PowerShell), o que será documentado no README de desenvolvimento.
