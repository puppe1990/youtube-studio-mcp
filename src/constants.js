export const STUDIO_ORIGIN = 'https://studio.youtube.com'
export const UPLOAD_ORIGIN = 'https://upload.youtube.com'
export const WATCH_ORIGIN = 'https://www.youtube.com'
export const CLIENT_NAME = 'WEB_CREATOR'
export const CLIENT_NAME_HEADER = '62'
export const CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36'

export const SESSION_EXPIRED_MESSAGE = 'sessão YouTube Studio expirada — recarregue o cookie'
export const MISSING_SAPISID_MESSAGE = 'cookie sem SAPISID — recarregue o cookie'

export const DEFAULT_TIMEOUT_MS = 20000
export const UPLOAD_TIMEOUT_MS = 180000
export const FEEDBACK_POLL_ATTEMPTS = 30
export const FEEDBACK_POLL_MS = 2000
export const DEFAULT_PAGE_SIZE = 30

export const CHANNEL_MASK = {
  channelId: true,
  title: true,
  channelHandle: true,
  features: { customThumbnails: true },
}

export const VIDEO_MASK = {
  videoId: true,
  title: true,
  privacy: true,
  lengthSeconds: true,
  timePublishedSeconds: true,
  draftState: { isDraft: true },
  shorts: { isShortsRenderable: true, isShortsEligible: true },
  metrics: { viewCount: true },
  contentType: true,
}
