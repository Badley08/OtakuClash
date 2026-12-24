const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtu.be'])
const REDDIT_HOSTS = new Set(['reddit.com', 'www.reddit.com', 'old.reddit.com'])
const INSTAGRAM_HOSTS = new Set(['instagram.com', 'www.instagram.com'])
const FACEBOOK_HOSTS = new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com'])

function safeUrl(value) {
  try {
    const url = new URL(String(value || ''))
    return url.protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

function youtubeId(url) {
  let id = ''
  if (url.hostname.endsWith('youtu.be')) {
    id = url.pathname.split('/').filter(Boolean)[0] || ''
  } else if (url.pathname === '/watch') {
    id = url.searchParams.get('v') || ''
  } else {
    id = url.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/)?.[1] || ''
  }
  return /^[\w-]{11}$/.test(id) ? id : ''
}

export function resolveVideoEmbed(value) {
  const url = safeUrl(value)
  if (!url) return null
  const host = url.hostname.toLowerCase()

  if (YOUTUBE_HOSTS.has(host)) {
    const id = youtubeId(url)
    return id
      ? { provider: 'YouTube', src: `https://www.youtube-nocookie.com/embed/${id}` }
      : null
  }

  if (REDDIT_HOSTS.has(host)) {
    const match = url.pathname.match(/^\/r\/([\w-]+)\/comments\/([\w]+)(?:\/([\w-]+))?/)
    if (!match) return null
    const [, subreddit, postId, slug = ''] = match
    const path = `/r/${subreddit}/comments/${postId}/${slug}/`
    return {
      provider: 'Reddit',
      src: `https://www.redditmedia.com${path}?embed=true&theme=dark`,
    }
  }

  if (INSTAGRAM_HOSTS.has(host)) {
    const match = url.pathname.match(/^\/(p|reel|tv)\/([\w-]+)/)
    if (!match) return null
    return {
      provider: 'Instagram',
      src: `https://www.instagram.com/${match[1]}/${match[2]}/embed/`,
    }
  }

  if (FACEBOOK_HOSTS.has(host) && /^\/(?:watch|reel|.*\/videos\/)/.test(url.pathname)) {
    const videoId = url.pathname.replace(/\/+$/, '') === '/watch' ? url.searchParams.get('v') : ''
    const permalink = videoId
      ? `https://www.facebook.com/watch/?v=${encodeURIComponent(videoId)}`
      : `https://www.facebook.com${url.pathname}`
    return {
      provider: 'Facebook',
      src: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(permalink)}&show_text=false`,
    }
  }

  return null
}

export function getVideoProvider(value) {
  return resolveVideoEmbed(value)?.provider || ''
}

export function getSafeHttpsUrl(value) {
  return safeUrl(value)?.href || ''
}

export function isDirectVideoUrl(value) {
  const url = safeUrl(value)
  return Boolean(
    url
    && url.hostname === 'res.cloudinary.com'
    && url.pathname.includes('/video/upload/')
    && /\.(?:mp4|m4v|webm|ogv)$/i.test(url.pathname)
  )
}
