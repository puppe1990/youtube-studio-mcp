import { loadStudioPage } from './client.js'
import { STUDIO_ORIGIN } from './constants.js'
import { metadataUpdate } from './metadata-update.js'
import { parseVideoId } from './video-id.js'
import { fetchVideo } from './video.js'
import { wrapNetwork } from './yt-http.js'

function editPatch(args, videoId) {
  const patch = { encryptedVideoId: videoId }
  if (args.title != null) {
    patch.title = {
      newTitle: args.title,
      titleOperation: 'MDE_TEXT_UPDATE_OPERATION_SET',
    }
  }
  if (args.description != null) {
    patch.description = {
      newDescription: args.description,
      descriptionOperation: 'MDE_TEXT_UPDATE_OPERATION_SET',
    }
  }
  if (args.madeForKids !== undefined) {
    patch.madeForKids = {
      operation: 'MDE_MADE_FOR_KIDS_UPDATE_OPERATION_SET',
      newMfk: args.madeForKids ? 'MDE_MADE_FOR_KIDS_TYPE_MFK' : 'MDE_MADE_FOR_KIDS_TYPE_NOT_MFK',
    }
  }
  return patch
}

function hasEditField(args) {
  return args.title != null || args.description != null || args.madeForKids !== undefined
}

/** Patch title, description or made-for-kids. Explicit edit only.
 * @example await editStudioVideo({ url, title: 'oi' }, opts)
 */
export async function editStudioVideo(args, opts = {}) {
  if (!hasEditField(args)) throw new Error('informe title, description ou madeForKids')
  const url = `${STUDIO_ORIGIN}/`
  try {
    const videoId = parseVideoId(args.url)
    const session = await loadStudioPage(opts)
    await metadataUpdate(editPatch(args, videoId), session, opts)
    return fetchVideo({ url: videoId }, opts)
  } catch (error) {
    wrapNetwork(error, url)
  }
}
