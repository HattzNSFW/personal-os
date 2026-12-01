# Personal OS

Workspace pessoal **local-first** para organizar, executar e evoluir — inspirado em Notion, Obsidian e Linear, com identidade própria.

> **Status:** MVP implementado (v1.0.0) — app funcional, build/test passando, pronto para deploy estático.

## O que está implementado

- **Dashboard**: visão do dia, captura rápida, métricas, ritmo semanal, hábitos e projetos ativos.
- **Páginas / Editor**: páginas por área, blocos (texto, título, checklist, destaque, citação, código, divisor), autosave local.
- **Databases**: databases simples com propriedades e registros.
- **Tarefas**: inbox/hoje/abertas/concluídas, filtros, prioridade, prazo, projeto/área, edição rápida.
- **Projetos / Metas / Hábitos**: CRUD local, progresso por tarefas/manual, streaks e check-ins semanais.
- **Calendário**: grade mensal, eventos e prazos de tarefas.
- **Finanças**: contas, categorias, lançamentos, saldo/entradas/saídas, visão por categoria.
- **Estudos**: matérias, metas semanais e sessões registradas.
- **Conhecimento**: busca local por páginas, tarefas, projetos e metas.
- **Inteligência adaptativa**: relatório semanal local determinístico, achados com evidência, recomendações aprováveis, índice de organização.
- **Assistente IA opcional**: modo local sem proxy; com proxy configurado, envia contexto mínimo. Sem segredo no frontend.
- **Configurações**: backup/export/import JSON, reset local, flags de observador/relatórios, URL de proxy IA.
- **Persistência**: IndexedDB via Dexie, seed inicial, change log básico, soft delete em entidades principais.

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
npm.cmd run typecheck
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
- IA externa é **opcional** e deve passar por proxy (Cloudflare Worker/outro) com segredo fora do frontend.

## Limitações honestas

- **GitHub Pages é estático**: sem sync em background real, sem push com app fechado, sem segredos server-side no frontend.
- **IA**: o modo padrão é local. IA externa depende de proxy configurado pelo usuário.
- **Sync multi-dispositivo**: não implementado (modelo preparado com IDs/rev/change log básico, mas sem transporte/conflict UI completa).
- **Colaboração real-time / PWA offline completo / automações avançadas**: não implementados no MVP.
- **Testes E2E Playwright**: não incluídos nesta entrega; há testes unitários/smoke (Vitest).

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
