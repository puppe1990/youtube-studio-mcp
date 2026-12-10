import { SESSION_EXPIRED_MESSAGE } from './constants.js'

function sliceJsonObject(text, start) {
  let depth = 0
  let inString = false
  let escape = false
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    if (inString) {
      if (escape) {
        escape = false
        continue
      }
      if (ch === '\\') {
        escape = true
        continue
      }
      if (ch === '"') inString = false
      continue
    }
    if (ch === '"') {
      inString = true
      continue
    }
    if (ch === '{') depth += 1
    else if (ch === '}') {
      depth -= 1
      if (depth === 0) return text.slice(start, i + 1)
    }
  }
  return null
}

function extractYtcfg(html) {
  const marker = 'ytcfg.set('
  const source = String(html || '')
  let from = 0
  let merged = null
  while (from < source.length) {
    const idx = source.indexOf(marker, from)
    if (idx < 0) break
    const start = source.indexOf('{', idx)
    if (start < 0) break
    const json = sliceJsonObject(source, start)
    from = start + 1
    if (!json) break
    try {
      const obj = JSON.parse(json)
      merged = { ...(merged || {}), ...obj }
    } catch {
      continue
    }
  }
  return merged
}

function asText(value) {
  return value == null ? '' : String(value)
}

/** Client/visitor/channel tokens from Studio `ytcfg.set`.
 * @example parseYtcfg(html)
 */
export function parseYtcfg(html) {
  const cfg = extractYtcfg(html)
  if (!cfg) throw new Error('página Studio sem ytcfg — recarregue o cookie')
  const client = cfg.INNERTUBE_CONTEXT?.client || {}
  const user = cfg.INNERTUBE_CONTEXT?.user || {}
  return {
    clientVersion: asText(cfg.INNERTUBE_CLIENT_VERSION || client.clientVersion),
    visitorData: asText(cfg.VISITOR_DATA || client.visitorData),
    channelId: asText(cfg.CHANNEL_ID || cfg.DELEGATED_CHANNEL_ID),
    pageId: asText(cfg.DELEGATED_SESSION_ID || user.onBehalfOfUser),
    serializedDelegationContext: asText(
      cfg.INNERTUBE_CONTEXT_SERIALIZED_DELEGATION_CONTEXT ||
        user.serializedDelegationContext ||
        cfg.SERIALIZED_DELEGATION_CONTEXT,
    ),
    hl: asText(client.hl || 'pt') || 'pt',
    gl: asText(client.gl || 'BR') || 'BR',
  }
}

export function assertLoggedInPage(html, finalUrl) {
  const href = String(finalUrl || '')
  if (/accounts\.google\.com|ServiceLogin|\/signin/i.test(href)) {
    throw new Error(SESSION_EXPIRED_MESSAGE)
  }
  if (/"logged_in"\s*:\s*false/i.test(String(html || ''))) {
    throw new Error(SESSION_EXPIRED_MESSAGE)
  }
}
