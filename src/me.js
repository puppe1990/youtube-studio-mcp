import { innertubePost, loadStudioPage } from './client.js'
import { compactMe } from './compact.js'
import { CHANNEL_MASK, STUDIO_ORIGIN } from './constants.js'
import { wrapNetwork } from './yt-http.js'

/** Signed-in Studio channel from get_creator_channels.
 * @example await fetchMe({ fetchImpl, configPath, env: {} })
 */
export async function fetchMe(opts = {}) {
  const url = `${STUDIO_ORIGIN}/`
  try {
    const session = await loadStudioPage(opts)
    const payload = await innertubePost(
      'creator/get_creator_channels',
      { channelIds: [session.channelId], mask: CHANNEL_MASK },
      session,
      opts,
    )
    return compactMe(payload)
  } catch (error) {
    wrapNetwork(error, url)
  }
}
