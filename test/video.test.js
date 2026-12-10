import assert from 'node:assert/strict'
import test from 'node:test'

import { fetchVideo } from '../src/video.js'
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

test('fetchVideo lê a ficha por URL e manda videoIds', async () => {
  const videoId = fakeVideoId()
  const fetchImpl = ytFetchFake({
    video: videosPayload([videoRow({ videoId, isShort: true, title: 'Estoque com QR' })]),
  })
  const video = await fetchVideo(
    { url: `https://www.youtube.com/shorts/${videoId}` },
    await authed(fetchImpl),
  )
  assert.equal(video.videoId, videoId)
  assert.equal(video.title, 'Estoque com QR')
  assert.equal(video.isShort, true)
  const call = fetchImpl.calls.find((item) =>
    item.parsed.pathname.includes('/creator/get_creator_videos'),
  )
  assert.deepEqual(call.body.videoIds, [videoId])
  assert.equal(call.body.failOnError, true)
})
