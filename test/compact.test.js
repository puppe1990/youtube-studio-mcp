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
