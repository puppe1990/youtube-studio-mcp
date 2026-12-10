import { innertubePost, loadStudioPage } from './client.js'
import { compactVideo } from './compact.js'
import { STUDIO_ORIGIN, VIDEO_MASK } from './constants.js'
import { parseVideoId } from './video-id.js'
import { wrapNetwork } from './yt-http.js'

/** One video ficha from get_creator_videos.
 * @example await fetchVideo({ url: 'HumPZOJu91c' }, opts)
 */
export async function fetchVideo(args, opts = {}) {
  const url = `${STUDIO_ORIGIN}/`
  try {
    const videoId = parseVideoId(args.url)
    const session = await loadStudioPage(opts)
    const payload = await innertubePost(
      'creator/get_creator_videos',
      { failOnError: true, videoIds: [videoId], mask: VIDEO_MASK },
      session,
      opts,
    )
    const row = Array.isArray(payload?.videos) ? payload.videos[0] : payload?.video
    return compactVideo(row || {})
  } catch (error) {
    wrapNetwork(error, url)
  }
}
