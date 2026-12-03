# FASE 0 — Engenharia e Planejamento

**Objetivo:** definir a fundação técnica antes de escrever a aplicação, para que o produto cresça sem
inconsistência, lentidão, insegurança ou dívida estrutural.

**Escopo desta fase:** documentação, decisões, modelo de dados, estratégias, dependências, riscos e
critérios de aceitação. **Nenhum código de produção foi escrito.**

---

## 1. Decisões estruturais (resumo)

| # | Decisão | Justificativa curta |
|---|---|---|
| D1 | SPA React 19 + TypeScript strict + Vite | Stack pedida; build estático compatível com GitHub Pages |
| D2 | IndexedDB via Dexie 4 como fonte de verdade | Transações, índices e migrações versionadas; local-first real |
| D3 | Leitura reativa com `liveQuery`; escrita via repositórios tipados | Uma única fonte de dados, sem cache duplicado, sem estado global "de tudo" |
| D4 | Estado de UI em stores Zustand por feature | Estado efêmero separado do persistente; re-render localizado |
| D5 | Roteamento por **hash** (`createHashRouter`) | GitHub Pages não faz rewrite de SPA; deep link sobrevive a reload |
| D6 | Editor de blocos próprio (sem ProseMirror/TipTap) | Controle de schema, migração, undo e segurança; evita dependência pesada |
| D7 | Blocos em tabela própria, ordenados por índice fracionário | Atualizações localizadas, páginas grandes, reordenação sem reescrever irmãos |
| D8 | Módulos de domínio com tabelas próprias; databases genéricos separados | Evita duplicar tarefas/projetos como "registros"; módulos expõem *views virtuais* somente leitura para dashboards |
| D9 | Dinheiro em inteiro de unidade mínima (`amountMinor`) | Zero erro de ponto flutuante; moeda explícita |
| D10 | Datas como strings ISO/`YYYY-MM-DD` + tz IANA, nunca `Date` no banco | Serialização estável, DST explícito, sync futura viável |
| D11 | Fórmulas com parser/AST próprio e funções em allowlist | Sem `eval`/`new Function`; seguro sob CSP estrita |
| D12 | IA via proxy Cloudflare Worker + operações JSON validadas | Segredo fora do cliente; prévia/aprovação obrigatórias |
| D13 | Relatórios semanais gerados **na abertura** do app, idempotentes por período | GitHub Pages é estático; não existe execução em segundo plano |
| D14 | Extensões internas de primeira parte, registro estático com permissões | Requisito de segurança: nada de código arbitrário de terceiros |
| D15 | IDs `crypto.randomUUID()` + `rev` + `updatedAt` + tombstones + change log | Preparação para sincronização futura sem redesenho |
| D16 | Sem sincronização, colaboração em tempo real ou auth na v1 | Escopo; arquitetura não impede adicionar depois |

Detalhes e consequências em [decisions.md](decisions.md).

---

## 2. Conflitos identificados no Master Prompt e adaptações propostas

Estes pontos precisam de aprovação consciente, pois o texto original é ambicioso e algumas exigências
interagem de forma tensa.

### C1. "Relatórios semanais automáticos" × hospedagem estática (GitHub Pages)

**Conflito:** uma SPA estática não executa nada com o app fechado.
**Adaptação:** geração *catch-up* na abertura. O período é identificado (`2026-W48`), o relatório é
gerado uma única vez (índice único por período) e a análise local roda offline. A interpretação por IA
é enriquecimento opcional posterior. A UI informa claramente "gerado ao abrir o app". Agendamento
remoto fica preparado como evolução (Fase 8+), não como promessa.

### C2. "Gratuito" × limites da Grok

**Conflito:** o plano gratuito tem cotas e pode mudar.
**Adaptação:** IA é opcional e degradável. Todo o produto funciona sem IA. O proxy aplica limites,
timeouts e orçamento diário; erros 429/5xx têm estados de UI próprios. Nenhuma promessa de
disponibilidade gratuita permanente é feita no produto.

### C3. Amplitude do editor (30+ tipos de bloco) × entrega sustentável

**Conflito:** implementar todos os tipos com qualidade na primeira versão é irreal.
**Adaptação:** catálogo fechado e versionado; Fase 2 entrega o conjunto essencial (texto, títulos,
listas, checklist, citação, divisor, callout, código, toggle, colunas, imagem, link, database embed,
tarefa, meta, hábito, captura). Tipos de mídia avançada, kanban/timeline embutidos e gráficos entram
nas fases 4–6. Tipos desconhecidos são preservados como "bloco não suportado" (nunca descartados).

### C4. Databases genéricos × módulos especializados (risco de duplicação)

**Conflito:** "tarefas" existem como módulo e como possível database.
**Adaptação:** módulos têm entidades de primeira classe. Databases são armazenamento definido pelo
usuário. Dashboards/visualizações podem ler módulos por **adaptadores de leitura** (`ModuleView`),
sem copiar registros. Blocos "Tarefa/Meta/Hábito" referenciam IDs de domínio, não clones.

### C5. Propriedade "Pessoa" × app single-user sem autenticação

**Conflito:** não há contas na v1.
**Adaptação:** "Pessoa" é um rótulo de ator (`me` + nomes livres) usado para atribuição. Não há
permissões multiusuário nem identidade verificada. Documentado como limitação, não como recurso pronto.

### C6. "Sincronização futura" × modelo local simples

**Conflito:** adicionar sync depois sem preparo gera reescrita.
**Adaptação:** UUIDs, `rev`, `updatedAt`, `deletedAt` (tombstone), `deviceId` e `changeLog` desde a
v1. Estratégia futura: *last-write-wins por entidade com desempate por `rev`*, detecção de conflito e
UI de resolução. Sem CRDT na v1 (custo alto, sem requisito de colaboração).

### C7. "Funcionar sem conexão" × primeiro carregamento estático

**Conflito:** após o primeiro load tudo é local, mas um cold start sem rede não carrega o shell.
**Adaptação:** Fase 10 adiciona um Service Worker mínimo com precache versionado do shell (sem
dependência nova), garantindo cold start offline. Até lá, o critério vale para "após carregado".

### C8. "IA analisa o workspace inteiro" × limite de contexto

**Conflito:** enviar tudo viola privacidade e estoura tokens.
**Adaptação:** a análise é **local e determinística** sobre todos os dados (métricas e achados com
evidência). Só um resumo agregado + achados vão para a IA, mediante consentimento. A IA não recebe
blobs nem conteúdo integral por padrão.

### C9. Recorrência, fusos e datas sem horário

**Conflito:** tratar tudo como `Date` gera bugs de DST e perda de semântica.
**Adaptação:** tipo temporal explícito (`date` | `datetime` | `instant`), tz opcional, `rrule` com
limites, materialização de ocorrências para consultas de intervalo, testes de DST obrigatórios.

### C10. Templates oficiais × curadoria

**Conflito:** "biblioteca oficial" sugere marketplace.
**Adaptação:** conjunto pequeno e versionado de templates oficiais embarcados, no mesmo formato dos
pessoais (`personal-os.template/v1`). Sem plataforma pública na v1.

### C11. Extensões × "não executar código de terceiros"

**Conflito:** plugins externos e a regra de segurança se contradizem.
**Adaptação:** apenas extensões internas de primeira parte, registro estático, manifesto validado e
permissões explícitas aplicadas por *ports* de capacidade. Sem download/execução dinâmica.

### C12. "Dashboards com widgets redimensionáveis" × escopo

**Adaptação:** grid responsivo de colunas fixas por breakpoint, sem redimensionamento livre na v1
(o próprio prompt permite). Reordenar/adicionar/remover/configurar são obrigatórios.

### C13. Central de mídia × integrações externas

**Adaptação:** v1 organiza metadados e arquivos locais; reprodução apenas de arquivos locais
suportados pelo navegador; embeds externos são links explícitos. Nada é simulado.

### C14. Notificações × app fechado

**Adaptação:** central in-app + lembretes enquanto o app está aberto + catch-up na abertura. Sem push
em background na v1. Horários silenciosos e deduplicação são obrigatórios.

---

## 3. Requisitos que precisam de decisão sua antes da Fase 1

1. **Idioma da interface:** recomendo pt-BR na v1, com camada de i18n leve (chaves + pt-BR) para
   permitir en no futuro. Confirma?
2. **Repositório GitHub:** nome/owner e se o deploy será em `usuario.github.io/personal-os/`.
   Isso define o `base` do Vite. Sem essa informação, uso `base: './'` + `VITE_BASE_PATH` configurável.
3. **Modelo Grok:** recomendo um modelo instruct rápido para chat/estruturação e um modelo maior
   apenas para relatórios (configurável no proxy, não no cliente). A escolha final fica no Worker.
4. **Playwright na Fase 1 ou Fase 10?** Recomendo instalar já na Fase 1 (smoke E2E), para não
   acumular regressões. Custo: download de browsers no CI.
5. **Fontes:** recomendo self-host de Inter + JetBrains Mono (sem Google Fonts) por privacidade e
   disponibilidade offline. Confirma?

Enquanto não houver resposta, os documentos usam os padrões recomendados acima.

---

## 4. Critérios de aceitação da Fase 0

- [x] Arquitetura em camadas com regra de dependência explícita.
- [x] Estrutura de diretórios definida e justificada.
- [x] Modelo de dados com entidades, campos, relações, índices e invariantes.
- [x] Estratégias de persistência, estado, busca, editor, databases, templates, extensões, automações.
- [x] Estratégia de IA, contexto, operações, aprovação, memória e análise adaptativa.
- [x] Mecânica verificável de relatórios semanais em app local-first.
- [x] Estratégia de segurança e modelo de ameaças.
- [x] Design system, temas, movimento e acessibilidade.
- [x] Estratégia de testes e gates de qualidade.
- [x] Avaliação de dependências (incluindo rejeições).
- [x] Riscos com mitigação e riscos residuais.
- [x] Critérios de aceitação mensuráveis para as Fases 1–11.
- [x] Nenhum código de aplicação, nenhum segredo, nenhum commit/deploy.

**Aprovação pendente para iniciar a Fase 1.**
