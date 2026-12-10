import assert from 'node:assert/strict'
import test from 'node:test'

import { compactMe, compactPublished, compactUpload, compactVideo } from '../src/compact.js'
import { channelsPayload, fakeChannelId, fakeVideoId, videoRow } from './factories.js'

test('compactMe keeps public fields', () => {
  const channelId = fakeChannelId()
  const me = compactMe(
    channelsPayload({ channelId, title: 'Purple Stock', handle: '@purplestock' }),
  )
  assert.deepEqual(me, {
    channelId,
    title: 'Purple Stock',
    handle: '@purplestock',
    customThumbnails: true,
  })
})

test('compactMe treats CREATOR_FEATURE_STATUS_ENABLED as customThumbnails', () => {
  const channelId = fakeChannelId()
  const me = compactMe({
    channels: [
      {
        channelId,
        title: 'Purple Stock',
        features: { customThumbnails: { status: 'CREATOR_FEATURE_STATUS_ENABLED' } },
      },
    ],
  })
  assert.equal(me.customThumbnails, true)
  assert.equal(me.handle, null)
})

test('compactMe throws when channelId is missing', () => {
  assert.throws(
    () => compactMe({ channels: [{ title: 'x' }] }),
    (error) => error.message === 'canal sem channelId na resposta',
  )
})

test('compactVideo builds watch or shorts URL', () => {
  const longId = fakeVideoId()
  const shortId = fakeVideoId()
  const longVideo = compactVideo(videoRow({ videoId: longId, isShort: false, title: 'longo' }))
  assert.equal(longVideo.videoId, longId)
  assert.equal(longVideo.url, `https://www.youtube.com/watch?v=${longId}`)
  assert.equal(longVideo.isShort, false)
  assert.equal(longVideo.privacy, 'PUBLIC')
  const shortVideo = compactVideo(videoRow({ videoId: shortId, isShort: true, title: 'curto' }))
  assert.equal(shortVideo.url, `https://www.youtube.com/shorts/${shortId}`)
  assert.equal(shortVideo.isShort, true)
})

test('compactVideo reads draftStatus and publicMetrics from Studio', () => {
  const videoId = fakeVideoId()
  const video = compactVideo({
    videoId,
    title: 'Controle de estoque',
    privacy: 'VIDEO_PRIVACY_PUBLIC',
    lengthSeconds: '189',
    timePublishedSeconds: '1763567255',
    draftStatus: 'DRAFT_STATUS_NONE',
    contentType: 'CREATOR_CONTENT_TYPE_VIDEO',
    publicMetrics: { viewCount: 99 },
  })
  assert.equal(video.isDraft, false)
  assert.equal(video.durationSeconds, 189)
  assert.equal(video.viewCount, 99)
  assert.equal(video.isShort, false)
})

test('compactVideo throws when videoId is missing', () => {
  assert.throws(
    () => compactVideo({ title: 'x' }),
    (error) => error.message === 'vídeo sem videoId na resposta',
  )
})

test('compactUpload keeps pending when processing is unfinished', () => {
  const videoId = fakeVideoId()
  assert.deepEqual(compactUpload({ videoId, title: 'oi', isShort: true, pending: true }), {
    videoId,
    title: 'oi',
    privacy: 'PRIVATE',
    isDraft: true,
    isShort: true,
    url: `https://www.youtube.com/shorts/${videoId}`,
    pending: true,
    message: 'processamento ainda em andamento',
  })
})

test('compactPublished builds a public URL', () => {
  const videoId = fakeVideoId()
  const published = compactPublished({ videoId, title: 'oi', isShort: false })
  assert.equal(published.privacy, 'PUBLIC')
  assert.equal(published.isDraft, false)
  assert.equal(published.url, `https://www.youtube.com/watch?v=${videoId}`)
})
