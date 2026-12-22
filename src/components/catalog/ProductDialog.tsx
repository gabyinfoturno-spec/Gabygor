'use client'

import { useEffect, useRef, useState } from 'react'
import { getWhatsAppUrl } from '@/lib/whatsapp'
import type { Product } from '@/lib/types'
import { cn, formatPrice } from '@/lib/utils'
import { ProductPhoto } from './ProductPhoto'
import { WhatsAppIcon } from './WhatsAppIcon'

interface ProductDialogProps {
  product: Product
  phone: string
  message: string
  onClose: () => void
}

/** Ficha del producto: hoja desde abajo en el celular, ventana en escritorio. */
export function ProductDialog({ product, phone, message, onClose }: ProductDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const galleryRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [current, setCurrent] = useState(0)

  // showModal() da gratis el foco atrapado, Escape y el fondo inerte
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
    closeRef.current?.focus()
    document.body.style.overflow = 'hidden'
    return () => {
      // close() devuelve el foco a la tarjeta desde la que se abrió
      dialog?.close()
      document.body.style.overflow = ''
    }
  }, [])

  const goTo = (index: number) => {
    const gallery = galleryRef.current
    gallery?.scrollTo({ left: gallery.clientWidth * index, behavior: 'smooth' })
  }

  const photos = product.images.length > 0 ? product.images : [undefined]

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="product-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose()
      }}
      className={cn(
        'fixed inset-x-0 bottom-0 top-auto m-0 w-full max-w-none overflow-hidden bg-[var(--bg-primary)] p-0 text-[var(--text-primary)]',
        'max-h-[92dvh] rounded-t-3xl shadow-[var(--shadow-lg)] motion-safe:animate-slide-up',
        'backdrop:bg-black/60 backdrop:backdrop-blur-sm',
        'md:inset-0 md:m-auto md:h-fit md:max-w-4xl md:rounded-3xl'
      )}
    >
      <div className="flex max-h-[92dvh] flex-col md:grid md:max-h-[86dvh] md:grid-cols-2">
        {/* Galería */}
        <div className="relative flex-shrink-0 bg-[var(--bg-tertiary)] md:h-full">
          <div
            ref={galleryRef}
            onScroll={(e) => {
              const el = e.currentTarget
              setCurrent(Math.round(el.scrollLeft / el.clientWidth))
            }}
            className="flex h-[44dvh] snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:h-full md:min-h-[32rem] [&::-webkit-scrollbar]:hidden"
          >
            {photos.map((image, index) => (
              <div key={image ?? 'sin-foto'} className="relative h-full w-full flex-shrink-0 snap-center">
                <ProductPhoto
                  image={image}
                  name={index === 0 ? product.name : `${product.name}, foto ${index + 1}`}
                  sizes="(min-width: 768px) 448px, 100vw"
                />
              </div>
            ))}
          </div>
          {photos.length > 1 && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center">
              <div className="flex rounded-full bg-black/60 px-1.5">
                {photos.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    onClick={() => goTo(index)}
                    aria-label={`Ver foto ${index + 1} de ${photos.length}`}
                    aria-current={index === current}
                    className="flex h-7 w-6 items-center justify-center"
                  >
                    <span
                      className={cn(
                        'h-2 rounded-full transition-all duration-200',
                        index === current ? 'w-4 bg-[#D4B96E]' : 'w-2 bg-white/70'
                      )}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Datos */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-6 md:px-8 md:pt-16">
            <h2
              id="product-title"
              className="text-balance font-heading text-3xl font-bold leading-tight md:text-4xl"
            >
              {product.name}
            </h2>
            {(product.presentation || product.category) && (
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {[product.category, product.presentation].filter(Boolean).join(', ')}
              </p>
            )}
            <p className="mt-5 text-2xl font-semibold tabular-nums">
              {product.price === null ? 'Consultar precio' : formatPrice(product.price)}
            </p>
            {!product.in_stock && (
              <p className="mt-2 text-sm font-medium text-[var(--text-secondary)]">
                Sin stock por ahora. Escribime y te aviso cuando entre.
              </p>
            )}
            {product.description && (
              <p className="mt-5 max-w-prose whitespace-pre-line text-base leading-relaxed text-[var(--text-secondary)]">
                {product.description}
              </p>
            )}
          </div>

          {phone && (
            <div className="border-t border-[var(--border-color)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8 md:py-6">
              <a
                href={getWhatsAppUrl(phone, message)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-13 w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--gold-primary)] px-6 py-3.5 font-semibold text-gray-950 transition-all duration-200 hover:shadow-[var(--shadow-gold)] hover:brightness-105 active:brightness-95"
              >
                <WhatsAppIcon className="h-5 w-5" />
                {product.in_stock ? 'Consultar por WhatsApp' : 'Preguntar cuándo entra'}
              </a>
            </div>
          )}
        </div>
      </div>

      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Cerrar"
        className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--bg-primary)] transition-colors hover:border-[var(--gold-primary)]"
      >
        <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </dialog>
  )
}
