# 11 — Riscos, Mitigações e Limitações Declaradas

Classificação: **P** probabilidade (baixa/média/alta), **I** impacto (baixo/médio/alto),
**E** exposição = P×I qualitativa.

## 1. Riscos técnicos

| # | Risco | P | I | E | Mitigação | Residual |
|---|---|---|---|---|---|---|
| R1 | Editor próprio consome mais tempo que o previsto e acumula bugs de seleção/IME | alta | médio | alto | escopo fechado na Fase 2; testes de teclado/IME; virtualização desde o início; sem rich-text de documento inteiro | complexidade permanente |
| R2 | IndexedDB apagado pelo navegador (pressão de storage, limpeza) | média | alto | alto | `persist()`, painel de cota, aviso de backup > 14 dias, export verificável | perda se usuário ignorar |
| R3 | Performance degrada com milhares de blocos/registros | média | alto | alto | índices, paginação por cursor, virtualização, workers, orçamentos medidos por fase | páginas extremas |
| R4 | Bugs de data/DST em recorrência e dia inteiro | alta | médio | alto | tipo temporal explícito, testes em múltiplos fusos, materialização de ocorrências | casos exóticos |
| R5 | Migração de schema falha em dados reais | média | alto | alto | snapshot prévio, migração pura/idempotente, fixtures por versão, modo somente leitura | dados muito corrompidos |
| R6 | Corrupção por escrita concorrente entre abas | média | médio | médio | `rev`, `CONFLICT`, Web Locks, liveQuery, aviso de recarga | edição simultânea de texto |
| R7 | Bundle cresce e o app fica lento em hardware modesto | média | médio | médio | orçamento de bundle no CI, code splitting, revisão de dependências, sem libs pesadas | features novas |
| R8 | Export grande trava a aba | média | médio | médio | geração em Worker, zip streaming, limite e aviso | dispositivos muito limitados |
| R9 | Service Worker serve shell antigo | média | médio | médio | versionamento + skipWaiting controlado + página "atualizar" | cache preso raro |
| R10 | Fórmulas/rollups custam caro em bases grandes | média | médio | médio | memoização por `rev`, limites de passos, cache LRU, agregações indexadas | fórmulas patológicas |

## 2. Riscos de IA

| # | Risco | P | I | E | Mitigação | Residual |
|---|---|---|---|---|---|---|
| R11 | Grok muda limites/preço e a IA fica indisponível | alta | baixo | médio | IA opcional; produto completo sem ela; estados degradados; provedor trocável no Worker | recurso ausente |
| R12 | Proxy é abusado e esgota a cota | média | médio | médio | rate limit por IP, orçamento diário, CORS, tamanho/tokens limitados | ataque distribuído |
| R13 | Prompt injection induz operação ruim | média | alto | alto | sem ferramentas, schema rígido, IDs validados, aprovação humana, sem deletes em massa | aprovação imprudente do usuário |
| R14 | Recomendação é percebida como julgamento pessoal | média | alto | alto | linguagem neutra, evidência numérica, sem inferência psicológica, índice estrutural não humano | interpretação do usuário |
| R15 | Alucinação em relatório enriquecido | média | médio | médio | relatório local é fonte; IA só interpreta achados; números vêm do snapshot; validação | texto impreciso ocasional |
| R16 | Custo inesperado do provedor | baixa | médio | baixo | orçamento diário no Worker, sem retries infinitos, sem uso automático sem consentimento | erro de configuração |

## 3. Riscos de produto e escopo

| # | Risco | P | I | E | Mitigação | Residual |
|---|---|---|---|---|---|---|
| R17 | Escopo do master prompt é grande demais para uma v1 | alta | alto | alto | fases com escopo fechado; tipos de bloco modulares; critérios por fase | tempo total alto |
| R18 | Duplicação entre módulos e databases confunde o usuário | média | médio | médio | `ModuleView` read-only; blocos referenciam IDs; onboarding explica a diferença | curva de aprendizado |
| R19 | "Assistente pessoal inteligente" cria expectativa de autonomia total | alta | médio | alto | produto declara: sugere, não decide; aprovação obrigatória; sem background | expectativa do usuário |
| R20 | Relatório semanal não roda com app fechado | certa | baixo | médio | declarado no produto e na UI; catch-up na abertura; sem promessa de push | — |
| R21 | Single-user sem auth em dispositivo compartilhado | média | alto | alto | declarado; bloqueio de tela opcional na Fase 10; recomendação de perfil separado | acesso físico |
| R22 | Muitos templates/extensões viram manutenção infinita | média | médio | médio | conjunto pequeno oficial, formato único, sem marketplace | — |

## 4. Riscos de hospedagem e ambiente

| # | Risco | P | I | E | Mitigação | Residual |
|---|---|---|---|---|---|---|
| R23 | GitHub Pages não permite headers/CSP customizados | certa | médio | médio | CSP via `<meta>`; documentar limitação; Cloudflare opcional na frente | CSP parcial |
| R24 | Base path errado quebra assets no Pages | média | alto | alto | `base` configurável + teste de build com subpath no CI | erro de config |
| R25 | `npm` bloqueado por política do PowerShell (ambiente atual) | certa | baixo | baixo | usar `npm.cmd`, documentar no README de dev e no CI (Linux não afetado) | — |
| R26 | Dependência npm comprometida | baixa | alto | médio | lockfile, `npm ci`, auditoria, mínimo de deps, revisão de scripts | supply chain geral |
| R27 | Mudança de API de biblioteca em major | média | baixo | baixo | ranges conservadores, PRs de upgrade, isolamento por camada | retrabalho pontual |

## 5. Riscos aceitos conscientemente (v1)

1. **Sem criptografia em repouso.** IndexedDB não protege contra acesso ao perfil do navegador.
2. **Sem sincronização nem colaboração.** Estrutura preparada, comportamento ausente.
3. **Sem notificações com app fechado.** Apenas in-app e catch-up.
4. **Sem marketplace de extensões.** Somente primeira parte.
5. **Sem tema claro obrigatório.** Escuro é o padrão; claro é opcional na Fase 10.
6. **Sem edição de tarefas como database genérico.** Visualização/filtro via `ModuleView`.
7. **Sem merge fino de texto entre abas.** Conflito avisa e recarrega.
8. **Sem IA garantida.** Recurso opcional e dependente de provedor externo.

Esses itens devem aparecer na documentação do produto e, quando relevante, na própria UI — não
podem ser apresentados como funcionalidades existentes.

## 6. Limitações declaradas (texto para o produto)

- "Seus dados ficam neste navegador. Limpar os dados do site apaga tudo; exporte backups."
- "Relatórios semanais são gerados quando você abre o app; não há execução em segundo plano."
- "A IA é opcional. Sem conexão ou sem cota, o app continua funcionando."
- "A IA propõe mudanças; nada é alterado sem sua aprovação."
- "O índice de organização mede a estrutura dos seus dados, não o seu valor ou produtividade."
- "Recomendações são estimativas baseadas em evidências locais; não são garantias de resultado."

## 7. Gatilhos de revisão

Revisar este documento quando:
- uma fase não cumprir um critério de aceitação;
- uma dependência crítica ficar sem manutenção;
- o provedor de IA mudar termos/limites;
- um risco residual se materializar;
- o escopo mudar por decisão do usuário (registrar novo ADR).

## 8. Riscos que **não** serão mitigados agora (e por quê)

| Risco | Por que não agora |
|---|---|
| Colaboração em tempo real | fora de escopo; exigiria CRDT/servidor e mudaria o modelo |
| Sincronização multi-dispositivo | preparada por UUID/rev/changeLog; implementação é fase futura |
| Criptografia com senha | muda UX de recuperação (senha perdida = dados perdidos) e adiciona custo |
| Auditoria de segurança externa | custo; será substituída por checklist + testes + revisão antes do release |
| Suporte a navegadores antigos | alvo são versões modernas com IndexedDB/Web Locks/Workers |
