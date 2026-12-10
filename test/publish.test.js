import assert from 'node:assert/strict'
import test from 'node:test'

import { publishStudioVideo } from '../src/publish.js'
import {
  TEST_COOKIE,
  fakeVideoId,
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

test('publishStudioVideo manda PUBLIC e REMOVE_DRAFT', async () => {
  const videoId = fakeVideoId()
  const fetchImpl = ytFetchFake({
    video: videosPayload([
      videoRow({
        videoId,
        isShort: true,
        title: 'Estoque com QR',
        privacy: 'VIDEO_PRIVACY_PUBLIC',
      }),
    ]),
  })
  const video = await publishStudioVideo({ url: videoId }, await authed(fetchImpl))
  assert.equal(video.privacy, 'PUBLIC')
  assert.equal(video.isDraft, false)
  const update = fetchImpl.calls.find((call) =>
    call.parsed.pathname.includes('/video_manager/metadata_update'),
  )
  assert.equal(update.body.privacyState.newPrivacy, 'PUBLIC')
  assert.equal(
    update.body.draftState.operation,
    'MDE_DRAFT_STATE_UPDATE_OPERATION_REMOVE_DRAFT_STATE',
  )
  assert.equal(update.body.encryptedVideoId, videoId)
  assert.equal(update.body.context?.request?.attestationResponseData, undefined)
})

test('publishStudioVideo aceita UNLISTED', async () => {
  const videoId = fakeVideoId()
  const fetchImpl = ytFetchFake({
    video: videosPayload([
      videoRow({ videoId, privacy: 'VIDEO_PRIVACY_UNLISTED', isShort: false }),
    ]),
  })
  await publishStudioVideo({ url: videoId, privacy: 'UNLISTED' }, await authed(fetchImpl))
  const update = fetchImpl.calls.find((call) =>
    call.parsed.pathname.includes('/video_manager/metadata_update'),
  )
  assert.equal(update.body.privacyState.newPrivacy, 'UNLISTED')
})
