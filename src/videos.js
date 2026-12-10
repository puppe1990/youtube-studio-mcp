import { innertubePost, loadStudioPage } from './client.js'
import { compactVideo } from './compact.js'
import { DEFAULT_PAGE_SIZE, STUDIO_ORIGIN, VIDEO_MASK } from './constants.js'
import { wrapNetwork } from './yt-http.js'

function shortsFilter(shorts) {
  const shortsType = { contentTypeIs: { value: 'CREATOR_CONTENT_TYPE_SHORTS' } }
  if (shorts === true) {
    return { and: { operands: [shortsType] } }
  }
  if (shorts === false) {
    return { and: { operands: [{ not: { operand: shortsType } }] } }
  }
  return undefined
}

function listBody(args) {
  const body = {
    pageSize: args.limit || DEFAULT_PAGE_SIZE,
    order: 'VIDEO_ORDER_DISPLAY_TIME_DESC',
    mask: VIDEO_MASK,
  }
  const filter = shortsFilter(args.shorts)
  if (filter) body.filter = filter
  return body
}

/** Creator content list. shorts true = Shorts, false = longs, omit = all.
 * @example await fetchVideos({ shorts: true }, opts)
 */
export async function fetchVideos(args = {}, opts = {}) {
  const url = `${STUDIO_ORIGIN}/`
  try {
    const session = await loadStudioPage(opts)
    const payload = await innertubePost(
      'creator/list_creator_videos',
      listBody(args),
      session,
      opts,
    )
    const rows = Array.isArray(payload?.videos) ? payload.videos : []
    return { videos: rows.map(compactVideo) }
  } catch (error) {
    wrapNetwork(error, url)
  }
}
