// Envoi de médias vers Cloudinary via un preset non signé côté client
// Aucun secret API ne doit jamais être inclus dans le code frontend

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'vufsp3oj'
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || ''

export function isCloudinaryConfigured() {
  return Boolean(CLOUD_NAME && UPLOAD_PRESET)
}

export async function uploadMediaToCloudinary(file, resourceType = 'auto') {
  if (!isCloudinaryConfigured()) {
    // Mode local de prévisualisation si aucun preset non signé n'est configuré
    return {
      url: URL.createObjectURL(file),
      isLocalPreview: true,
    }
  }

  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', UPLOAD_PRESET)

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  })

  if (!response.ok) {
    throw new Error('Échec du téléversement du média.')
  }

  const data = await response.json()
  return {
    url: data.secure_url,
    publicId: data.public_id,
    isLocalPreview: false,
  }
}
