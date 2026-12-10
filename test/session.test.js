import assert from 'node:assert/strict'
import test from 'node:test'

import { SESSION_EXPIRED_MESSAGE } from '../src/constants.js'
import { assertLoggedInPage, parseYtcfg } from '../src/session.js'
import {
  TEST_CLIENT_VERSION,
  TEST_DELEGATION,
  TEST_PAGE_ID,
  TEST_VISITOR,
  fakeChannelId,
  studioHtml,
} from './factories.js'

test('parseYtcfg reads client version visitor channel pageId and delegation', () => {
  const channelId = fakeChannelId()
  const tokens = parseYtcfg(studioHtml({ channelId }))
  assert.equal(tokens.clientVersion, TEST_CLIENT_VERSION)
  assert.equal(tokens.visitorData, TEST_VISITOR)
  assert.equal(tokens.channelId, channelId)
  assert.equal(tokens.pageId, TEST_PAGE_ID)
  assert.equal(tokens.serializedDelegationContext, TEST_DELEGATION)
  assert.equal(tokens.hl, 'pt')
  assert.equal(tokens.gl, 'BR')
})

test('parseYtcfg reads INNERTUBE_CONTEXT_SERIALIZED_DELEGATION_CONTEXT', () => {
  const html = `<!doctype html><script>ytcfg.set(${JSON.stringify({
    INNERTUBE_CLIENT_VERSION: TEST_CLIENT_VERSION,
    CHANNEL_ID: fakeChannelId(),
    VISITOR_DATA: TEST_VISITOR,
    DELEGATED_SESSION_ID: TEST_PAGE_ID,
    INNERTUBE_CONTEXT_SERIALIZED_DELEGATION_CONTEXT: 'TOPLEVELDELEGATION',
    INNERTUBE_CONTEXT: { client: { hl: 'pt', gl: 'BR' }, user: { onBehalfOfUser: TEST_PAGE_ID } },
  })});</script>`
  const tokens = parseYtcfg(html)
  assert.equal(tokens.serializedDelegationContext, 'TOPLEVELDELEGATION')
})

test('parseYtcfg throws when ytcfg.set is missing', () => {
  assert.throws(
    () => parseYtcfg('<html></html>'),
    (error) => error.message === 'página Studio sem ytcfg — recarregue o cookie',
  )
})

test('assertLoggedInPage throws on Google login redirect', () => {
  assert.throws(
    () =>
      assertLoggedInPage(
        '<html></html>',
        'https://accounts.google.com/ServiceLogin?service=youtube',
      ),
    (error) => error.message === SESSION_EXPIRED_MESSAGE,
  )
})
