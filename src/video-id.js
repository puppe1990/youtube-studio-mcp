const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/

function invalidVideoId(value) {
  return `videoId inválido: ${value} (esperado URL /watch?v=|/shorts/|/video/ ou 11 caracteres)`
}

function idFromPath(pathname, prefix) {
  const parts = String(pathname || '')
    .split('/')
    .filter(Boolean)
  const index = parts.indexOf(prefix)
  if (index < 0) return null
  const id = parts[index + 1]
  return VIDEO_ID_RE.test(id) ? id : null
}

function idFromUrl(raw) {
  const href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`
  let url
  try {
    url = new URL(href)
  } catch {
    return null
  }
  const fromV = url.searchParams.get('v')
  if (VIDEO_ID_RE.test(fromV)) return fromV
  if (url.hostname.replace(/^www\./, '') === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0]
    return VIDEO_ID_RE.test(id) ? id : null
  }
  return (
    idFromPath(url.pathname, 'shorts') ||
    idFromPath(url.pathname, 'video') ||
    idFromPath(url.pathname, 'embed')
  )
}

/** 11-char video id from a URL or the raw id.
 * @example parseVideoId('https://youtu.be/HumPZOJu91c')
 */
export function parseVideoId(value) {
  const raw = String(value ?? '').trim()
  if (VIDEO_ID_RE.test(raw)) return raw
  const fromUrl = raw ? idFromUrl(raw) : null
  if (fromUrl) return fromUrl
  throw new Error(invalidVideoId(raw))
}
