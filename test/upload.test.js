import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { uploadStudioVideo } from '../src/upload.js'
import {
  TEST_COOKIE,
  TEST_SCOTTY,
  TEST_UUID,
  createVideoPayload,
  fakeChannelId,
  fakeVideoId,
  feedbackPayload,
  jsonResponse,
  studioHtml,
  threadOpts,
  writeYtConfig,
  ytFetchFake,
} from './factories.js'

async function authed(fetchImpl, extra = {}) {
  const configPath = await writeYtConfig({ cookie: TEST_COOKIE })
  return threadOpts(fetchImpl, configPath, extra)
}

async function mp4Path() {
  const dir = await mkdtemp(join(tmpdir(), 'yt-mcp-mp4-'))
  const path = join(dir, 'reel.mp4')
  await writeFile(path, Buffer.from('ftypfake-mp4-bytes'))
  return path
}

test('uploadStudioVideo sobe start+finalize+createvideo+poll sem attestation', async () => {
  const channelId = fakeChannelId()
  const videoId = fakeVideoId()
  const fetchImpl = ytFetchFake({
    html: studioHtml({ channelId }),
    createVideo: createVideoPayload({ videoId }),
    feedback: feedbackPayload({ done: true, videoId }),
  })
  const path = await mp4Path()
  const result = await uploadStudioVideo(
    { filePath: path, title: 'Estoque com QR no celular', shorts: true },
    await authed(fetchImpl),
  )
  assert.equal(result.videoId, videoId)
  assert.equal(result.title, 'Estoque com QR no celular')
  assert.equal(result.privacy, 'PRIVATE')
  assert.equal(result.isDraft, true)
  assert.equal(result.isShort, true)
  assert.equal(result.url, `https://www.youtube.com/shorts/${videoId}`)
  assert.equal(Object.prototype.hasOwnProperty.call(result, 'pending'), false)

  const start = fetchImpl.calls.find((call) => {
    const command = String(call.headers['x-goog-upload-command'] || '')
    return call.parsed.hostname === 'upload.youtube.com' && command.includes('start')
  })
  assert.equal(start.body.frontendUploadId, `innertube_studio:${TEST_UUID}:0`)
  assert.equal(start.headers['x-goog-upload-protocol'], 'resumable')

  const finalize = fetchImpl.calls.find((call) =>
    String(call.headers['x-goog-upload-command'] || '').includes('finalize'),
  )
  assert.equal(finalize.headers['x-goog-upload-offset'], '0')

  const create = fetchImpl.calls.find((call) =>
    call.parsed.pathname.includes('/upload/createvideo'),
  )
  assert.equal(create.body.channelId, channelId)
  assert.equal(create.body.resourceId.scottyResourceId.id, TEST_SCOTTY)
  assert.equal(create.body.presumedShort, true)
  assert.equal(create.body.initialMetadata.privacy.newPrivacy, 'PRIVATE')
  assert.equal(create.body.initialMetadata.draftState.isDraft, true)
  assert.equal(create.body.initialMetadata.title.newTitle, 'Estoque com QR no celular')
  assert.equal(create.body.context?.request?.attestationResponseData, undefined)
  const dumped = JSON.stringify(create.body)
  assert.equal(dumped.includes('attestation'), false)
})

test('uploadStudioVideo devolve pending quando o poll esgota', async () => {
  const videoId = fakeVideoId()
  const fetchImpl = ytFetchFake({
    createVideo: createVideoPayload({ videoId }),
    feedback: feedbackPayload({ done: false, videoId }),
  })
  const result = await uploadStudioVideo(
    { filePath: await mp4Path(), title: 'ainda processando', shorts: true },
    await authed(fetchImpl, { pollAttempts: 2, pollMs: 0 }),
  )
  assert.equal(result.pending, true)
  assert.equal(result.videoId, videoId)
  assert.equal(result.message, 'processamento ainda em andamento')
})

test('uploadStudioVideo rejeita path vazio', async () => {
  const fetchImpl = ytFetchFake()
  await assert.rejects(
    async () => uploadStudioVideo({ filePath: '  ' }, await authed(fetchImpl)),
    (error) => error.message === 'caminho do vídeo é obrigatório',
  )
})

test('uploadStudioVideo rejeita arquivo que não é mp4', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yt-mcp-txt-'))
  const path = join(dir, 'notes.txt')
  await writeFile(path, Buffer.from('hello'))
  const fetchImpl = ytFetchFake()
  await assert.rejects(
    async () => uploadStudioVideo({ filePath: path }, await authed(fetchImpl)),
    (error) => error.message === `formato de vídeo inválido: ${path} (esperado mp4)`,
  )
})

test('uploadStudioVideo throws when createvideo omits videoId', async () => {
  const fetchImpl = ytFetchFake({
    createVideo: jsonResponse({ contents: [] }),
  })
  await assert.rejects(
    async () =>
      uploadStudioVideo({ filePath: await mp4Path(), title: 'falhou' }, await authed(fetchImpl)),
    (error) => error.message === 'upload sem videoId na resposta',
  )
})
