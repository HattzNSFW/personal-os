# Personal OS — Grok Worker

Este Worker é o proxy entre o frontend estático (GitHub Pages) e a API da xAI. A chave Grok nunca deve ser colocada em `VITE_*`, no repositório ou no bundle do navegador.

## Configuração

1. Crie um Worker no Cloudflare.
2. Copie `wrangler.toml.example` para `wrangler.toml`.
3. Configure `GROK_MODEL` com um identificador de modelo atualmente habilitado na sua conta xAI.
4. Configure `ALLOWED_ORIGINS` com a origem exata do GitHub Pages, por exemplo `https://SEU_USUARIO.github.io`. Se usar domínio próprio, inclua-o também.
5. Cadastre a chave como secret: `npx wrangler secret put GROK_API_KEY`.
6. Publique com `npx wrangler deploy --config wrangler.toml`.
7. Configure regras de rate limiting no Cloudflare para limitar abuso do endpoint. CORS não é autenticação e não impede chamadas server-to-server.
8. Copie a URL HTTPS do Worker para `VITE_GROK_PROXY_URL` no ambiente de build, ou cole a URL em Configurações > IA.

## Contrato

- `POST` JSON: `{ prompt, system, messages }`.
- Resposta: `{ text }`.
- O modelo é escolhido exclusivamente por `GROK_MODEL` no Worker; o cliente não pode selecionar modelo.
- Corpo limitado a 32 KB, prompt e mensagens limitados, CORS com allowlist.
- O Worker não persiste prompts nem respostas.

## Segurança e limites

- Não há segredo seguro que possa ser embutido em um frontend estático. A chave fica apenas no secret do Worker.
- A allowlist de origem reduz uso casual via browser, mas não bloqueia chamadas diretas feitas fora do navegador.
- Ative rate limiting no painel Cloudflare e monitore consumo/cotas da conta xAI.
- O Brain enviado pelo frontend orienta o comportamento do modelo, mas não é uma barreira de segurança. A aplicação ainda precisa validar toda operação sugerida e pedir aprovação antes de gravar dados.
