import { WATCH_ORIGIN } from './constants.js'

function asText(value) {
  return value == null ? '' : String(value)
}

function privacyOf(row) {
  const raw = asText(row?.privacy || row?.privacyStatus || row?.status?.privacy)
  if (/UNLISTED/i.test(raw)) return 'UNLISTED'
  if (/PUBLIC/i.test(raw)) return 'PUBLIC'
  if (/PRIVATE/i.test(raw)) return 'PRIVATE'
  return raw || 'PRIVATE'
}

function isShortOf(row) {
  if (row?.isShort === true) return true
  if (row?.shorts?.isShortsRenderable || row?.shorts?.isShortsEligible) return true
  return row?.contentType === 'CREATOR_CONTENT_TYPE_SHORTS'
}

export function videoUrl(videoId, isShort) {
  if (isShort) return `${WATCH_ORIGIN}/shorts/${videoId}`
  return `${WATCH_ORIGIN}/watch?v=${videoId}`
}

function customThumbnailsOf(channel) {
  const flag = channel?.features?.customThumbnails
  if (flag === 'ENABLED' || flag === true) return true
  return Boolean(flag?.enabled)
}

/** Signed-in Studio channel without PII.
 * @example compactMe({ channels: [{ channelId, title }] })
 */
export function compactMe(payload) {
  const channel = payload?.channels?.[0]
  const channelId = asText(channel?.channelId).trim()
  if (!channelId) throw new Error('canal sem channelId na resposta')
  return {
    channelId,
    title: asText(channel?.title),
    handle: asText(channel?.channelHandle?.name || channel?.handle).trim() || null,
    customThumbnails: customThumbnailsOf(channel),
  }
}

/** One Studio video row.
 * @example compactVideo({ videoId, title, privacy: 'VIDEO_PRIVACY_PUBLIC' })
 */
export function compactVideo(row) {
  const videoId = asText(row?.videoId).trim()
  if (!videoId) throw new Error('vídeo sem videoId na resposta')
  const isShort = isShortOf(row)
  const published = row?.timePublishedSeconds
  return {
    videoId,
    title: asText(row?.title),
    privacy: privacyOf(row),
    isDraft: Boolean(row?.draftState?.isDraft || row?.isDraft),
    isShort,
    durationSeconds: Number(row?.lengthSeconds || row?.durationSeconds || 0) || null,
    url: videoUrl(videoId, isShort),
    publishedAt: published ? new Date(Number(published) * 1000).toISOString() : null,
    viewCount: row?.metrics?.viewCount ?? row?.viewCount ?? null,
  }
}

/** Draft after createvideo (+ pending when feedback is unfinished).
 * @example compactUpload({ videoId, title, isShort: true, pending: true })
 */
export function compactUpload({
  videoId,
  title,
  isShort = false,
  pending = false,
  privacy = 'PRIVATE',
  isDraft = true,
}) {
  const id = asText(videoId).trim()
  if (!id) throw new Error('upload sem videoId na resposta')
  const compact = {
    videoId: id,
    title: asText(title),
    privacy,
    isDraft,
    isShort: Boolean(isShort),
    url: videoUrl(id, isShort),
  }
  if (pending) {
    compact.pending = true
    compact.message = 'processamento ainda em andamento'
  }
  return compact
}

/** Public (or listed) video after metadata_update publish.
 * @example compactPublished({ videoId, title, isShort: false })
 */
export function compactPublished({
  videoId,
  title,
  isShort = false,
  privacy = 'PUBLIC',
  isDraft = false,
}) {
  return compactUpload({ videoId, title, isShort, privacy, isDraft, pending: false })
}
