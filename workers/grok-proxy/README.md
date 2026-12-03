# Personal OS — Grok Worker

Este Worker é o proxy entre o frontend estático (GitHub Pages) e a API da xAI. A chave do Grok nunca deve ser colocada em `VITE_*`, no repositório ou no bundle do navegador.

## Worker já publicado

O Worker está publicado em:

```
https://personal-agent-dashboard-ai.kl-santdev.workers.dev
```

O app já aponta para `https://personal-agent-dashboard-ai.kl-santdev.workers.dev/api/grok` por padrão. A URL é pública e não contém segredo.

## Estado atual

- `GROQ_API_KEY` já está configurado como secret e funciona como **fallback temporário**.
- `GROK_API_KEY` ainda **não** está configurado. Sem ele, o Worker responde com `provider: "groq"` e o app mostra que o Grok ainda não foi ativado.
- Assim que `GROK_API_KEY` for cadastrado, o Worker passa a preferir o Grok automaticamente, sem precisar alterar o frontend.

## Ativar o Grok real

1. Crie uma chave em https://console.x.ai (a API da xAI é paga; confira preços e limites).
2. No diretório `workers/grok-proxy`, rode:

```powershell
npx.cmd wrangler secret put GROK_API_KEY --config wrangler.toml
```

3. Cole a chave no prompt oculto. Não cole a chave no chat, em arquivos do repositório ou em variáveis `VITE_*`.
4. Confirme o modelo em `wrangler.toml` (`GROK_MODEL = "grok-4.7"` por padrão). Se sua conta xAI usar outro identificador, ajuste e publique de novo:

```powershell
npx.cmd wrangler deploy --config wrangler.toml
```

5. Teste com uma mensagem no app. A resposta deve trazer `provider: "xai"`.

## Contrato

- `POST /api/grok` com JSON `{ prompt, system, messages }`.
- Resposta: `{ text, content, provider }`, onde `provider` é `xai`, `groq` ou `openai`.
- `POST /api/chat` continua aceitando `{ messages }` para compatibilidade.
- O modelo é escolhido no Worker; o cliente não pode selecionar modelo.
- Corpo limitado a 32 KB, prompt e mensagens limitados, CORS com allowlist.
- O Worker não persiste prompts nem respostas.

## Segurança e limites

- Não há segredo seguro que possa ser embutido em um frontend estático. A chave fica apenas no secret do Worker.
- A allowlist de origem reduz uso casual via browser, mas não bloqueia chamadas diretas feitas fora do navegador.
- Ative rate limiting no painel Cloudflare e monitore consumo/cotas da conta xAI.
- O Brain enviado pelo frontend orienta o comportamento do modelo, mas não é uma barreira de segurança. A aplicação ainda precisa validar toda operação sugerida e pedir aprovação antes de gravar dados.
