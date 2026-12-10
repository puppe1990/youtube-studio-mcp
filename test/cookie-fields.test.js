import assert from 'node:assert/strict'
import test from 'node:test'

import { sapisidFromCookie } from '../src/cookie-fields.js'
import { TEST_COOKIE, TEST_SAPISID } from './factories.js'

test('sapisidFromCookie reads SAPISID from the cookie string', () => {
  assert.equal(sapisidFromCookie(TEST_COOKIE), TEST_SAPISID)
})

test('sapisidFromCookie returns null when SAPISID is missing', () => {
  assert.equal(sapisidFromCookie('SID=only'), null)
  assert.equal(sapisidFromCookie(''), null)
})
