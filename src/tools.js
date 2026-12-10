import { editStudioVideo } from './edit.js'
import { fetchMe } from './me.js'
import { publishStudioVideo } from './publish.js'
import { uploadStudioVideo } from './upload.js'
import { fetchVideo } from './video.js'
import { fetchVideos } from './videos.js'

function deps(opts) {
  return {
    fetchImpl: opts.fetchImpl,
    configPath: opts.configPath,
    env: opts.env,
    nowMs: opts.nowMs,
    uuidImpl: opts.uuidImpl,
    sleepImpl: opts.sleepImpl,
    pollAttempts: opts.pollAttempts,
    pollMs: opts.pollMs,
    readFileImpl: opts.readFileImpl,
  }
}

/** Signed-in Studio channel.
 * @example await ytMe({}, opts)
 */
export async function ytMe(_args, opts = {}) {
  return fetchMe(deps(opts))
}

/** Creator video list. shorts true = Shorts.
 * @example await ytVideos({ shorts: true }, opts)
 */
export async function ytVideos(args = {}, opts = {}) {
  return fetchVideos(args, deps(opts))
}

/** One video ficha.
 * @example await ytVideo({ url: 'HumPZOJu91c' }, opts)
 */
export async function ytVideo(args, opts = {}) {
  return fetchVideo(args, deps(opts))
}

/** Resumable upload to a PRIVATE draft. Explicit upload only.
 * @example await ytUpload({ path: '/tmp/reel.mp4', shorts: true }, opts)
 */
export async function ytUpload(args, opts = {}) {
  return uploadStudioVideo(
    {
      filePath: args.path,
      title: args.title,
      shorts: args.shorts,
      pollAttempts: args.pollAttempts,
      pollMs: args.pollMs,
    },
    { ...deps(opts), pollAttempts: args.pollAttempts, pollMs: args.pollMs },
  )
}

/** Patch title, description or made-for-kids. Explicit edit only.
 * @example await ytEdit({ url, title: 'oi' }, opts)
 */
export async function ytEdit(args, opts = {}) {
  return editStudioVideo(args, deps(opts))
}

/** PUBLIC + REMOVE_DRAFT. Explicit publish only.
 * @example await ytPublish({ url }, opts)
 */
export async function ytPublish(args, opts = {}) {
  return publishStudioVideo(args, deps(opts))
}
