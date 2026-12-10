import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'

export const MISSING_CONFIG_MESSAGE = 'configure YT_COOKIE ou ~/.config/youtube-studio/config.json'

export function defaultConfigPath() {
  return `${homedir()}/.config/youtube-studio/config.json`
}

function pick(envVal, fileVal) {
  const fromEnv = envVal == null ? '' : String(envVal).trim()
  if (fromEnv) return fromEnv
  const fromFile = fileVal == null ? '' : String(fileVal).trim()
  return fromFile || null
}

/** Load Studio cookie. Env wins when non-empty.
 * @example await loadYtConfig({ configPath, env: {} })
 */
export async function loadYtConfig({ configPath, env = process.env } = {}) {
  const path = configPath || env.YT_CONFIG_PATH || defaultConfigPath()
  let file = {}
  try {
    file = JSON.parse(await readFile(path, 'utf8'))
  } catch (error) {
    if (error && error.code !== 'ENOENT') throw error
  }
  return {
    cookie: pick(env.YT_COOKIE, file.cookie),
    path,
  }
}

export async function requireYtAuth(opts = {}) {
  const loaded = await loadYtConfig(opts)
  if (!loaded.cookie) {
    throw new Error(MISSING_CONFIG_MESSAGE)
  }
  return loaded
}
