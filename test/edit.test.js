import assert from 'node:assert/strict'
import test from 'node:test'

import { editStudioVideo } from '../src/edit.js'
import {
  TEST_COOKIE,
  fakeVideoId,
  jsonResponse,
  threadOpts,
  videoRow,
  videosPayload,
  writeYtConfig,
  ytFetchFake,
} from './factories.js'

async function authed(fetchImpl) {
  const configPath = await writeYtConfig({ cookie: TEST_COOKIE })
  return threadOpts(fetchImpl, configPath)
}

test('editStudioVideo manda title description e NOT_MFK sem attestation', async () => {
  const videoId = fakeVideoId()
  const fetchImpl = ytFetchFake({
    video: videosPayload([videoRow({ videoId, isShort: true, title: 'novo título' })]),
  })
  const video = await editStudioVideo(
    {
      url: videoId,
      title: 'novo título',
      description: 'app.purplestock.com.br',
      madeForKids: false,
    },
    await authed(fetchImpl),
  )
  assert.equal(video.videoId, videoId)
  assert.equal(video.title, 'novo título')
  const update = fetchImpl.calls.find((call) =>
    call.parsed.pathname.includes('/video_manager/metadata_update'),
  )
  assert.equal(update.body.encryptedVideoId, videoId)
  assert.equal(update.body.flowType, 'MDE_FLOW_TYPE_UPLOAD')
  assert.equal(update.body.title.newTitle, 'novo título')
  assert.equal(update.body.title.titleOperation, 'MDE_TEXT_UPDATE_OPERATION_SET')
  assert.equal(update.body.description.newDescription, 'app.purplestock.com.br')
  assert.equal(update.body.madeForKids.newMfk, 'MDE_MADE_FOR_KIDS_TYPE_NOT_MFK')
  assert.equal(update.body.context?.request?.attestationResponseData, undefined)
})

test('editStudioVideo exige pelo menos um campo', async () => {
  const fetchImpl = ytFetchFake()
  await assert.rejects(
    async () => editStudioVideo({ url: fakeVideoId() }, await authed(fetchImpl)),
    (error) => error.message === 'informe title, description ou madeForKids',
  )
})

test('editStudioVideo throws when overallResult is not UPDATE_SUCCESS', async () => {
  const fetchImpl = ytFetchFake({
    update: jsonResponse({ overallResult: { resultCode: 'UPDATE_FAILED' } }),
  })
  await assert.rejects(
    async () => editStudioVideo({ url: fakeVideoId(), title: 'x' }, await authed(fetchImpl)),
    (error) => error.message === 'não foi possível editar: UPDATE_FAILED',
  )
})
