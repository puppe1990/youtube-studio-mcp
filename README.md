# youtube-studio-mcp

Stdio MCP that controls a logged-in YouTube Studio session: the channel,
video list, one video ficha, resumable upload, metadata edit, and publish.

[![CI](https://github.com/puppe1990/youtube-studio-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/puppe1990/youtube-studio-mcp/actions/workflows/ci.yml)

It talks to logged-in `studio.youtube.com` (Innertube WEB_CREATOR client 62).
Node 22+. Sibling of [instagram-mcp](https://github.com/puppe1990/instagram-mcp).
Comments stay in [yt-md](https://github.com/puppe1990/yt-md). Official YouTube
Data API v3 stays out.

## Install

```bash
git clone https://github.com/puppe1990/youtube-studio-mcp.git
cd youtube-studio-mcp
npm ci
node --max-http-header-size=65536 src/index.js
```

## Auth

Cookie of a logged-in `studio.youtube.com` session:

- env `YT_COOKIE`, or
- `~/.config/youtube-studio/config.json` (`cookie`, mode `0600`)

Env wins when it is non-empty. The cookie must include `SAPISID` (Studio
sends `Authorization: SAPISIDHASH`). Do not commit the file. Do not put the
cookie in `config.toml` / `mcp.json`. Recapture: cookie-recapture
`--profile youtube-studio`.

Write hops omit BotGuard attestation. A live 403 after a cookie refresh
usually means the Studio page needs a recapture.

## Tools

| Tool         | Auth | Notes                                                 |
| ------------ | ---- | ----------------------------------------------------- |
| `yt_me`      | yes  | signed-in channel (no email)                          |
| `yt_videos`  | yes  | list; `shorts` true = Shorts, false = longs           |
| `yt_video`   | yes  | one ficha (`/watch` `/shorts` `/video` or 11-char id) |
| `yt_upload`  | yes  | resumable mp4 → PRIVATE draft — explicit ask          |
| `yt_edit`    | yes  | title / description / made-for-kids — explicit ask    |
| `yt_publish` | yes  | `PUBLIC` + remove draft — explicit ask                |

Upload: `yt_upload` with a local mp4 (`shorts: true` for a Short). Default
poll is 30×2s. If the tool returns `pending: true`, do not upload the same
file again — check `yt_video`. Then `yt_edit` and `yt_publish`. Comments
stay in yt-md. Custom thumbnail, analytics, delete, playlists stay out.

## Test

```bash
npm ci
npm test
npm run ci
```

Tests inject `fetchImpl` and never hit live YouTube.
