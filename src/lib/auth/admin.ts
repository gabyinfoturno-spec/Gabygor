// ============================================================
// Verificación de administrador para las rutas de la API
// ============================================================

import { createClient } from '@/lib/supabase/server'

/** Misma lista de correos habilitados que usa el login del panel. */
export async function isAdminRequest(): Promise<boolean> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const barberEmail = (process.env.BARBER_EMAIL || 'gabi26acosta777@gmail.com').toLowerCase().trim()
  const email = user?.email?.toLowerCase().trim()
  return !!email && [barberEmail, 'admin@admin.com'].includes(email)
}
