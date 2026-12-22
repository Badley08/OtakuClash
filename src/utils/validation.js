// Validation des entrées utilisateur et des fichiers médias côté client

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
const FORBIDDEN_EXTENSIONS = ['.exe', '.zip', '.rar', '.bat', '.sh', '.js', '.msi']

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_VIDEO_BYTES = 20 * 1024 * 1024
export const MAX_CONTENT_LANGUAGES = 3

export function isValidPseudo(pseudo) {
  const clean = String(pseudo || '').trim()
  return clean.length >= 3 && clean.length <= 24 && /^[a-zA-Z0-9_.-]+$/.test(clean)
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim())
}

export function extractHashtags(text) {
  const matches = String(text || '').match(/#[a-zA-Z0-9_À-ÿ]+/g) || []
  const unique = new Set(matches.map((tag) => tag.slice(1).toLowerCase()))
  return Array.from(unique).slice(0, 12)
}

export function validateMediaFile(file, kind = 'image') {
  if (!file) return { ok: false, reason: 'missing' }
  const lowerName = String(file.name || '').toLowerCase()
  if (FORBIDDEN_EXTENSIONS.some((ext) => lowerName.endsWith(ext))) {
    return { ok: false, reason: 'forbidden_ext' }
  }
  if (kind === 'image') {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return { ok: false, reason: 'invalid_image_type' }
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, reason: 'image_too_large' }
    }
  } else if (kind === 'video') {
    if (!ALLOWED_VIDEO_TYPES.includes(file.type)) {
      return { ok: false, reason: 'invalid_video_type' }
    }
    if (file.size > MAX_VIDEO_BYTES) {
      return { ok: false, reason: 'video_too_large' }
    }
  }
  return { ok: true }
}
