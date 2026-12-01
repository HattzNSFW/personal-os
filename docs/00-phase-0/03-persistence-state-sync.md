# 03 — Persistência, Estado, Backup e Sincronização Futura

## 1. Ciclo de vida do banco

```
boot
 ├─ detectar suporte a IndexedDB (e modo privado)
 ├─ abrir Dexie (nome: 'personal-os', schemaVersion N)
 ├─ rodar migrações pendentes (com snapshot prévio)
 ├─ integrityScan leve (assíncrono, líder por Web Lock)
 ├─ catch-up de jobs: relatórios devidos, fila de automações, lembretes
 └─ montar UI (shell imediatamente; dados por liveQuery)
```

Regras:
- Nome do banco é fixo por instalação; um único workspace lógico (`ws_main`).
- `navigator.storage.persist()` é solicitado no onboarding e em Configurações, com explicação.
- `navigator.storage.estimate()` alimenta um painel de armazenamento (uso, cota, arquivos).
- Se IndexedDB falhar (modo privado/bloqueado), a UI mostra uma tela de diagnóstico com export
  desabilitado e instruções — **nunca** finge que salvou.
- Sem `localStorage` para dados; apenas para preferências de UI sem valor (ex.: última aba).

## 2. Contrato de escrita (repositórios)

```ts
type WriteContext = { deviceId: string; now: number; actor: string };

interface Repository<T extends EntityBase> {
  get(id: Id): Promise<T | undefined>;
  list(query: Query<T>): Promise<T[]>;
  create(input: CreateInput<T>, ctx: WriteContext): Promise<T>;
  update(id: Id, patch: Patch<T>, expectedRev: number, ctx: WriteContext): Promise<T>;
  softDelete(id: Id, expectedRev: number, ctx: WriteContext): Promise<void>;
  restore(id: Id, ctx: WriteContext): Promise<void>;
}
```

Toda escrita ocorre em **uma transação Dexie** que:
1. valida entrada (Zod) e regras de negócio;
2. verifica `rev` esperado → `CONFLICT` se divergente;
3. grava a linha com `rev+1`, `updatedAt`, `deviceId`;
4. grava `changeLog` (metadados);
5. grava outbox/`automationQueue` quando aplicável;
6. só então resolve a promise.

Nenhum componente React chama `db.table.put` diretamente. ESLint proíbe import de `infrastructure/db/db`
fora de `infrastructure/**`.

## 3. Autosave e indicador de estado

Máquina de estados do editor:

```
idle → dirty (primeira tecla)
dirty → saving (debounce 600ms ocioso OU 5s desde a primeira alteração)
saving → saved (transação commitada)
saving → error (toast + retry manual/automático com backoff)
dirty/saving → flush forçado em: troca de rota, blur da janela, visibilitychange,
               beforeunload (best effort), fechar aba
```

- O texto "Salvo" só aparece **após** o commit.
- Enquanto `saving`, o indicador mostra "Salvando…" com spinner discreto.
- Falha persistente mantém rascunho em memória + cópia de emergência em `sessionStorage`
  (conteúdo do bloco em edição) e oferece "tentar novamente" / "baixar cópia".
- Undo/redo é local à sessão do editor (pilha de comandos inversos, limite 200); snapshots
  (`pageVersions`) cobrem recuperação entre sessões.

## 4. Multi-aba

| Problema | Solução |
|---|---|
| Abas com dados desatualizados | `liveQuery` reativo por tabela/consulta |
| Duas abas editando o mesmo registro | checagem de `rev` na escrita → `CONFLICT` |
| Job pesado duplicado (análise/export) | Web Locks API (`navigator.locks.request`) elege líder |
| Notificações duplicadas | `dedupeKey` único + `BroadcastChannel('po:sync')` |
| Relatório semanal duplicado | índice único `periodId` + lock |

Conflito de escrita: a UI informa "Este item foi alterado em outra aba", recarrega o registro e
preserva a edição local em um rascunho recuperável. Sem merge automático em texto.

## 5. Estado

### 5.1 Camadas

| Camada | Onde vive | Exemplos |
|---|---|---|
| Persistente | IndexedDB | páginas, tarefas, configurações |
| UI persistida | `settings` | tema, densidade, sidebar, layout de dashboard |
| UI de sessão | Zustand | modais, seleção, command palette, filtros não salvos |
| Temporário | `useState`/refs | input em edição, hover, drag em andamento |
| Derivado | seletores puros | progresso de projeto, somas, ocorrências |

### 5.2 Regras

- Um store Zustand por preocupação, não um store global de entidades.
- Hooks de dados expõem `{ data, isLoading, error }` via `useLiveQuery`.
- Seletores retornam referências estáveis; memoização por `rev`/IDs.
- Listas grandes usam virtualização; queries usam índices, nunca `toArray()` de tabela inteira.
- Filtros de visualização salvos pertencem à view (persistente); filtros rápidos de tela são sessão.

### 5.3 Exemplo de fluxo (tarefa)

```
TaskRow.onToggle
  → tasksApi.complete(id, rev)        // valida + transação + eventos
  → liveQuery atualiza lista/contadores
  → automationQueue recebe 'task.completed'
  → notificação/relatório refletem no próximo render
```

## 6. Arquivos e armazenamento

- Metadados em `files`; bytes em `fileBlobs` (tabela separada, para não pesar consultas).
- Limite padrão por arquivo: **25 MB** (configurável até 100 MB); validação por MIME real
  (magic bytes) + extensão + tamanho.
- Tipos permitidos na v1: imagens (png/jpeg/webp/gif/svg com sanitização), pdf, texto/markdown,
  json, áudio (mp3/ogg/wav/m4a), vídeo (mp4/webm). Executáveis e HTML são rejeitados.
- Imagens têm miniatura gerada em canvas (máx. 512px) para galerias.
- Objetos URL são revogados no unmount; nunca se guarda `blob:` em banco.
- Exportação inclui blobs apenas se o usuário marcar "incluir arquivos" (padrão: sim, com aviso de
  tamanho). Export sem blobs referencia arquivos ausentes explicitamente.
- Aviso de backup: se o último export > 14 dias, banner discreto + notificação semanal.

## 7. Backup: formato de exportação

Envelope único, versionado e verificável:

```jsonc
{
  "format": "personal-os.backup",
  "formatVersion": 1,
  "appVersion": "1.0.0",
  "schemaVersion": 1,
  "exportedAt": "2026-11-30T12:00:00.000Z",
  "deviceId": "…",
  "workspace": { "id": "…", "name": "…" },
  "counts": { "pages": 42, "blocks": 3181, "tasks": 120, "...": 0 },
  "integrity": { "algorithm": "SHA-256", "digest": "sha256-…", "canonicalization": "RFC8785" },
  "tables": { "pages": [ ... ], "blocks": [ ... ] },
  "files": [ { "id": "…", "name": "…", "mime": "…", "blobBase64": "…" } ]
}
```

Decisões:
- Canonicalização JSON determinística (chaves ordenadas) para o digest.
- Arquivos grandes: exportação em `.zip` (fflate) com `manifest.json` + `tables/*.jsonl` +
  `files/<id>`; o JSON puro é oferecido para workspaces pequenos (< 20 MB).
- Geração em Web Worker para não travar a UI; progresso por etapa.
- Download via `Blob` + `<a download>`; nome `personal-os-backup-YYYY-MM-DD-HHmm.zip`.

## 8. Backup: importação

Pipeline obrigatório:

1. **Selecionar arquivo** e validar tamanho (limite 500 MB) e assinatura.
2. **Parse seguro** (sem `eval`, proteção contra `__proto__`/`constructor`).
3. **Validar envelope** (Zod) + `formatVersion` + `schemaVersion` + digest.
4. **Validar conteúdo** tabela a tabela (schemas de linha, refs, unicidade).
5. **Pré-visualização**: contagens por tabela, conflitos, itens inválidos, arquivos ausentes.
6. **Escolher modo**:
   - *Substituir tudo*: exige confirmação digitada; snapshot automático do estado atual antes.
   - *Mesclar*: importa apenas IDs inexistentes; conflitos ficam para decisão item a item
     (v1: relatório + opção "manter local" por padrão).
7. **Aplicar em staging**: importa para banco temporário `personal-os-import-<ts>`, roda
   `integrityScan`, então troca por tabelas do banco principal em transação (ou orienta reload no
   modo substituir).
8. **Pós-importação**: reconstruir índice de busca, invalidar ocorrências, recalcular rollups,
   registrar `settings.lastImportAt`, notificar resultado.

Falha em qualquer etapa → nada é aplicado ao banco principal; o staging é descartado.

## 9. Sincronização futura (preparada, não implementada)

Modelo previsto:
- Cada dispositivo tem `deviceId` estável.
- Linhas têm `rev`, `updatedAt`, `deviceId`, tombstone.
- `changeLog` permite enviar deltas desde um cursor (`at` + `id`).
- Resolução: **last-write-wins por entidade**, desempate por `rev` e depois `deviceId`; conflito
  detectado quando `updatedAt` local e remoto divergem dentro da janela e campos se sobrepõem.
- UI de conflito para páginas/blocos (versões lado a lado), não merge automático de texto.
- Sem CRDT/OT na v1. Sem servidor de dados obrigatório; sync seria opcional e plugável.

O que **não** será feito agora: tabela de peers, autenticação, servidor, resolução de conflitos,
fila de upload. A arquitetura apenas evita impedir isso depois.

## 10. Observabilidade local

- `logger` em ring buffer (500 entradas) com níveis e códigos; sem conteúdo de usuário por padrão.
- "Diagnóstico" em Configurações: versão do app, schema, contagens, quota, último backup, último
  relatório, erros recentes, botão "copiar relatório técnico".
- Erros nunca silenciosos: todo `catch` produz feedback de UI ou log + estado de erro visível.
