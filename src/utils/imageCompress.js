// Compression d'image côté client via Canvas avant envoi vers Cloudinary
// Aucune dépendance externe lourde requise.
export async function compressImageFile(file, options = {}) {
  const {
    maxWidth = 1080,
    maxHeight = 1080,
    quality = 0.82,
    mimeType = 'image/webp',
  } = options

  if (!file || !file.type?.startsWith('image/') || file.type === 'image/gif') {
    return file
  }

  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onerror = () => resolve(file)
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => resolve(file)
      img.onload = () => {
        let { width, height } = img
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1)
        width = Math.round(width * ratio)
        height = Math.round(height * ratio)

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(file)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)

        canvas.toBlob(
          (blob) => {
            if (!blob || blob.size >= file.size) {
              resolve(file)
              return
            }
            const ext = mimeType === 'image/webp' ? 'webp' : 'jpg'
            const baseName = String(file.name || 'image').replace(/\.[^.]+$/, '')
            const compressed = new File([blob], `${baseName}.${ext}`, {
              type: mimeType,
              lastModified: Date.now(),
            })
            resolve(compressed)
          },
          mimeType,
          quality
        )
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}
