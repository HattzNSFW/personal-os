# Personal OS — Proxy de IA

Este Worker é o proxy entre o frontend estático (GitHub Pages) e os provedores de IA. As chaves ficam apenas nos secrets do Worker; nada é embutido no navegador.

## Worker já publicado

```
https://personal-agent-dashboard-ai.kl-santdev.workers.dev
```

O app já aponta para `https://personal-agent-dashboard-ai.kl-santdev.workers.dev/api/grok` por padrão.

## Padrão gratuito (recomendado)

O Worker usa o **Groq** como provedor gratuito padrão. O secret `GROQ_API_KEY` já está cadastrado e o modelo configurado é `openai/gpt-oss-20b`.

- Sem cobrança da xAI.
- Sujeito aos limites e à política do plano gratuito do Groq.
- O app mostra `provider: "groq"` e avisa que a IA gratuita está ativa.

Não é necessário cadastrar mais nada para usar o chat.

## Grok/xAI é opcional e pago

Se um dia quiser o Grok oficial, crie uma chave em https://console.x.ai e cadastre:

```powershell
cd "C:\Users\Noir\Personal Dashboard OS\personal-os\workers\grok-proxy"
npx.cmd wrangler secret put GROK_API_KEY --config wrangler.toml
```

O Worker passa a preferir o Grok automaticamente. O modelo padrão é `grok-4.7` em `wrangler.toml`. A API da xAI não é gratuita.

## Contrato

- `POST /api/grok` com JSON `{ prompt, system, messages }`.
- Resposta: `{ text, content, provider }`, onde `provider` é `groq`, `xai` ou `openai`.
- `POST /api/chat` continua aceitando `{ messages }` para compatibilidade.
- O modelo é escolhido no Worker; o cliente não pode selecionar modelo.
- Corpo limitado a 32 KB, prompt e mensagens limitados, CORS com allowlist.
- O Worker não persiste prompts nem respostas.

## Segurança e limites

- Não há segredo seguro que possa ser embutido em um frontend estático. As chaves ficam apenas nos secrets do Worker.
- A allowlist de origem reduz uso casual via browser, mas não bloqueia chamadas diretas feitas fora do navegador.
- Ative rate limiting no painel Cloudflare e monitore o consumo do provedor.
- O Brain enviado pelo frontend orienta o comportamento do modelo, mas não é uma barreira de segurança. A aplicação ainda precisa validar toda operação sugerida e pedir aprovação antes de gravar dados.
