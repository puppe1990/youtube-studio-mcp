/** SAPISID from a Cookie header. Used to build SAPISIDHASH.
 * @example sapisidFromCookie('SAPISID=abc; SID=x')
 */
export function sapisidFromCookie(cookie) {
  const match = String(cookie || '').match(/(?:^|;\s*)SAPISID=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : null
}
