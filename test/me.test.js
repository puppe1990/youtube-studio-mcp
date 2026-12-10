import assert from 'node:assert/strict'
import test from 'node:test'

import { fetchMe } from '../src/me.js'
import {
  TEST_COOKIE,
  TEST_SAPISID_TOKEN,
  channelsPayload,
  fakeChannelId,
  jsonResponse,
  studioHtml,
  threadOpts,
  writeYtConfig,
  ytFetchFake,
} from './factories.js'

async function authed(fetchImpl, extra = {}) {
  const configPath = await writeYtConfig({ cookie: TEST_COOKIE })
  return threadOpts(fetchImpl, configPath, extra)
}

test('fetchMe compacta o canal e manda SAPISIDHASH no Innertube', async () => {
  const channelId = fakeChannelId()
  const fetchImpl = ytFetchFake({
    html: studioHtml({ channelId, title: 'Purple Stock' }),
    channels: channelsPayload({ channelId, title: 'Purple Stock', handle: '@purplestock' }),
  })
  const me = await fetchMe(await authed(fetchImpl))
  assert.equal(me.channelId, channelId)
  assert.equal(me.title, 'Purple Stock')
  assert.equal(me.handle, '@purplestock')
  assert.equal(me.customThumbnails, true)
  const dumped = JSON.stringify(me)
  assert.equal(dumped.includes(TEST_COOKIE), false)
  assert.equal(dumped.includes(TEST_SAPISID_TOKEN), false)
  const innertube = fetchImpl.calls.find((call) =>
    call.parsed.pathname.includes('/creator/get_creator_channels'),
  )
  assert.equal(innertube.method, 'POST')
  assert.match(String(innertube.headers.authorization), /SAPISIDHASH/)
  assert.equal(String(innertube.headers.authorization).includes(TEST_SAPISID_TOKEN), true)
  assert.equal(innertube.body.channelIds[0], channelId)
  assert.equal(String(innertube.headers['x-youtube-client-name']), '62')
  assert.deepEqual(innertube.body.mask.features, { all: true })
  assert.equal(innertube.body.mask.features.customThumbnails, undefined)
})

test('fetchMe throws when the channel list is empty', async () => {
  const fetchImpl = ytFetchFake({
    channels: jsonResponse({ channels: [] }),
  })
  await assert.rejects(
    async () => fetchMe(await authed(fetchImpl)),
    (error) => error.message === 'canal sem channelId na resposta',
  )
})
