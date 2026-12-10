import { requireYtAuth } from './config.js'
import {
  CHROME_UA,
  DEFAULT_TIMEOUT_MS,
  MISSING_SAPISID_MESSAGE,
  SESSION_EXPIRED_MESSAGE,
  STUDIO_ORIGIN,
} from './constants.js'
import { sapisidFromCookie } from './cookie-fields.js'
import { authorizationHeader } from './sapisidhash.js'

export class YtHttpError extends Error {
  constructor(status, path) {
    super(`HTTP ${status} ${path}`)
    this.name = 'YtHttpError'
    this.status = status
    this.path = path
  }
}

export function requestPath(url) {
  try {
    return new URL(String(url)).pathname
  } catch {
    return String(url)
  }
}

function isNetworkError(error) {
  if (error?.name === 'AbortError') return true
  if (error instanceof TypeError) return true
  return /fetch failed|ECONNREFUSED|ENOTFOUND/i.test(String(error?.message || ''))
}

async function timedFetch(fetchImpl, url, init, timeoutMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetchImpl(url, { ...init, signal: controller.signal })
  } finally {
    clearTimeout(timer)
  }
}

export function nowMsOf(opts) {
  return opts.nowMs ?? Date.now()
}

export function baseHeaders(auth, extra = {}, opts = {}) {
  const sapisid = sapisidFromCookie(auth.cookie)
  if (!sapisid) throw new Error(MISSING_SAPISID_MESSAGE)
  return {
    accept: '*/*',
    origin: STUDIO_ORIGIN,
    referer: `${STUDIO_ORIGIN}/`,
    'user-agent': CHROME_UA,
    cookie: auth.cookie,
    authorization: authorizationHeader(sapisid, STUDIO_ORIGIN, nowMsOf(opts)),
    'x-goog-authuser': '0',
    ...extra,
  }
}

function throwIfExpired(response) {
  const href = String(response.url || '')
  if (response.status === 401 || response.status === 403) {
    throw new Error(SESSION_EXPIRED_MESSAGE)
  }
  if (/accounts\.google\.com|ServiceLogin|\/signin/i.test(href)) {
    throw new Error(SESSION_EXPIRED_MESSAGE)
  }
}

/** Parse a JSON body; null when it is not JSON.
 * @example parseJson('{"ok":true}')
 */
export function parseJson(raw) {
  try {
    return JSON.parse(String(raw || ''))
  } catch {
    return null
  }
}

export function headerGet(headers, name) {
  if (!headers) return null
  if (typeof headers.get === 'function') return headers.get(name)
  const wanted = name.toLowerCase()
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === wanted) return value
  }
  return null
}

/** Cookie-authed fetch with timeout and session-expired mapping.
 * @example const { response, text } = await ytFetch(url, { method: 'GET' }, opts)
 */
export async function ytFetch(url, init, opts = {}) {
  const auth = await requireYtAuth(opts)
  const fetchImpl = opts.fetchImpl || fetch
  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const headers = baseHeaders(auth, init.headers || {}, opts)
  const response = await timedFetch(fetchImpl, url, { ...init, headers }, timeoutMs)
  const text = await response.text()
  throwIfExpired(response)
  return { auth, response, text }
}

/** Re-throw domain errors; map network failures to a URL-bearing message.
 * @example wrapNetwork(error, 'https://studio.youtube.com/')
 */
export function wrapNetwork(error, url) {
  if (error instanceof YtHttpError) throw error
  if (error?.message === SESSION_EXPIRED_MESSAGE) throw error
  if (error instanceof Error && error.message && !isNetworkError(error)) throw error
  if (isNetworkError(error)) {
    throw new Error(`YouTube Studio indisponível em ${url}`, { cause: error })
  }
  throw error
}
