# 07 — Design System, Movimento e Acessibilidade

## 1. Identidade

**Conceito:** "instrumento pessoal de precisão" — superfícies grafite, tipografia nítida, acentos
violeta usados com parcimônia, brilho apenas onde comunica estado. Nada de neon gratuito, nada de
glassmorphism sobre texto pequeno.

| Atributo | Direção |
|---|---|
| Tom | calmo, denso, editorial, técnico sem frieza |
| Contraste | alto em texto, baixo em bordas decorativas |
| Profundidade | sombras suaves + camadas tonais; blur só em overlays |
| Cor de destaque | violeta (ação/foco), nunca em grandes áreas |
| Densidade | confortável por padrão, compacta opcional |
| Ícones | traço 1.5–1.75 px, Lucide |
| Cantos | 8/12/16 px; cápsula só em chips e botões de filtro |

## 2. Tokens

### 2.1 Cores (tema escuro padrão)

```css
:root {
  /* Base */
  --po-bg-0: #0b0c0f;        /* fundo do app */
  --po-bg-1: #111317;        /* painel */
  --po-bg-2: #171a20;        /* superfície elevada */
  --po-bg-3: #1e222a;        /* hover/realce */
  --po-bg-inset: #0e1014;    /* poços, código */

  /* Texto */
  --po-text-1: #eceef2;      /* primário */
  --po-text-2: #a8afbb;      /* secundário */
  --po-text-3: #747c8a;      /* terciário/placeholder */
  --po-text-inv: #0b0c0f;

  /* Bordas */
  --po-border-1: #242934;    /* sutil */
  --po-border-2: #333a48;    /* visível */
  --po-border-focus: #8b7cf6;

  /* Acento */
  --po-accent-1: #8b7cf6;    /* violeta principal */
  --po-accent-2: #a99df9;    /* hover/claro */
  --po-accent-soft: rgba(139,124,246,0.14);
  --po-accent-contrast: #ffffff;

  /* Semânticas */
  --po-success: #4ade80;
  --po-warning: #fbbf24;
  --po-danger: #f87171;
  --po-info: #60a5fa;
  --po-success-soft: rgba(74,222,128,0.12);
  --po-warning-soft: rgba(251,191,36,0.12);
  --po-danger-soft: rgba(248,113,113,0.12);
  --po-info-soft: rgba(96,165,250,0.12);

  /* Dados/categorias (até 8, distinguíveis e não dependentes de cor isolada) */
  --po-cat-1: #8b7cf6;
  --po-cat-2: #4ade80;
  --po-cat-3: #fbbf24;
  --po-cat-4: #60a5fa;
  --po-cat-5: #f472b6;
  --po-cat-6: #2dd4bf;
  --po-cat-7: #fb923c;
  --po-cat-8: #c084fc;
}
```

Requisitos:
- `--po-text-1` sobre `--po-bg-0/1/2` ≥ 7:1; `--po-text-2` ≥ 4.5:1.
- Estados nunca só por cor: ícone/rótulo/forma acompanham.
- Tema claro é opcional (Fase 10) e deve reutilizar a mesma estrutura de tokens.

### 2.2 Tipografia

- **UI/corpo:** Inter (self-hosted, `woff2`), fallback `system-ui, -apple-system, "Segoe UI", sans-serif`.
- **Mono:** JetBrains Mono (self-hosted), fallback `ui-monospace, "Cascadia Code", monospace`.
- Escala modular 1.25, base 16 px:

| Token | Tamanho / altura | Uso |
|---|---|---|
| `--po-fs-xs` | 12 / 16 | metadados, legendas |
| `--po-fs-sm` | 13 / 18 | UI densa, tabelas |
| `--po-fs-md` | 15 / 22 | corpo padrão |
| `--po-fs-lg` | 18 / 26 | subtítulo |
| `--po-fs-xl` | 22 / 30 | título de seção |
| `--po-fs-2xl` | 28 / 36 | título de página |
| `--po-fs-3xl` | 34 / 42 | hero de dashboard |

- Pesos: 400 corpo, 500 UI, 600 títulos curtos. Nunca 700+ em blocos longos.
- Medida de leitura: 62–72 caracteres; editor centraliza com largura máxima.
- Números tabulares (`font-variant-numeric: tabular-nums`) em tabelas, finanças e métricas.

### 2.3 Espaçamento, raio, sombra, z-index

```css
--po-space-1: 4px;  --po-space-2: 8px;  --po-space-3: 12px;
--po-space-4: 16px; --po-space-5: 24px; --po-space-6: 32px; --po-space-7: 48px;

--po-radius-sm: 8px; --po-radius-md: 12px; --po-radius-lg: 16px; --po-radius-full: 999px;

--po-shadow-1: 0 1px 2px rgba(0,0,0,0.4);
--po-shadow-2: 0 8px 24px rgba(0,0,0,0.45);
--po-shadow-3: 0 24px 64px rgba(0,0,0,0.55);

--po-z-base: 0; --po-z-sticky: 10; --po-z-dropdown: 100;
--po-z-modal: 1000; --po-z-toast: 1100; --po-z-command: 1200;
```

### 2.4 Movimento

```css
--po-dur-fast: 120ms;
--po-dur-base: 200ms;
--po-dur-slow: 320ms;
--po-ease-standard: cubic-bezier(0.2, 0, 0, 1);
--po-ease-emphasis: cubic-bezier(0.2, 0.8, 0.2, 1);
```

### 2.5 Elevação e glassmorphism

O vidro é permitido **apenas** em superfícies sobrepostas e nunca atrás de texto pequeno:

| Uso | Tratamento |
|---|---|
| Overlays (command palette, dialog, popover) | `backdrop-filter: blur(12px)` + `background: rgba(17,19,23,0.72)` + borda `--po-border-2` |
| Topbar fixa | `blur(8px)` com fundo `rgba(11,12,15,0.8)`; sem blur em mobile de baixo desempenho |
| Cards de dashboard | sem blur; usar `--po-bg-2` + `--po-shadow-1` |
| Sidebar | sem blur; fundo opaco para legibilidade |
| Texto sobre vidro | proibido abaixo de 15 px; contraste medido sobre o pior fundo possível |

Fallback: `@supports not (backdrop-filter: blur(12px))` usa fundo opaco equivalente. Glass nunca é
usado para esconder informação nem como único indicador de estado.

Regras:
- Animar apenas `transform`, `opacity`, `filter` (compositáveis). Nunca `width/height/top/left` em
  listas grandes.
- Entrada de modal/paleta: `opacity` + `translateY(8px)` + `scale(0.98)`; saída mais rápida.
- Feedback de ação: 120 ms; transições de layout: 200 ms; nada acima de 320 ms sem razão.
- Sem animação em loop decorativa. Skeleton com shimmer discreto e pausável.
- `prefers-reduced-motion: reduce` → durações 0–1 ms, sem parallax, sem shimmer, sem auto-scroll.
- Animações de número (contadores) desativadas por padrão em reduced motion.

## 3. Componentes base

| Componente | Requisitos |
|---|---|
| Button | variantes primary/secondary/ghost/danger; loading; `aria-busy`; foco visível |
| IconButton | `aria-label` obrigatório; tooltip acessível |
| Input/Textarea | label associada, erro com `aria-describedby`, contador opcional |
| Select/Combobox | teclado completo, type-ahead, opção vazia explícita |
| Checkbox/Radio/Switch | alvo ≥ 24×24, estado visível sem cor |
| Dialog | foco preso, `Esc`, retorno de foco, `aria-modal`, título |
| Menu/Dropdown | setas, Home/End, fecha em `Esc`, sem armadilha |
| Tabs | `role=tablist`, setas, painel associado |
| Toast | `role=status`/`alert`, auto-dismiss pausável, ação |
| Table | cabeçalho semântico, ordenação anunciada, densidade, foco por linha |
| Tooltip | apenas reforço; nunca informação única; hover + foco |
| Progress | `role=progressbar` com valor; indeterminado anunciado |
| Command palette | busca, seções, teclado, anúncio de resultado |
| EmptyState | explicação + ação primária |
| Skeleton | `aria-hidden`, altura estável para evitar salto |

Estados obrigatórios de cada componente: default, hover, focus-visible, active, disabled, loading,
error, empty (quando aplicável).

## 4. Layout e responsividade

Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1536`.

| Faixa | Navegação | Conteúdo |
|---|---|---|
| < 640 | barra inferior + drawer | 1 coluna, tabelas viram cards/scroll |
| 640–1023 | sidebar colapsável | 1–2 colunas |
| ≥ 1024 | sidebar fixa | 2–3 colunas, painel lateral opcional |
| ≥ 1440 | sidebar + painel | largura de leitura limitada |

- Alvos de toque ≥ 44×44 em mobile.
- Sem scroll horizontal na página (exceto tabelas com container próprio e indicação).
- Zoom 200% sem perda de função; layout reflui.
- Safe areas em iOS (`env(safe-area-inset-*)`) para barras fixas.

## 5. Acessibilidade (WCAG 2.2 AA como alvo)

### 5.1 Estrutura

- Landmarks: `header`, `nav`, `main`, `aside`, `footer`; um `h1` por tela; hierarquia sem saltos.
- Skip link "Ir para o conteúdo".
- Título de documento atualizado por rota.
- Foco visível customizado (anel `--po-border-focus`, 2 px + offset) em todos os interativos.

### 5.2 Teclado

- Toda função acessível sem mouse: criar, editar, mover bloco, abrir menu, navegar database, aprovar
  operação de IA.
- Drag and drop tem alternativa por teclado (mover para cima/baixo) e anúncio em live region.
- Sem armadilhas de foco; overlays devolvem foco ao gatilho.
- Atalhos de uma tecla só são evitados; atalhos globais documentados e desativáveis.

### 5.3 Leitor de tela

- Ícones decorativos `aria-hidden`; botões só de ícone com nome acessível.
- Mensagens dinâmicas em `aria-live="polite"` (status) e `assertive` (erros críticos), sem spam.
- Tabelas com `<th scope>`; gráficos com `<figure>`, `<figcaption>` e tabela alternativa.
- Estados de carregamento anunciados uma vez; não a cada poll.

### 5.4 Formulários e erros

- Erro textual + ícone + `aria-invalid`; nunca só borda vermelha.
- Foco no primeiro campo inválido ao submeter.
- Confirmações destrutivas descrevem consequência e escopo; exigem ação deliberada.

### 5.5 Conteúdo e movimento

- Texto redimensionável até 200% sem clipping.
- Contraste mínimo 4.5:1 (texto normal) e 3:1 (texto grande/UI).
- `prefers-reduced-motion` respeitado em todo o app.
- Sem flash > 3 Hz; sem autoplay de áudio/vídeo.
- Tempo limite de sessão não se aplica (local-first), mas toasts e banners são dispensáveis.

## 6. Microinterações com propósito

| Momento | Comportamento |
|---|---|
| Salvar | indicador textual + check sutil; sem confete |
| Criar item | item entra com fade/translate curto; foco no título |
| Concluir tarefa | risco/check animado 150 ms; some da lista após 250 ms se filtrada |
| Aprovar IA | preview colapsa, aplicação mostra progresso por etapa, resultado com "desfazer" |
| Relatório pronto | badge na navegação; abertura com seções reveladas em sequência curta |
| Erro | shake **não** é usado; borda + mensagem + ação |
| Navegação | transição de rota com fade de 120 ms; sem slide lateral em desktop |

Nenhuma animação bloqueia interação; todas podem ser interrompidas.

## 7. Iconografia e ilustração

- Lucide, tamanho 16/18/20, traço consistente; nunca misturar famílias.
- Ilustrações vazias: geométricas, monocromáticas com um acento; leves (< 20 KB cada, SVG inline).
- Estados vazios explicam o valor da área e oferecem uma ação real (sem arte decorativa pesada).

## 8. Governança do design system

- Tokens em `src/design-system/tokens/` (consumidos por `src/styles/themes/`); nenhum valor de
  cor/espaçamento hardcoded em componentes (lint de estilo customizado ou revisão).
- Primitivas em `src/design-system/primitives/`, padrões em `src/design-system/patterns/`, com
  página interna de inspeção `#/settings/design` em desenvolvimento.
- Toda adição de componente exige: estados, teclado, foco, reduced motion, documentação curta.
- Auditoria de acessibilidade com axe em CI nas páginas principais (Fase 10 obrigatória, antes disso
  por feature).
