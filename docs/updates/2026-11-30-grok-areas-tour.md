# Atualização — IA gratuita, áreas, gráficos e tour

## Alterações

- O assistente usa **Groq gratuito** como provedor externo padrão; não há cobrança da xAI.
- Grok/xAI fica como opção paga: se `GROK_API_KEY` for cadastrado no Worker, ele passa a ser preferido automaticamente.
- O Brain padrão foi ampliado com identidade, missão, processo de análise, regras de privacidade, limites de autonomia e formato de resposta. O Brain é editável em Configurações > IA.
- O Worker em `workers/grok-proxy/` já está publicado e o app aponta para `/api/grok` por padrão; as chaves ficam em secrets do Worker.
- O contexto enviado pelo chat é limitado a um resumo e só é transmitido quando o usuário envia uma mensagem.
- Foi criada a área de gerenciamento de Áreas, com criação, edição, arquivamento, restauração e exclusão.
- O gráfico do Dashboard agora alterna entre tarefas concluídas, minutos de estudo e despesas, com períodos de 7, 30 e 90 dias. Os dados são derivados dos módulos de origem e atualizados automaticamente.
- O workspace inicial não recebe áreas, páginas, tarefas, metas, projetos, hábitos ou transações fictícias.
- O tour cria um conjunto demonstrativo temporário. Ao concluir, pular ou fechar e reabrir o app, o conjunto demonstrativo é removido e o estado anterior é restaurado. Na primeira execução, esse estado anterior é vazio.

## Provedores

- **Padrão gratuito:** Groq (`GROQ_API_KEY` já cadastrado no Worker), modelo `openai/gpt-oss-20b`.
- **Opcional pago:** Grok/xAI (`GROK_API_KEY`), modelo `grok-4.7`.
- O app mostra qual provedor respondeu (`groq`, `xai` ou `openai`).

O Groq tem limites de uso no plano gratuito. Para 100% local/sem provedor externo, seria necessário adicionar um modelo no navegador (por exemplo, WebLLM); isso ainda não faz parte desta entrega.

## Validação desta entrega

- TypeScript da aplicação: aprovado (`npm run typecheck`).
- TypeScript do Worker: aprovado (`npm run typecheck:worker`).
- Testes Vitest: 3 arquivos, 8 testes aprovados.
- Build Vite: aprovado.
- Worker publicado na Cloudflare e testado via HTTPS (CORS e resposta do provedor gratuito).
