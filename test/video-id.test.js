import assert from 'node:assert/strict'
import test from 'node:test'

import { parseVideoId } from '../src/video-id.js'

const ID = 'HumPZOJu91c'

test('parseVideoId accepts a raw 11-character id', () => {
  assert.equal(parseVideoId(ID), ID)
})

test('parseVideoId reads watch shorts youtu.be studio and embed URLs', () => {
  assert.equal(parseVideoId(`https://www.youtube.com/watch?v=${ID}`), ID)
  assert.equal(parseVideoId(`https://www.youtube.com/shorts/${ID}`), ID)
  assert.equal(parseVideoId(`https://youtu.be/${ID}`), ID)
  assert.equal(parseVideoId(`https://studio.youtube.com/video/${ID}/edit`), ID)
  assert.equal(parseVideoId(`https://www.youtube.com/embed/${ID}`), ID)
})

test('parseVideoId throws with the received value', () => {
  awaitAssertThrows('nope')
  awaitAssertThrows('')
})

function awaitAssertThrows(value) {
  assert.throws(
    () => parseVideoId(value),
    (error) =>
      error.message ===
      `videoId inválido: ${value} (esperado URL /watch?v=|/shorts/|/video/ ou 11 caracteres)`,
  )
}
