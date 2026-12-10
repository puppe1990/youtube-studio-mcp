import assert from 'node:assert/strict'
import test from 'node:test'

import { fetchVideos } from '../src/videos.js'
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

test('fetchVideos lista longs e exclui CREATOR_CONTENT_TYPE_SHORTS', async () => {
  const videoId = fakeVideoId()
  const fetchImpl = ytFetchFake({
    videos: videosPayload([videoRow({ videoId, isShort: false, title: 'walkthrough' })]),
  })
  const result = await fetchVideos({ shorts: false }, await authed(fetchImpl))
  assert.equal(result.videos.length, 1)
  assert.equal(result.videos[0].videoId, videoId)
  assert.equal(result.videos[0].isShort, false)
  const call = fetchImpl.calls.find((item) =>
    item.parsed.pathname.includes('/creator/list_creator_videos'),
  )
  const predicate = call.body.filter.and.predicates[0]
  assert.equal(predicate.not.contentTypeIs, 'CREATOR_CONTENT_TYPE_SHORTS')
  assert.equal(call.body.order, 'VIDEO_ORDER_DISPLAY_TIME_DESC')
})

test('fetchVideos lista shorts com contentTypeIs SHORTS', async () => {
  const videoId = fakeVideoId()
  const fetchImpl = ytFetchFake({
    videos: videosPayload([videoRow({ videoId, isShort: true, title: 'reel' })]),
  })
  const result = await fetchVideos({ shorts: true }, await authed(fetchImpl))
  assert.equal(result.videos[0].url, `https://www.youtube.com/shorts/${videoId}`)
  const call = fetchImpl.calls.find((item) =>
    item.parsed.pathname.includes('/creator/list_creator_videos'),
  )
  assert.equal(call.body.filter.and.predicates[0].contentTypeIs, 'CREATOR_CONTENT_TYPE_SHORTS')
})
