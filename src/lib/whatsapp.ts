// ============================================================
// Links de WhatsApp
// ============================================================

import { formatPrice } from './utils'
import type { Product } from './types'

/**
 * Deja un teléfono en el formato que exige wa.me (código de país incluido).
 * Los celulares argentinos cargados sin prefijo (ej: 3757 333115) pasan a
 * 549 + número. Los que ya traen otro código de país no se tocan.
 */
export function normalizeWhatsAppNumber(phone: string): string {
  let digits = phone.replace(/\D/g, '').replace(/^00/, '')

  if (digits.startsWith('54') && digits.length >= 12) {
    digits = digits.slice(2).replace(/^9/, '')
  } else if (digits.length > 12 && !digits.startsWith('0')) {
    return digits
  }

  const local = digits.replace(/^0/, '')
  if (local.length === 10) return `549${local}`

  // Con el "15" en el medio: 3757 15 333115
  if (local.length === 12) {
    for (const areaLength of [2, 3, 4]) {
      if (local.slice(areaLength, areaLength + 2) === '15') {
        return `549${local.slice(0, areaLength)}${local.slice(areaLength + 2)}`
      }
    }
  }

  return digits
}

export function getWhatsAppUrl(phone: string, message?: string): string {
  const base = `https://wa.me/${normalizeWhatsAppNumber(phone)}`
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}

/** Mensaje de consulta con los datos que se cargaron del producto. */
export function getProductInquiryMessage(
  product: Product,
  siteName: string,
  siteUrl: string
): string {
  const lines = [
    `¡Hola ${siteName}! ${
      product.in_stock
        ? 'Quiero consultar por este producto:'
        : 'Quiero saber cuándo vuelve a entrar este producto:'
    }`,
    '',
    `*${product.name}*`,
  ]
  if (product.presentation) lines.push(`Presentación: ${product.presentation}`)
  if (product.category) lines.push(`Categoría: ${product.category}`)
  if (product.price !== null) lines.push(`Precio: ${formatPrice(product.price)}`)
  lines.push('', `${siteUrl}/catalogo?p=${product.id}`)
  return lines.join('\n')
}
