# YouTube Studio MCP (control)

Date: 2026-12-10

## Goal

Stdio MCP that controls a logged-in YouTube **Studio** session (WEB_CREATOR
client 62). Sibling of instagram-mcp. Comments stay in yt-md. Official
YouTube Data API v3 stays out.

## Auth

`YT_COOKIE` or `~/.config/youtube-studio/config.json` (`cookie`, 0600). Env
wins when non-empty. Recapture `--profile youtube-studio`. Never echo cookie,
`SAPISID`, `SAPISIDHASH`, `SID`, `HSID`, `LOGIN_INFO`,
`VISITOR_INFO1_LIVE`, `x-goog-visitor-id`, `x-youtube-delegation-context`,
attestation/BotGuard blobs.

SAPISIDHASH = SHA-1 `{unix} {SAPISID} {https://studio.youtube.com}` in the
header form `SAPISIDHASH {ts}_{sha1}`. The Polariz `_u` + 1PHASH/3PHASH form
returns live 401 UNAUTHENTICATED. Channel `mask.features` is `{ all: true }`
(boolean `customThumbnails: true` is INVALID_ARGUMENT).
Session bootstrap: GET Studio HTML, parse `ytcfg.set({...})` for client
version, visitorData, channelId, pageId, serializedDelegationContext.

Innertube: `POST studio.youtube.com/youtubei/v1/{endpoint}?alt=json` (no
`key=`). Client name header `62`. Origin `https://studio.youtube.com`.

## Tools (v1)

| Tool         | Hop                                                                | Explicit |
| ------------ | ------------------------------------------------------------------ | -------- |
| `yt_me`      | `creator/get_creator_channels`                                     | no       |
| `yt_videos`  | `creator/list_creator_videos` (shorts vs long)                     | no       |
| `yt_video`   | `creator/get_creator_videos`                                       | no       |
| `yt_upload`  | resumable `upload.youtube.com` + `upload/createvideo` + `feedback` | yes      |
| `yt_edit`    | `video_manager/metadata_update` title / description / MFK          | yes      |
| `yt_publish` | `metadata_update` PUBLIC + `REMOVE_DRAFT`                          | yes      |

Out: custom thumbnail (no hop in the 2026-12-10 capture), comments (yt-md),
analytics, delete, playlists, branding.

## Upload (Network Listener 2026-12-10, Purple Stock Studio)

1. POST `upload.youtube.com/upload/studio?authuser=0`
   `x-goog-upload-command: start`, body
   `{"frontendUploadId":"innertube_studio:{UUID}:0"}` →
   `x-goog-upload-url`. Chunk granularity 262144. Small files go in one
   `upload, finalize` at offset 0.
2. POST that URL, raw bytes, `x-goog-upload-command: upload, finalize` →
   `{status: STATUS_SUCCESS, scottyResourceId}`.
3. POST `/youtubei/v1/upload/createvideo` `channelId` + scotty +
   `presumedShort` + title + `PRIVATE` + `isDraft: true` → `videoId`.
   Omit `context.request.attestationResponseData` (BotGuard). Live 403 →
   recapture.
4. Poll POST `/youtubei/v1/upload/feedback` `{continuations:[token]}` until
   `UPLOAD_STATUS_SUCCESS` / “Pronto para assistir”. Default 30×2s. Exhausted
   → `{pending:true, videoId}`; do not reuse the same `frontendUploadId`.
5. Edit/publish via `metadata_update` `flowType: MDE_FLOW_TYPE_UPLOAD`.
   Publish = `privacyState.newPrivacy: PUBLIC` +
   `draftState.operation: MDE_DRAFT_STATE_UPDATE_OPERATION_REMOVE_DRAFT_STATE`.

## Compact

- me: `channelId`, `title`, `handle`, `customThumbnails`
- video: `videoId`, `title`, `privacy`, `isDraft`, `isShort`,
  `durationSeconds`, `url`, `publishedAt`, `viewCount`
- upload: `videoId`, `title`, `privacy`, `isDraft`, `isShort`, `url`
  (+ `pending`, `message` when processing)
- published: same as video with `privacy` and `isDraft: false`

No cookie, SAPISID, visitor, delegation, attestation.

## Stack

Node 22 ESM, `@modelcontextprotocol/sdk`, zod, `node --test` + faker.
`fetchImpl` injected. MCP stdio name `youtube-studio`. Package
`youtube-studio-mcp`.
