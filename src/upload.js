import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'

import { innertubePost, loadStudioPage } from './client.js'
import { compactUpload } from './compact.js'
import {
  FEEDBACK_POLL_ATTEMPTS,
  FEEDBACK_POLL_MS,
  STUDIO_ORIGIN,
  UPLOAD_ORIGIN,
  UPLOAD_TIMEOUT_MS,
} from './constants.js'
import { readLocalBytes } from './read-local-bytes.js'
import { YtHttpError, headerGet, parseJson, requestPath, wrapNetwork, ytFetch } from './yt-http.js'

function frontendUploadId(opts) {
  const uuid = opts.uuidImpl ? opts.uuidImpl() : randomUUID()
  return `innertube_studio:${uuid}:0`
}

function titleOf(args, filePath) {
  if (args.title != null && String(args.title).trim()) return String(args.title).trim()
  return basename(filePath, '.mp4')
}

function assertMp4(filePath) {
  if (/\.mp4$/i.test(filePath)) return
  throw new Error(`formato de vídeo inválido: ${filePath} (esperado mp4)`)
}

function continuationOf(payload) {
  const match = JSON.stringify(payload || '').match(/"continuation":"([^"]+)"/)
  return match ? match[1] : null
}

function feedbackDone(payload) {
  const renderer = payload?.contents?.[0]?.uploadFeedbackItemRenderer
  if (renderer?.uploadStatus === 'UPLOAD_STATUS_SUCCESS') return true
  return /UPLOAD_STATUS_SUCCESS/.test(JSON.stringify(payload || ''))
}

function sleepMs(ms) {
  if (!ms) return Promise.resolve()
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function startResumable(fileName, byteLength, uploadId, opts) {
  const url = `${UPLOAD_ORIGIN}/upload/studio?authuser=0`
  const { response } = await ytFetch(
    url,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/x-www-form-urlencoded;charset=utf-8',
        'x-goog-upload-command': 'start',
        'x-goog-upload-protocol': 'resumable',
        'x-goog-upload-file-name': fileName,
        'x-goog-upload-header-content-length': String(byteLength),
        'x-goog-upload-header-content-type': 'video/mp4',
      },
      body: JSON.stringify({ frontendUploadId: uploadId }),
    },
    { ...opts, timeoutMs: UPLOAD_TIMEOUT_MS },
  )
  if (!response.ok) throw new YtHttpError(response.status, requestPath(url))
  const uploadUrl = headerGet(response.headers, 'x-goog-upload-url')
  if (!uploadUrl) throw new Error('upload sem x-goog-upload-url na resposta')
  return uploadUrl
}

async function finalizeResumable(uploadUrl, bytes, opts) {
  const { response, text } = await ytFetch(
    uploadUrl,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/octet-stream',
        'x-goog-upload-command': 'upload, finalize',
        'x-goog-upload-offset': '0',
      },
      body: bytes,
    },
    { ...opts, timeoutMs: UPLOAD_TIMEOUT_MS },
  )
  if (!response.ok) throw new YtHttpError(response.status, requestPath(uploadUrl))
  const json = parseJson(text) || {}
  const scotty = json.scottyResourceId
  if (json.status !== 'STATUS_SUCCESS' || !scotty) {
    throw new Error('upload sem scottyResourceId na resposta')
  }
  return scotty
}

function createBody(session, scotty, uploadId, title, shorts) {
  return {
    channelId: session.channelId,
    resourceId: { scottyResourceId: { id: scotty } },
    frontendUploadId: uploadId,
    initialMetadata: {
      title: { newTitle: title },
      privacy: { newPrivacy: 'PRIVATE' },
      draftState: { isDraft: true },
    },
    presumedShort: Boolean(shorts),
    contentLevelProtection: { enableRequiresContentLevelProtection: false },
  }
}

async function pollFeedback(created, session, opts) {
  const attempts = opts.pollAttempts ?? FEEDBACK_POLL_ATTEMPTS
  const pollMs = opts.pollMs ?? FEEDBACK_POLL_MS
  const sleep = opts.sleepImpl || sleepMs
  let payload = created
  for (let i = 0; i < attempts; i += 1) {
    const token = continuationOf(payload)
    if (!token) return feedbackDone(payload)
    if (i > 0) await sleep(pollMs)
    payload = await innertubePost('upload/feedback', { continuations: [token] }, session, opts)
    if (feedbackDone(payload)) return true
  }
  return false
}

/** Resumable Studio upload + createvideo + feedback poll. Explicit upload only.
 * @example await uploadStudioVideo({ filePath, title, shorts: true }, opts)
 */
export async function uploadStudioVideo(args, opts = {}) {
  const url = `${STUDIO_ORIGIN}/`
  try {
    const filePath = String(args.filePath ?? args.path ?? '').trim()
    const bytes = await readLocalBytes(filePath, opts.readFileImpl || readFile, {
      emptyMessage: 'caminho do vídeo é obrigatório',
      missingMessage: 'vídeo não encontrado',
    })
    assertMp4(filePath)
    const title = titleOf(args, filePath)
    const uploadId = frontendUploadId(opts)
    const session = await loadStudioPage(opts)
    const uploadUrl = await startResumable(basename(filePath), bytes.byteLength, uploadId, opts)
    const scotty = await finalizeResumable(uploadUrl, bytes, opts)
    const created = await innertubePost(
      'upload/createvideo',
      createBody(session, scotty, uploadId, title, args.shorts),
      session,
      opts,
    )
    const videoId = created?.videoId
    if (!videoId) throw new Error('upload sem videoId na resposta')
    const done = await pollFeedback(created, session, opts)
    return compactUpload({
      videoId,
      title,
      isShort: Boolean(args.shorts),
      pending: !done,
    })
  } catch (error) {
    wrapNetwork(error, url)
  }
}
