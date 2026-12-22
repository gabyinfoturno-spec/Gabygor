import { randomUUID } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { isAdminRequest } from '@/lib/auth/admin'
import { MAX_IMAGE_BYTES, PRODUCT_BUCKET } from '@/lib/products'
import { createAdminClient } from '@/lib/supabase/admin'

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

/**
 * POST /api/products/upload
 * Sube una foto (campo "file") y devuelve su nombre en el bucket.
 * Solo administrador.
 */
export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminRequest())) {
      return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }

    const file = (await request.formData()).get('file')
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Falta la foto' }, { status: 400 })
    }

    const extension = EXTENSIONS[file.type]
    if (!extension) {
      return NextResponse.json({ error: 'La foto tiene que ser JPG, PNG o WebP' }, { status: 400 })
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: 'La foto pesa demasiado (máximo 4 MB)' }, { status: 400 })
    }

    const name = `${randomUUID()}.${extension}`
    const { error } = await createAdminClient()
      .storage.from(PRODUCT_BUCKET)
      .upload(name, await file.arrayBuffer(), {
        contentType: file.type,
        cacheControl: '31536000',
      })

    if (error) {
      console.error('[API /products/upload] Error:', error)
      return NextResponse.json({ error: 'No se pudo subir la foto' }, { status: 500 })
    }

    return NextResponse.json({ image: name }, { status: 201 })
  } catch (err) {
    console.error('[API /products/upload] Error inesperado:', err)
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 })
  }
}
