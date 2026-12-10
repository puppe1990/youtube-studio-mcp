import assert from 'node:assert/strict'
import test from 'node:test'

import { SESSION_EXPIRED_MESSAGE } from '../src/constants.js'
import { YtHttpError, parseJson, wrapNetwork } from '../src/yt-http.js'

test('parseJson returns the object or null', () => {
  assert.deepEqual(parseJson('{"ok":true}'), { ok: true })
  assert.equal(parseJson('not-json'), null)
})

test('wrapNetwork maps fetch TypeError to YouTube Studio indisponível', () => {
  assert.throws(
    () => wrapNetwork(new TypeError('fetch failed'), 'https://studio.youtube.com/'),
    (error) => error.message === 'YouTube Studio indisponível em https://studio.youtube.com/',
  )
})

test('wrapNetwork rethrows YtHttpError unchanged', () => {
  const error = new YtHttpError(500, '/youtubei/v1/creator/get_creator_channels')
  assert.throws(
    () => wrapNetwork(error, 'https://studio.youtube.com/'),
    (caught) => caught === error,
  )
})

test('wrapNetwork rethrows session expired unchanged', () => {
  assert.throws(
    () => wrapNetwork(new Error(SESSION_EXPIRED_MESSAGE), 'https://studio.youtube.com/'),
    (error) => error.message === SESSION_EXPIRED_MESSAGE,
  )
})
