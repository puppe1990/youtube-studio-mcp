import { CHROME_UA, CLIENT_NAME, CLIENT_NAME_HEADER, STUDIO_ORIGIN } from './constants.js'
import { YtHttpError, headerGet, parseJson, requestPath, ytFetch } from './yt-http.js'
import { assertLoggedInPage, parseYtcfg } from './session.js'

function innertubeContext(session) {
  const user = { onBehalfOfUser: session.pageId }
  if (session.serializedDelegationContext) {
    user.serializedDelegationContext = session.serializedDelegationContext
  }
  return {
    client: {
      clientName: CLIENT_NAME,
      clientVersion: session.clientVersion,
      hl: session.hl || 'pt',
      gl: session.gl || 'BR',
      userAgent: CHROME_UA,
    },
    user,
  }
}

function innertubeHeaders(session) {
  const headers = {
    'content-type': 'application/json',
    'x-origin': STUDIO_ORIGIN,
    'x-youtube-client-name': CLIENT_NAME_HEADER,
    'x-youtube-client-version': session.clientVersion,
    'x-goog-visitor-id': session.visitorData,
    'x-goog-pageid': session.pageId,
  }
  if (session.serializedDelegationContext) {
    headers['x-youtube-delegation-context'] = session.serializedDelegationContext
  }
  return headers
}

function pageSession(tokens, auth, url, html) {
  return { ...tokens, cookie: auth.cookie, url, html }
}

/** GET Studio HTML and pull ytcfg tokens.
 * @example await loadStudioPage({ fetchImpl, configPath, env: {} })
 */
export async function loadStudioPage(opts = {}) {
  const url = `${STUDIO_ORIGIN}/`
  const {
    auth,
    response,
    text: html,
  } = await ytFetch(url, { method: 'GET', headers: { accept: 'text/html' } }, opts)
  assertLoggedInPage(html, response.url)
  if (!response.ok) throw new YtHttpError(response.status, requestPath(url))
  const tokens = parseYtcfg(html)
  return pageSession(tokens, auth, url, html)
}

function innertubeJson(response, raw, path) {
  if (!response.ok) throw new YtHttpError(response.status, path)
  const json = parseJson(raw)
  if (!json) throw new Error('resposta JSON inválida')
  return json
}

/** POST studio.youtube.com/youtubei/v1/{endpoint}?alt=json as WEB_CREATOR.
 * @example await innertubePost('creator/get_creator_channels', { channelIds }, session, opts)
 */
export async function innertubePost(endpoint, payload, session, opts = {}) {
  const path = `/youtubei/v1/${endpoint}`
  const url = `${STUDIO_ORIGIN}${path}?alt=json`
  const { response, text: raw } = await ytFetch(
    url,
    {
      method: 'POST',
      headers: innertubeHeaders(session),
      body: JSON.stringify({ ...payload, context: innertubeContext(session) }),
    },
    opts,
  )
  return innertubeJson(response, raw, path)
}

export function uploadHeaderGet(response, name) {
  return headerGet(response.headers, name)
}
