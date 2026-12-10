# youtube-studio-mcp — regras pra agentes

Stdio MCP de controle da conta logada no YouTube Studio (`studio.youtube.com`
Innertube WEB_CREATOR client 62). Skill `/youtube-studio`. Comentários ficam
no yt-md. Sem Data API v3. Sem postar no log.

## Comandos

```bash
npm ci
npm test            # node --test + @faker-js/faker
npm run lint
npm run format:check
npm run ci          # prettier + lint + test
npm start           # stdio MCP (node --max-http-header-size=65536)
```

Pre-commit: lint-staged + `npm test`. CI GitHub Actions = `npm run ci`.

## Code style

- Functions: 4–20 lines. Files: alvo 200–300, teto 500.
- One thing per function, one responsibility per module.
- Names greppable. Evite `data`, `handler`, `Manager`, `util`.
- JS sem TypeScript. JSDoc nos exports públicos: intent + um exemplo.
- Sem duplicação. Early returns. Max 2 níveis de indentação no fluxo.
- Erro inclui valor recebido e forma esperada.

## Comments

- WHY / proveniência. Não apague intent comments no refactor.
- Sem comentário que restabelece o óbvio.
- Client 62 / hops de upload da captura Polariz Studio 2026-12-10.
- Writes omitem `context.request.attestationResponseData` (BotGuard). 403 ao
  vivo → recapture.

## Tests

- Um comando: `npm test`. TDD com faker. Sem studio.youtube.com ao vivo.
- Factories em `test/factories.js` (`faker.seed(20261210)`).
- Espelho: `src/foo.js` ↔ `test/foo.test.js`.
- Cada função nova ganha teste. Bugfix ganha regressão.
- `fetchImpl` injetado. `writeYtConfig` grava tmp 0600.
- `nowMs` e `uuidImpl` injetados no SAPISIDHASH e no `frontendUploadId`.

## Dependencies

- `fetchImpl` injetado em client/me/videos/video/upload/edit/publish. Default: `fetch`.
- Cookie só em `src/config.js` (`loadYtConfig` / `requireYtAuth`). Arquivo
  `~/.config/youtube-studio/config.json`.
- Não logar cookie, `SAPISID`, `SAPISIDHASH`, `SID`, `HSID`, `LOGIN_INFO`,
  `VISITOR_INFO1_LIVE`, `x-goog-visitor-id`, `x-youtube-delegation-context`,
  attestation.
- `yt_upload` / `yt_edit` / `yt_publish` só com pedido explícito.
- Thumbnail custom, comentários, analytics, delete, playlists e branding
  ficam fora.
- Poll `upload/feedback` 30×2s. `{pending:true,videoId}` — não reenviar o
  mesmo `frontendUploadId`. Sem circuit breaker.

## Structure

```
src/config.js            YT_COOKIE / ~/.config/youtube-studio/config.json
src/constants.js         origin Studio, client 62, UA, masks, timeouts
src/cookie-fields.js     SAPISID do cookie
src/sapisidhash.js       SHA-1 unix_sapisid_origin
src/video-id.js          URL /watch|/shorts|/video ou 11 chars
src/session.js           ytcfg.set + login Google
src/yt-http.js           timedFetch, ytFetch, wrapNetwork, YtHttpError
src/client.js            GET Studio HTML + Innertube POST ?alt=json
src/compact.js           me / video / upload / published sem PII
src/read-local-bytes.js  arquivo local com erro contendo o path
src/me.js                creator/get_creator_channels
src/videos.js            creator/list_creator_videos
src/video.js             creator/get_creator_videos
src/upload.js            resumable start+finalize + createvideo + feedback
src/metadata-update.js   video_manager/metadata_update
src/edit.js              title / description / MFK
src/publish.js           PUBLIC + REMOVE_DRAFT
src/tools.js             yt_me … yt_publish
src/tool-defs.js         schemas MCP
src/index.js             stdio MCP name youtube-studio
test/                    node:test; src/foo.js ↔ test/foo.test.js
```

## Formatting

- Prettier + ESLint. Não discuta estilo. `npm run format` / `npm run lint:fix`.

## Logging

- Stdio MCP: JSON nas tools. `console.error` só no boot. Sem cookie no log.

## Defensive

- Timeout 20s; 180s no upload.
- 401/403/login Google → `sessão YouTube Studio expirada — recarregue o cookie`.
- Outro HTTP → `HTTP {status} {path}` sem body.
- Sem retry genérico. Upload faz poll limitado em `upload/feedback` (30×2s).
