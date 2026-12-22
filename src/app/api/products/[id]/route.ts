import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/auth/admin'
import { PRODUCT_BUCKET, parseProductInput } from '@/lib/products'
import { createAdminClient } from '@/lib/supabase/admin'

type RouteContext = { params: Promise<{ id: string }> }

/** Borra del storage las fotos que ya no usa ningún producto. */
async function removeImages(images: string[]) {
  if (images.length === 0) return
  const { error } = await createAdminClient().storage.from(PRODUCT_BUCKET).remove(images)
  // El producto ya se guardó: una foto huérfana no justifica devolver error.
  if (error) console.error('[API /products] No se pudieron borrar fotos:', error)
}

/** PATCH /api/products/[id] — Edita un producto. Solo administrador. */
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { id } = await params
    const parsed = parseProductInput(await request.json())
    if ('error' in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 })
    }

    const supabase = createAdminClient()
    const { data: previous } = await supabase
      .from('products')
      .select('images')
      .eq('id', id)
      .maybeSingle()

    if (!previous) {
      return NextResponse.json({ error: 'El producto no existe' }, { status: 404 })
    }

    const { data, error } = await supabase
      .from('products')
      .update({ ...parsed.data, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('[API /products/[id] PATCH] Error:', error)
      return NextResponse.json({ error: 'Error al actualizar el producto' }, { status: 500 })
    }

    const kept = parsed.data.images
    if (kept) {
      await removeImages((previous.images as string[]).filter((i) => !kept.includes(i)))
    }

    return NextResponse.json(data)
  } catch (err) {
    console.error('[API /products/[id] PATCH] Error inesperado:', err)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}

/** DELETE /api/products/[id] — Elimina un producto y sus fotos. Solo administrador. */
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const { id } = await params
    const { data, error } = await createAdminClient()
      .from('products')
      .delete()
      .eq('id', id)
      .select('images')
      .maybeSingle()

    if (error) {
      console.error('[API /products/[id] DELETE] Error:', error)
      return NextResponse.json({ error: 'Error al eliminar el producto' }, { status: 500 })
    }

    await removeImages((data?.images as string[] | undefined) ?? [])
    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[API /products/[id] DELETE] Error inesperado:', err)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
