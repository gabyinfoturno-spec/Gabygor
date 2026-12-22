// ============================================================
// Lectura del catálogo y la configuración para la web pública
// Solo servidor. cache() evita repetir la consulta en un mismo request.
// ============================================================

import { cache } from 'react'
import { createAdminClient } from './supabase/admin'
import type { Product, SiteSettingsMap } from './types'

export const getSiteSettings = cache(async (): Promise<SiteSettingsMap> => {
  const { data, error } = await createAdminClient()
    .from('site_settings')
    .select('setting_key, setting_value')

  if (error) console.error('[Sitio] Error al leer la configuración:', error)

  const settings: SiteSettingsMap = {}
  data?.forEach((s) => {
    if (s.setting_key) settings[s.setting_key] = s.setting_value || ''
  })
  return settings
})

/**
 * Productos visibles: destacados primero, después los que tienen stock y
 * por último los más nuevos. Vacío si el catálogo está apagado.
 */
export const getCatalogProducts = cache(async (): Promise<Product[]> => {
  const settings = await getSiteSettings()
  if (settings.catalog_enabled !== 'true') return []

  const { data, error } = await createAdminClient()
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('is_featured', { ascending: false })
    .order('in_stock', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) {
    // Si falla el catálogo, la reserva de turnos tiene que seguir andando.
    console.error('[Catálogo] Error al leer productos:', error)
    return []
  }
  return data as Product[]
})
