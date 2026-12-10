import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { faker } from '@faker-js/faker'

faker.seed(20261210)

export const TEST_SAPISID = 'test-sapisid'
export const TEST_COOKIE = `SAPISID=${TEST_SAPISID}; SID=sid-test; LOGIN_INFO=login-test`
export const TEST_NOW_MS = 1765400000000
export const TEST_SAPISID_TOKEN = '1765400000_e0a2162e70e6cc31dbb25f78b7c330b3746e804c_u'
export const TEST_UUID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
export const TEST_PAGE_ID = '114599617643752332703'
export const TEST_VISITOR = 'CgtTESTVISITOR'
export const TEST_DELEGATION = 'TESTDELEGATION'
export const TEST_CLIENT_VERSION = '1.20261209.01.00'
export const TEST_UPLOAD_URL = 'https://upload.youtube.com/upload/studio?id=scotty-test'
export const TEST_SCOTTY = 'scotty-resource-test'

export function fakeChannelId() {
  return `UC${faker.string.alphanumeric({ length: 22 })}`
}

export function fakeVideoId() {
  return faker.string.alphanumeric({ length: 11 })
}

export function fakeTitle() {
  return faker.lorem.words({ min: 3, max: 6 })
}

export async function writeYtConfig(payload) {
  const dir = await mkdtemp(join(tmpdir(), 'yt-mcp-'))
  const configPath = join(dir, 'config.json')
  await writeFile(configPath, `${JSON.stringify(payload)}\n`, { mode: 0o600 })
  return configPath
}

export function studioHtml({
  channelId = fakeChannelId(),
  title = 'Purple Stock',
  clientVersion = TEST_CLIENT_VERSION,
  visitorData = TEST_VISITOR,
  pageId = TEST_PAGE_ID,
  delegation = TEST_DELEGATION,
} = {}) {
  const cfg = {
    INNERTUBE_CLIENT_VERSION: clientVersion,
    INNERTUBE_CLIENT_NAME: 'WEB_CREATOR',
    CHANNEL_ID: channelId,
    VISITOR_DATA: visitorData,
    DELEGATED_SESSION_ID: pageId,
    INNERTUBE_CONTEXT: {
      client: {
        hl: 'pt',
        gl: 'BR',
        clientName: 'WEB_CREATOR',
        clientVersion,
        visitorData,
      },
      user: {
        onBehalfOfUser: pageId,
        serializedDelegationContext: delegation,
      },
    },
  }
  return `<!doctype html>
<html>
<head><title>YouTube Studio</title></head>
<body>
<script>ytcfg.set(${JSON.stringify(cfg)});</script>
<!-- ${title} -->
</body>
</html>`
}

export function channelsPayload({
  channelId = fakeChannelId(),
  title = 'Purple Stock',
  handle = '@purplestock',
  customThumbnails = 'ENABLED',
} = {}) {
  return {
    channels: [
      {
        channelId,
        title,
        channelHandle: { name: handle },
        features: { customThumbnails },
      },
    ],
  }
}

export function videoRow(overrides = {}) {
  const videoId = overrides.videoId ?? fakeVideoId()
  const isShort = overrides.isShort ?? false
  return {
    videoId,
    title: overrides.title ?? fakeTitle(),
    privacy: overrides.privacy ?? 'VIDEO_PRIVACY_PUBLIC',
    lengthSeconds: overrides.lengthSeconds ?? 35,
    timePublishedSeconds: overrides.timePublishedSeconds ?? 1765400000,
    draftState: { isDraft: overrides.isDraft ?? false },
    shorts: {
      isShortsRenderable: isShort,
      isShortsEligible: isShort,
    },
    metrics: { viewCount: overrides.viewCount ?? 12 },
    contentType: isShort ? 'CREATOR_CONTENT_TYPE_SHORTS' : 'CREATOR_CONTENT_TYPE_VIDEO',
  }
}

export function videosPayload(rows = [videoRow()]) {
  return { videos: rows }
}

export function createVideoPayload({
  videoId = fakeVideoId(),
  continuation = 'feedback-token-test',
} = {}) {
  return {
    videoId,
    contents: [
      {
        uploadFeedbackItemRenderer: {
          continuations: [{ timedContinuationData: { continuation, timeoutMs: 2000 } }],
        },
      },
    ],
  }
}

export function feedbackPayload({
  done = true,
  videoId = fakeVideoId(),
  continuation = 'feedback-token-next',
} = {}) {
  if (!done) {
    return {
      contents: [
        {
          uploadFeedbackItemRenderer: {
            uploadStatus: 'UPLOAD_STATUS_PROCESSING',
            processingProgress: {
              processingResolutionStatus: 'PROCESSING_RESOLUTION_STATUS_PROCESSING',
            },
            continuations: [{ timedContinuationData: { continuation, timeoutMs: 2000 } }],
          },
        },
      ],
    }
  }
  return {
    contents: [
      {
        uploadFeedbackItemRenderer: {
          uploadStatus: 'UPLOAD_STATUS_SUCCESS',
          watchUrl: `/watch?v=${videoId}`,
          title: { simpleText: 'Pronto para assistir' },
        },
      },
    ],
  }
}

export function updatePayload() {
  return { overallResult: { resultCode: 'UPDATE_SUCCESS' } }
}

export function jsonResponse(body, status = 200, headers = {}) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  })
}

export function htmlResponse(html, { status = 200, url, headers } = {}) {
  const response = new Response(html, {
    status,
    headers: { 'content-type': 'text/html', ...(headers || {}) },
  })
  if (url) Object.defineProperty(response, 'url', { value: url })
  return response
}

export function uploadStartResponse({ uploadUrl = TEST_UPLOAD_URL, status = 200 } = {}) {
  return new Response('{}', {
    status,
    headers: {
      'x-goog-upload-url': uploadUrl,
      'x-goog-upload-status': 'active',
      'x-goog-upload-chunk-granularity': '262144',
    },
  })
}

function headerGet(headers, name) {
  if (!headers) return null
  if (typeof headers.get === 'function') return headers.get(name)
  const wanted = name.toLowerCase()
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === wanted) return value
  }
  return null
}

function payloadFor(kind, routes, ctx) {
  const value = routes[kind]
  if (typeof value === 'function') return value(ctx)
  return value
}

function asResponse(payload, fallbackStatus = 200) {
  if (payload instanceof Response) return payload
  return jsonResponse(payload, fallbackStatus)
}

/** Fake YouTube Studio Innertube + resumable upload.
 * @example ytFetchFake({ html, channels, videos, video, uploadStart, uploadFinalize, createVideo, feedback, update })
 */
export function ytFetchFake(routes = {}) {
  const calls = []
  const fetchImpl = async (url, init = {}) => {
    const parsed = new URL(String(url))
    const method = (init.method || 'GET').toUpperCase()
    let body = null
    if (typeof init.body === 'string') {
      try {
        body = JSON.parse(init.body)
      } catch {
        body = init.body
      }
    }
    const ctx = { method, parsed, init, body, headers: init.headers || {} }
    calls.push(ctx)
    if (method === 'GET' && parsed.hostname.includes('studio.youtube.com')) {
      if (routes.htmlResponse) return routes.htmlResponse(ctx)
      return htmlResponse(routes.html ?? studioHtml(), { url: String(url) })
    }
    if (parsed.hostname === 'upload.youtube.com') {
      const command = String(headerGet(init.headers, 'x-goog-upload-command') || '')
      if (command.includes('start')) {
        const payload = payloadFor('uploadStart', routes, ctx)
        if (payload == null) return uploadStartResponse()
        if (payload instanceof Response) return payload
        return uploadStartResponse(payload)
      }
      const payload = payloadFor('uploadFinalize', routes, ctx)
      if (payload == null) {
        return jsonResponse({ status: 'STATUS_SUCCESS', scottyResourceId: TEST_SCOTTY })
      }
      return asResponse(payload)
    }
    const path = parsed.pathname
    if (path.includes('/creator/get_creator_channels')) {
      return asResponse(payloadFor('channels', routes, ctx) ?? channelsPayload())
    }
    if (path.includes('/creator/list_creator_videos')) {
      return asResponse(payloadFor('videos', routes, ctx) ?? videosPayload())
    }
    if (path.includes('/creator/get_creator_videos')) {
      const fallback = videosPayload([videoRow()])
      return asResponse(payloadFor('video', routes, ctx) ?? fallback)
    }
    if (path.includes('/upload/createvideo')) {
      return asResponse(payloadFor('createVideo', routes, ctx) ?? createVideoPayload())
    }
    if (path.includes('/upload/feedback')) {
      return asResponse(payloadFor('feedback', routes, ctx) ?? feedbackPayload())
    }
    if (path.includes('/video_manager/metadata_update')) {
      return asResponse(payloadFor('update', routes, ctx) ?? updatePayload())
    }
    return jsonResponse({ error: `unexpected ${method} ${path}` }, 599)
  }
  fetchImpl.calls = calls
  return fetchImpl
}

export function threadOpts(fetchImpl, configPath, extra = {}) {
  return {
    fetchImpl,
    configPath,
    env: {},
    nowMs: TEST_NOW_MS,
    uuidImpl: () => TEST_UUID,
    sleepImpl: async () => {},
    ...extra,
  }
}
