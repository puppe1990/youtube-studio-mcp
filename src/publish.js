import { loadStudioPage } from './client.js'
import { STUDIO_ORIGIN } from './constants.js'
import { metadataUpdate } from './metadata-update.js'
import { parseVideoId } from './video-id.js'
import { fetchVideo } from './video.js'
import { wrapNetwork } from './yt-http.js'

const PRIVACY = new Set(['PUBLIC', 'UNLISTED', 'PRIVATE'])

function privacyOf(value) {
  const raw = String(value || 'PUBLIC').toUpperCase()
  if (!PRIVACY.has(raw)) {
    throw new Error(`privacy inválida: ${value} (esperado PUBLIC, UNLISTED ou PRIVATE)`)
  }
  return raw
}

/** PUBLIC (or listed) + REMOVE_DRAFT. Explicit publish only.
 * @example await publishStudioVideo({ url }, opts)
 */
export async function publishStudioVideo(args, opts = {}) {
  const url = `${STUDIO_ORIGIN}/`
  try {
    const videoId = parseVideoId(args.url)
    const session = await loadStudioPage(opts)
    await metadataUpdate(
      {
        encryptedVideoId: videoId,
        privacyState: { newPrivacy: privacyOf(args.privacy) },
        draftState: {
          operation: 'MDE_DRAFT_STATE_UPDATE_OPERATION_REMOVE_DRAFT_STATE',
        },
      },
      session,
      opts,
      'não foi possível publicar',
    )
    return fetchVideo({ url: videoId }, opts)
  } catch (error) {
    wrapNetwork(error, url)
  }
}
