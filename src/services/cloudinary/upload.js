import { compressImageFile } from '@/utils/imageCompress.js'

// Compression automatique côté client puis envoi direct vers Cloudinary (preset non signé)
// Aucun secret API n'est exposé dans le frontend.
const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'vufsp3oj'
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || ''

export function isCloudinaryConfigured() {
  return Boolean(CLOUD_NAME && UPLOAD_PRESET)
}

export async function uploadMediaToCloudinary(file, resourceType = 'auto', compressOptions = {}) {
  const isImage = file?.type?.startsWith('image/')
  const preparedFile = isImage ? await compressImageFile(file, compressOptions) : file

  if (!isCloudinaryConfigured()) {
    // Repli local uniquement pour tester l'interface sans preset Cloudinary configuré
    return {
      url: URL.createObjectURL(preparedFile),
      compressedBytes: preparedFile.size,
      originalBytes: file.size,
      isLocalPreview: true,
    }
  }

  const formData = new FormData()
  formData.append('file', preparedFile)
  formData.append('upload_preset', UPLOAD_PRESET)

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    const err = new Error('upload_failed')
    err.code = response.status === 429 ? 'resource-exhausted' : 'unavailable'
    throw err
  }

  const data = await response.json()
  return {
    url: data.secure_url,
    publicId: data.public_id,
    compressedBytes: preparedFile.size,
    originalBytes: file.size,
    isLocalPreview: false,
  }
}
