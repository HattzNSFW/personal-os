# Atualização — Grok, áreas, gráficos e tour

## Alterações

- Grok (xAI) passa a ser o provedor externo padrão do assistente.
- O Brain padrão foi ampliado com identidade, missão, processo de análise, regras de privacidade, limites de autonomia e formato de resposta.
- O modelo Grok é definido no Cloudflare Worker (`GROK_MODEL`), não no frontend.
- O Worker em `workers/grok-proxy/` foi publicado e o app já aponta para ele por padrão; a chave fica no secret `GROK_API_KEY`.
- Enquanto `GROK_API_KEY` não estiver configurado, o Worker usa o `GROQ_API_KEY` já existente como fallback e informa `provider: "groq"`; ao cadastrar a chave xAI, passa a usar Grok automaticamente.
- O contexto enviado pelo chat é limitado a um resumo e só é transmitido quando o usuário envia uma mensagem.
- Foi criada a área de gerenciamento de Áreas, com criação, edição, arquivamento, restauração e exclusão.
- O gráfico do Dashboard agora alterna entre tarefas concluídas, minutos de estudo e despesas, com períodos de 7, 30 e 90 dias. Os dados são derivados dos módulos de origem e atualizados automaticamente.
- O workspace inicial não recebe áreas, páginas, tarefas, metas, projetos, hábitos ou transações fictícias.
- O tour cria um conjunto demonstrativo temporário. Ao concluir, pular ou fechar e reabrir o app, o conjunto demonstrativo é removido e o estado anterior é restaurado. Na primeira execução, esse estado anterior é vazio.

## Configuração do Grok

1. Siga `workers/grok-proxy/README.md`.
2. Cadastre `GROK_API_KEY` como secret do Cloudflare Worker para ativar o Grok real.
3. `GROK_MODEL` e `ALLOWED_ORIGINS` já estão configurados no `wrangler.toml`.
4. A URL padrão já está no app; `VITE_GROK_PROXY_URL` serve apenas para sobrescrever.

A disponibilidade e o custo do Grok dependem do plano/cotas da conta xAI. O fallback atual mantém o chat funcional, mas não é o Grok.

## Validação desta entrega

- TypeScript da aplicação: aprovado (`npm run typecheck`).
- TypeScript do Worker: aprovado (`npm run typecheck:worker`).
- Testes Vitest: 3 arquivos, 8 testes aprovados.
- Build Vite: aprovado.
- Worker publicado na Cloudflare e testado via HTTPS (CORS e resposta do fallback).
- Teste com a chave xAI real ainda depende de cadastrar `GROK_API_KEY`.
