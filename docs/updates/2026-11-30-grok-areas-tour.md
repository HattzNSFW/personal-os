# Atualização — Grok, áreas, gráficos e tour

## Alterações

- Grok (xAI) passa a ser o provedor externo padrão do assistente.
- O Brain padrão foi ampliado com identidade, missão, processo de análise, regras de privacidade, limites de autonomia e formato de resposta.
- O modelo Grok é definido no Cloudflare Worker (`GROK_MODEL`), não no frontend.
- Foi adicionado um Cloudflare Worker em `workers/grok-proxy/`; a chave fica no secret `GROK_API_KEY`.
- O contexto enviado pelo chat é limitado a um resumo e só é transmitido quando o usuário envia uma mensagem.
- Foi criada a área de gerenciamento de Áreas, com criação, edição, arquivamento, restauração e exclusão.
- O gráfico do Dashboard agora alterna entre tarefas concluídas, minutos de estudo e despesas, com períodos de 7, 30 e 90 dias. Os dados são derivados dos módulos de origem e atualizados automaticamente.
- O workspace inicial não recebe áreas, páginas, tarefas, metas, projetos, hábitos ou transações fictícias.
- O tour cria um conjunto demonstrativo temporário. Ao concluir, pular ou fechar e reabrir o app, o conjunto demonstrativo é removido e o estado anterior é restaurado. Na primeira execução, esse estado anterior é vazio.

## Configuração do Grok

1. Siga `workers/grok-proxy/README.md`.
2. Configure `GROK_API_KEY` como secret do Cloudflare Worker.
3. Configure `GROK_MODEL` e `ALLOWED_ORIGINS`.
4. Publique o Worker.
5. Informe sua URL em Configurações > IA ou configure `VITE_GROK_PROXY_URL` no build.

A integração não fica operacional até que o Worker e a chave xAI sejam configurados. A disponibilidade e o custo dependem do plano/cotas da conta xAI.

## Validação desta entrega

- TypeScript da aplicação: aprovado (`tsc --noEmit`).
- TypeScript do Worker: aprovado com compilação isolada.
- Testes Vitest: não executados; o `node_modules` recebido não contém o binário opcional Rollup para Linux (`@rollup/rollup-linux-x64-gnu`), e a tentativa de instalar a dependência não concluiu no ambiente.
- Build Vite: não executado pelo mesmo bloqueio de dependência nativa.
- Testes em navegador real e deploy: não executados.
