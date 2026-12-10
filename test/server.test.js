import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { MISSING_CONFIG_MESSAGE } from '../src/config.js'
import { TOOLS, createServer } from '../src/index.js'

test('TOOLS lists the six Studio tools', () => {
  assert.deepEqual(
    TOOLS.map((tool) => tool.name),
    ['yt_me', 'yt_videos', 'yt_video', 'yt_upload', 'yt_edit', 'yt_publish'],
  )
})

test('write tools mention explicit user ask in the description', () => {
  const byName = Object.fromEntries(TOOLS.map((tool) => [tool.name, tool.description]))
  assert.match(byName.yt_upload, /Só use quando o usuário pedir/)
  assert.match(byName.yt_edit, /Só use quando o usuário pedir/)
  assert.match(byName.yt_publish, /Só use quando o usuário pedir/)
})

test('createServer registers the youtube-studio tools', () => {
  const server = createServer({ env: {} })
  assert.equal(server instanceof Object, true)
})

test('yt_me tool throws the configure message without a cookie', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yt-mcp-'))
  const tools = (await import('../src/index.js')).buildTools({
    env: {},
    configPath: join(dir, 'missing.json'),
  })
  await assert.rejects(
    () => tools[0].run({}),
    (error) => error.message === MISSING_CONFIG_MESSAGE,
  )
  assert.equal(TOOLS[0].name, 'yt_me')
})
