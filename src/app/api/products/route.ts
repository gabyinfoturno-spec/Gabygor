import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/auth/admin'
import { parseProductInput } from '@/lib/products'
import { createAdminClient } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

/**
 * GET /api/products
 * Todos los productos, incluidos los ocultos. Solo administrador.
 * (La web pública los lee en el servidor, ver src/lib/catalog.ts)
 */
export async function GET() {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { data, error } = await createAdminClient()
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[API /products GET] Error:', error)
      return NextResponse.json({ error: 'Error al obtener los productos' }, { status: 500 })
    }

    return NextResponse.json(data ?? [])
  } catch (err) {
    console.error('[API /products GET] Error inesperado:', err)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

/** POST /api/products — Crea un producto. Solo administrador. */
export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const parsed = parseProductInput(await request.json())
    if ('error' in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 })
    }
    if (!parsed.data.name) {
      return NextResponse.json({ error: 'El nombre es obligatorio' }, { status: 400 })
    }

    const { data, error } = await createAdminClient()
      .from('products')
      .insert(parsed.data)
      .select()
      .single()

    if (error) {
      console.error('[API /products POST] Error:', error)
      return NextResponse.json({ error: 'Error al crear el producto' }, { status: 500 })
    }

    return NextResponse.json(data, { status: 201 })
  } catch (err) {
    console.error('[API /products POST] Error inesperado:', err)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
