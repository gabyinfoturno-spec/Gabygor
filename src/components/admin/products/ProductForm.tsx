'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { useToast } from '@/components/ui/Toast'
import { compressImage } from '@/lib/image-compress'
import { MAX_PRODUCT_IMAGES, getProductImageUrl } from '@/lib/products'
import type { Product } from '@/lib/types'

/** Foto ya guardada (name) o elegida recién y todavía sin subir (file). */
type Photo =
  | { key: string; url: string; name: string }
  | { key: string; url: string; file: File }

interface ProductFormProps {
  product: Product | null
  categories: string[]
  onSaved: () => void
  onCancel: () => void
}

async function readError(res: Response, fallback: string): Promise<string> {
  const data = await res.json().catch(() => null)
  return data?.error || fallback
}

export function ProductForm({ product, categories, onSaved, onCancel }: ProductFormProps) {
  const { toast } = useToast()
  const listId = useId()
  const descriptionId = useId()
  const fileInput = useRef<HTMLInputElement>(null)

  const [photos, setPhotos] = useState<Photo[]>(
    () => product?.images.map((name) => ({ key: name, name, url: getProductImageUrl(name) })) ?? []
  )
  const [name, setName] = useState(product?.name ?? '')
  const [category, setCategory] = useState(product?.category ?? '')
  const [presentation, setPresentation] = useState(product?.presentation ?? '')
  const [price, setPrice] = useState(product?.price?.toString() ?? '')
  const [description, setDescription] = useState(product?.description ?? '')
  const [isActive, setIsActive] = useState(product?.is_active ?? true)
  const [inStock, setInStock] = useState(product?.in_stock ?? true)
  const [isFeatured, setIsFeatured] = useState(product?.is_featured ?? false)
  const [processing, setProcessing] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Liberar las vistas previas locales al cerrar
  const photosRef = useRef(photos)
  photosRef.current = photos
  useEffect(
    () => () => {
      photosRef.current.forEach((p) => 'file' in p && URL.revokeObjectURL(p.url))
    },
    []
  )

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return
    const room = MAX_PRODUCT_IMAGES - photos.length
    const chosen = Array.from(files).slice(0, room)
    if (files.length > room) {
      toast(`Podés cargar hasta ${MAX_PRODUCT_IMAGES} fotos por producto.`, 'info')
    }

    setProcessing(true)
    for (const original of chosen) {
      try {
        const file = await compressImage(original)
        const url = URL.createObjectURL(file)
        setPhotos((prev) => [...prev, { key: url, url, file }])
      } catch (err) {
        toast(err instanceof Error ? err.message : 'No se pudo leer la foto.', 'error')
      }
    }
    setProcessing(false)
    if (fileInput.current) fileInput.current.value = ''
  }

  const removePhoto = (photo: Photo) => {
    if ('file' in photo) URL.revokeObjectURL(photo.url)
    setPhotos((prev) => prev.filter((p) => p.key !== photo.key))
  }

  const makeCover = (photo: Photo) => {
    setPhotos((prev) => [photo, ...prev.filter((p) => p.key !== photo.key)])
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const uploaded: Photo[] = []
      for (const photo of photos) {
        if ('name' in photo) {
          uploaded.push(photo)
          continue
        }
        const form = new FormData()
        form.append('file', photo.file)
        const res = await fetch('/api/products/upload', { method: 'POST', body: form })
        if (!res.ok) throw new Error(await readError(res, 'No se pudo subir una de las fotos.'))
        const { image } = await res.json()
        uploaded.push({ key: photo.key, url: photo.url, name: image })
      }

      const res = await fetch(product ? `/api/products/${product.id}` : '/api/products', {
        method: product ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          category,
          presentation,
          description,
          price: price === '' ? null : price,
          images: uploaded.map((p) => ('name' in p ? p.name : '')),
          is_active: isActive,
          in_stock: inStock,
          is_featured: isFeatured,
        }),
      })
      if (!res.ok) throw new Error(await readError(res, 'No se pudo guardar el producto.'))

      toast(product ? 'Producto actualizado.' : 'Producto creado.', 'success')
      onSaved()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo guardar el producto.', 'error')
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="-mx-6 max-h-[68dvh] space-y-5 overflow-y-auto px-6 pb-4">
        {/* Fotos */}
        <fieldset>
          <legend className="text-sm font-medium text-[var(--text-primary)]">Fotos</legend>
          <p className="mb-3 mt-0.5 text-xs text-[var(--text-secondary)]">
            Hasta {MAX_PRODUCT_IMAGES}. La primera es la portada en el catálogo.
          </p>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {photos.map((photo, index) => (
              <div
                key={photo.key}
                className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-tertiary)]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob) */}
                <img src={photo.url} alt={`Foto ${index + 1}`} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => removePhoto(photo)}
                  aria-label={`Quitar foto ${index + 1}`}
                  className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-black"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
                {index === 0 ? (
                  <span className="absolute inset-x-0 bottom-0 bg-[var(--gold-primary)] py-1 text-center text-xs font-semibold text-gray-950">
                    Portada
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => makeCover(photo)}
                    className="absolute inset-x-0 bottom-0 bg-black/70 py-1 text-center text-xs font-medium text-white transition-colors hover:bg-black"
                  >
                    Usar de portada
                  </button>
                )}
              </div>
            ))}
            {photos.length < MAX_PRODUCT_IMAGES && (
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                disabled={processing}
                className="flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--gold-primary)] bg-[var(--gold-light)] px-2 text-center text-xs font-medium text-[var(--text-primary)] transition-shadow hover:shadow-[var(--shadow-gold)] disabled:opacity-60"
              >
                <svg className="h-6 w-6 text-[var(--gold-primary)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
                </svg>
                {processing ? 'Preparando…' : 'Agregar fotos'}
              </button>
            )}
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => handleFiles(e.target.files)}
          />
        </fieldset>

        <Input
          label="Nombre"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={120}
          placeholder="Cera mate"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Categoría (opcional)"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            maxLength={60}
            list={listId}
            placeholder="Peinado"
          />
          <datalist id={listId}>
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <Input
            label="Presentación (opcional)"
            value={presentation}
            onChange={(e) => setPresentation(e.target.value)}
            maxLength={60}
            placeholder="100 ml"
          />
        </div>

        <div className="space-y-1.5">
          <Input
            label="Precio en pesos (opcional)"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="12000"
          />
          <p className="text-xs text-[var(--text-secondary)]">
            Si lo dejás vacío, en la web dice “Consultar precio”.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={descriptionId} className="text-sm font-medium text-[var(--text-primary)]">
            Descripción (opcional)
          </label>
          <textarea
            id={descriptionId}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={2000}
            rows={4}
            placeholder="Para qué sirve, cómo se usa, qué acabado deja…"
            className="w-full rounded-xl border border-[var(--border-color)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--gold-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--gold-primary)]/30"
          />
        </div>

        <div className="space-y-3 border-t border-[var(--border-color)] pt-4">
          {(
            [
              ['Visible en el catálogo', isActive, setIsActive],
              ['Hay stock', inStock, setInStock],
              ['Destacado (aparece primero)', isFeatured, setIsFeatured],
            ] as const
          ).map(([label, checked, setChecked]) => (
            <label key={label} className="flex cursor-pointer items-center gap-3 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
                className="h-4 w-4 accent-[var(--gold-primary)]"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="-mx-6 flex justify-end gap-3 border-t border-[var(--border-color)] px-6 pt-4">
        <Button type="button" variant="secondary" onClick={onCancel} disabled={submitting}>
          Cancelar
        </Button>
        <Button type="submit" loading={submitting} disabled={processing} className="!text-gray-950">
          Guardar producto
        </Button>
      </div>
    </form>
  )
}
