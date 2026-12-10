import { innertubePost } from './client.js'

function resultCode(payload) {
  return payload?.overallResult?.resultCode || ''
}

/** POST video_manager/metadata_update. Omit attestation (Polariz 2026-12-10).
 * @example await metadataUpdate({ encryptedVideoId, title }, session, opts)
 */
export async function metadataUpdate(
  patch,
  session,
  opts = {},
  failMessage = 'não foi possível editar',
) {
  const payload = await innertubePost(
    'video_manager/metadata_update',
    { flowType: 'MDE_FLOW_TYPE_UPLOAD', ...patch },
    session,
    opts,
  )
  const code = resultCode(payload)
  if (code !== 'UPDATE_SUCCESS') {
    throw new Error(`${failMessage}: ${code || 'sem resultCode'}`)
  }
  return payload
}
