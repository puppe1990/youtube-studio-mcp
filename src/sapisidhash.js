import { createHash } from 'node:crypto'

/** `{unix}_{sha1}` of `{unix} {SAPISID} {origin}`.
 * Live Innertube 401s the Polariz `_u` + 1PHASH/3PHASH form.
 * @example sapisidHash('sapisid', 'https://studio.youtube.com', Date.now())
 */
export function sapisidHash(sapisid, origin, nowMs) {
  const ts = Math.floor(Number(nowMs) / 1000)
  const digest = createHash('sha1').update(`${ts} ${sapisid} ${origin}`).digest('hex')
  return `${ts}_${digest}`
}

/** Authorization header accepted by studio.youtube.com WEB_CREATOR.
 * @example authorizationHeader(sapisid, origin, nowMs)
 */
export function authorizationHeader(sapisid, origin, nowMs) {
  return `SAPISIDHASH ${sapisidHash(sapisid, origin, nowMs)}`
}
