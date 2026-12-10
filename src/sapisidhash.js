import { createHash } from 'node:crypto'

/** `{unix}_{sha1}_u` of `{unix} {SAPISID} {origin}` (Studio Polariz).
 * @example sapisidHash('sapisid', 'https://studio.youtube.com', Date.now())
 */
export function sapisidHash(sapisid, origin, nowMs) {
  const ts = Math.floor(Number(nowMs) / 1000)
  const digest = createHash('sha1').update(`${ts} ${sapisid} ${origin}`).digest('hex')
  return `${ts}_${digest}_u`
}

/** Authorization header form from the 2026-12-10 Studio capture.
 * @example authorizationHeader(sapisid, origin, nowMs)
 */
export function authorizationHeader(sapisid, origin, nowMs) {
  const token = sapisidHash(sapisid, origin, nowMs)
  return `SAPISIDHASH ${token} SAPISID1PHASH ${token} SAPISID3PHASH ${token}`
}
