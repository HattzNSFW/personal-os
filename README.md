# Personal OS

Workspace pessoal **local-first** para organizar, executar e evoluir — inspirado em Notion, Obsidian e Linear, com identidade própria.

> **Status:** MVP em evolução — esta entrega inclui ajustes de IA, áreas, gráficos e tour demonstrativo; valide build e testes no ambiente de desenvolvimento antes do deploy.

## O que está implementado

- **Dashboard**: visão do dia, captura rápida, métricas e gráfico interativo de tarefas, estudos ou despesas em períodos de 7, 30 e 90 dias.
- **Páginas / Editor**: páginas por área, blocos (texto, título, checklist, destaque, citação, código, divisor), autosave local.
- **Databases**: databases simples com propriedades e registros.
- **Tarefas**: inbox/hoje/abertas/concluídas, filtros, prioridade, prazo, projeto/área, edição rápida.
- **Áreas / Projetos / Metas / Hábitos**: CRUD local para áreas e registros, arquivamento reversível, progresso por tarefas/manual e check-ins.
- **Calendário**: grade mensal, eventos e prazos de tarefas.
- **Finanças**: contas, categorias, lançamentos, saldo/entradas/saídas, visão por categoria.
- **Estudos**: matérias, metas semanais e sessões registradas.
- **Conhecimento**: busca local por páginas, tarefas, projetos e metas.
- **Inteligência adaptativa**: relatório semanal local determinístico, achados com evidência, recomendações aprováveis, índice de organização.
- **Assistente IA**: Grok (xAI) como provedor externo padrão via Cloudflare Worker, Brain configurável e contexto limitado por solicitação.
- **Configurações**: backup/export/import JSON, reset local, flags de observador/relatórios, URL do Worker e edição do Brain do Grok.
- **Persistência**: IndexedDB via Dexie, workspace realmente vazio por padrão; dados de demonstração isolados ao tour e removidos ao sair, restaurando o estado anterior.

## Stack

- React 19 + TypeScript strict + Vite 7
- Dexie + dexie-react-hooks (IndexedDB)
- Zustand (UI state)
- React Router (`HashRouter`, compatível com GitHub Pages)
- CSS próprio com tokens (dark/grafite/violeta)
- Vitest + fake-indexeddb + Testing Library

## Rodar localmente

```powershell
cd personal-os
npm.cmd install
npm.cmd run dev
```

Build de produção:

```powershell
npm.cmd run typecheck:all
npm.cmd run test
npm.cmd run build
npm.cmd run preview
```

## Deploy no GitHub Pages

O app usa `HashRouter` e base configurável por `VITE_BASE_PATH`.

- Base padrão: `/personal-os/` (repo `HattzNSFW/personal-os`)
- Para outro repo: `VITE_BASE_PATH=/seu-repo/ npm.cmd run build`

Deploy manual (branch `gh-pages`):

```powershell
npm.cmd run build
# publicar conteúdo de dist/ na branch gh-pages
```

## Backup e privacidade

- Dados ficam no **IndexedDB do navegador**. Sem conta, sem backend obrigatório.
- Use **Configurações > Dados & backup** para exportar JSON regularmente.
- Storage de navegador pode ser limpo; backup é responsabilidade do usuário.
- Grok externo é o provedor padrão da IA. O chat exige um Worker publicado e configurado; a chave fica somente no secret do Worker.

## Limitações honestas

- **GitHub Pages é estático**: sem sync em background real, sem push com app fechado, sem segredos server-side no frontend.
- **IA**: o provedor padrão é Grok externo. É necessário publicar/configurar o Worker e informar sua URL; sem ele, o chat informa que a integração não está configurada.
- **Sync multi-dispositivo**: não implementado (modelo preparado com IDs/rev/change log básico, mas sem transporte/conflict UI completa).
- **Colaboração real-time / PWA offline completo / automações avançadas**: não implementados no MVP.
- **Testes E2E Playwright**: ainda não incluídos nesta base.

## Estrutura

```text
personal-os/
  docs/00-phase-0/      # arquitetura e decisões
  src/
    core.ts             # utilitários, datas, dinheiro, IDs
    db.ts               # schema Dexie
    repo.ts             # CRUD/transações/settings/usage
    seed.ts             # dados iniciais
    lib/intelligence.ts # relatório semanal local
    modules/            # Dashboard, Pages, Tasks, etc.
    ui.tsx              # componentes base
    styles.css          # design system
  tests/                # Vitest
```

## Licença

Uso pessoal / projeto de portfólio. Adapte conforme necessário.


## IA externa (gratuita por padrão)

O Personal OS usa o **Groq** como provedor externo gratuito padrão. O frontend não contém chave de API. O Worker em `workers/grok-proxy/` já está publicado em `https://personal-agent-dashboard-ai.kl-santdev.workers.dev`, e o app aponta para `/api/grok` por padrão. O secret `GROQ_API_KEY` já está cadastrado; o chat funciona sem cobrança da xAI, respeitando os limites do plano gratuito do Groq.

Grok/xAI é opcional e pago. Se `GROK_API_KEY` for cadastrado no Worker, ele passa a ser preferido automaticamente. Veja `workers/grok-proxy/README.md`.

O Brain padrão está em `src/seed.ts` e pode ser personalizado nas configurações. As respostas da IA são consultivas; operações que alterem o workspace continuam exigindo prévia, validação e aprovação explícita.
