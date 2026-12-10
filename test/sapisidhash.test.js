import assert from 'node:assert/strict'
import test from 'node:test'

import { authorizationHeader, sapisidHash } from '../src/sapisidhash.js'
import { TEST_NOW_MS, TEST_SAPISID, TEST_SAPISID_TOKEN } from './factories.js'

const ORIGIN = 'https://studio.youtube.com'

test('sapisidHash is unix_sha1_u of timestamp SAPISID origin', () => {
  assert.equal(sapisidHash(TEST_SAPISID, ORIGIN, TEST_NOW_MS), TEST_SAPISID_TOKEN)
})

test('authorizationHeader repeats the token on SAPISIDHASH 1PHASH and 3PHASH', () => {
  assert.equal(
    authorizationHeader(TEST_SAPISID, ORIGIN, TEST_NOW_MS),
    `SAPISIDHASH ${TEST_SAPISID_TOKEN} SAPISID1PHASH ${TEST_SAPISID_TOKEN} SAPISID3PHASH ${TEST_SAPISID_TOKEN}`,
  )
})
