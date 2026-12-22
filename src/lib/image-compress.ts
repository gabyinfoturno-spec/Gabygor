// ============================================================
// Achica las fotos en el navegador antes de subirlas.
// Una foto de celular pesa 5-12 MB; Vercel corta en 4,5 MB.
// ============================================================

const MAX_SIDE = 1600
const QUALITY = 0.85

export async function compressImage(file: File): Promise<File> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    try {
      await img.decode()
    } catch {
      throw new Error(`No se pudo leer "${file.name}". Probá con una foto JPG o PNG.`)
    }

    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)

    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('El navegador no pudo procesar la foto.')
    // JPG no tiene transparencia: los PNG recortados quedan sobre blanco.
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', QUALITY)
    )
    if (!blob) throw new Error('El navegador no pudo procesar la foto.')
    return new File([blob], 'foto.jpg', { type: 'image/jpeg' })
  } finally {
    URL.revokeObjectURL(url)
  }
}
