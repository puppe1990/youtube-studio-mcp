import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { MISSING_CONFIG_MESSAGE, loadYtConfig, requireYtAuth } from '../src/config.js'
import { TEST_COOKIE, writeYtConfig } from './factories.js'

test('loadYtConfig prefers non-empty env cookie over the file', async () => {
  const configPath = await writeYtConfig({ cookie: 'SAPISID=file' })
  const loaded = await loadYtConfig({
    configPath,
    env: { YT_COOKIE: TEST_COOKIE },
  })
  assert.equal(loaded.cookie, TEST_COOKIE)
})

test('loadYtConfig reads YT_CONFIG_PATH when configPath is omitted', async () => {
  const configPath = await writeYtConfig({ cookie: TEST_COOKIE })
  const loaded = await loadYtConfig({ env: { YT_CONFIG_PATH: configPath } })
  assert.equal(loaded.cookie, TEST_COOKIE)
  assert.equal(loaded.path, configPath)
})

test('requireYtAuth throws the configure message when cookie is missing', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yt-mcp-'))
  await assert.rejects(
    () => requireYtAuth({ configPath: join(dir, 'missing.json'), env: {} }),
    (error) => error.message === MISSING_CONFIG_MESSAGE,
  )
})
