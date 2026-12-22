// ============================================================
// Productos del catálogo: constantes y validación compartidas
// ============================================================

import type { Product } from './types'

export const PRODUCT_BUCKET = 'productos'
export const MAX_PRODUCT_IMAGES = 6
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024

/** Los nombres los genera la API de subida: uuid + extensión. */
const IMAGE_NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/

export function getProductImageUrl(image: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${PRODUCT_BUCKET}/${image}`
}

type ProductInput = Partial<
  Omit<Product, 'id' | 'created_at' | 'updated_at'>
>

/**
 * Valida el cuerpo que manda el panel. Solo devuelve los campos presentes,
 * así sirve tanto para crear como para editar parcialmente.
 */
export function parseProductInput(
  body: Record<string, unknown>
): { data: ProductInput } | { error: string } {
  const data: ProductInput = {}

  if (body.name !== undefined) {
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    if (!name) return { error: 'El nombre es obligatorio' }
    if (name.length > 120) return { error: 'El nombre es demasiado largo' }
    data.name = name
  }

  for (const [key, max] of [
    ['description', 2000],
    ['category', 60],
    ['presentation', 60],
  ] as const) {
    const value = body[key]
    if (value === undefined) continue
    const text = typeof value === 'string' ? value.trim() : ''
    if (text.length > max) return { error: `El campo no puede superar los ${max} caracteres` }
    data[key] = text || null
  }

  if (body.price !== undefined) {
    if (body.price === null || body.price === '') {
      data.price = null
    } else {
      const price = Number(body.price)
      if (!Number.isFinite(price) || price < 0 || price >= 1e10) {
        return { error: 'El precio no es válido' }
      }
      data.price = price
    }
  }

  if (body.images !== undefined) {
    const images = body.images
    if (
      !Array.isArray(images) ||
      images.length > MAX_PRODUCT_IMAGES ||
      !images.every((i) => typeof i === 'string' && IMAGE_NAME.test(i))
    ) {
      return { error: 'Las fotos no son válidas' }
    }
    data.images = images
  }

  for (const key of ['is_active', 'in_stock', 'is_featured'] as const) {
    if (body[key] !== undefined) data[key] = body[key] === true
  }

  return { data }
}
