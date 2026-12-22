'use client'

import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { getProductInquiryMessage, getWhatsAppUrl } from '@/lib/whatsapp'
import type { Product } from '@/lib/types'
import { cn, formatPrice } from '@/lib/utils'
import { ProductDialog } from './ProductDialog'
import { ProductPhoto } from './ProductPhoto'
import { WhatsAppIcon } from './WhatsAppIcon'

/** Con pocos productos el buscador estorba más de lo que ayuda. */
const SEARCH_THRESHOLD = 9

interface CatalogProps {
  products: Product[]
  phone: string
  siteName: string
  siteUrl: string
}

const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function Catalog({ products, phone, siteName, siteUrl }: CatalogProps) {
  const [category, setCategory] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const openedHere = useRef(false)

  // La ficha abierta vive en la URL: se puede compartir y el "atrás" la cierra
  const openId = useSearchParams().get('p')
  const openProduct = products.find((p) => p.id === openId)

  const open = (product: Product) => {
    openedHere.current = true
    window.history.pushState(null, '', `/catalogo?p=${product.id}`)
  }

  const close = () => {
    if (openedHere.current) {
      openedHere.current = false
      window.history.back()
    } else {
      window.history.replaceState(null, '', '/catalogo')
    }
  }

  const categories = useMemo(
    () =>
      Array.from(new Set(products.map((p) => p.category).filter((c): c is string => !!c))).sort(
        (a, b) => a.localeCompare(b, 'es')
      ),
    [products]
  )

  const search = normalize(query.trim())
  const filtered = products.filter(
    (p) =>
      (!category || p.category === category) &&
      (!search ||
        normalize([p.name, p.category, p.presentation, p.description].join(' ')).includes(search))
  )

  // El primer destacado se muestra en grande solo en la vista completa
  const hero = !category && !search && products[0]?.is_featured ? products[0] : null
  const grid = hero ? filtered.filter((p) => p.id !== hero.id) : filtered

  const inquiryUrl = (product: Product) =>
    getWhatsAppUrl(phone, getProductInquiryMessage(product, siteName, siteUrl))

  return (
    <div className="space-y-8">
      {hero && (
        <article className="relative grid overflow-hidden rounded-3xl bg-[#111111] text-[#F5F5F3] ring-1 ring-[#C8A960]/40 md:grid-cols-2">
          <button
            type="button"
            onClick={() => open(hero)}
            aria-label={`Ver ${hero.name}`}
            className="group relative aspect-[4/3] overflow-hidden bg-[#1E1E22] md:aspect-auto md:min-h-[26rem]"
          >
            <ProductPhoto
              image={hero.images[0]}
              name={hero.name}
              sizes="(min-width: 1024px) 512px, (min-width: 768px) 50vw, 100vw"
              className="transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]"
            />
          </button>
          <div className="flex flex-col justify-center p-6 sm:p-10">
            <h2 className="text-balance font-heading text-3xl font-bold leading-tight text-[#D4B96E] sm:text-4xl">
              {hero.name}
            </h2>
            {hero.description && (
              <p className="mt-4 line-clamp-3 max-w-prose leading-relaxed text-[#C9C9C4]">
                {hero.description}
              </p>
            )}
            <p className="mt-6 text-xl font-semibold tabular-nums">
              {hero.price === null ? 'Consultar precio' : formatPrice(hero.price)}
              {hero.presentation && (
                <span className="ml-3 text-sm font-normal text-[#A8A8A3]">{hero.presentation}</span>
              )}
            </p>
            <div className="mt-7 flex gap-3">
              {phone && (
                <a
                  href={inquiryUrl(hero)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-12 flex-1 items-center justify-center gap-2.5 rounded-xl bg-[#D4B96E] px-4 sm:flex-none sm:px-6 font-semibold text-gray-950 transition-all duration-200 hover:brightness-110 active:brightness-95"
                >
                  <WhatsAppIcon className="h-5 w-5" />
                  Consultar
                </a>
              )}
              <button
                type="button"
                onClick={() => open(hero)}
                className="min-h-12 flex-1 rounded-xl border border-[#D4B96E]/50 px-4 sm:flex-none sm:px-6 font-medium transition-colors hover:border-[#D4B96E]"
              >
                Ver detalle
              </button>
            </div>
          </div>
        </article>
      )}

      {(categories.length > 1 || products.length >= SEARCH_THRESHOLD) && (
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {categories.length > 1 && (
            <div
              role="group"
              aria-label="Filtrar por categoría"
              className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden"
            >
              {[null, ...categories].map((c) => (
                <button
                  key={c ?? 'todos'}
                  type="button"
                  aria-pressed={category === c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    'min-h-11 flex-shrink-0 rounded-full border px-5 text-sm font-medium transition-colors duration-200',
                    category === c
                      ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-primary)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--gold-primary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {c ?? 'Todos'}
                </button>
              ))}
            </div>
          )}
          {products.length >= SEARCH_THRESHOLD && (
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Buscar productos"
              placeholder="Buscar productos"
              className="min-h-11 w-full rounded-full border border-[var(--border-color)] bg-[var(--bg-primary)] px-5 text-base placeholder:text-[var(--text-tertiary)] focus:border-[var(--gold-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--gold-primary)]/30 md:w-64 md:flex-shrink-0 md:text-sm"
            />
          )}
        </div>
      )}

      {grid.length > 0 ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3">
          {grid.map((product) => (
            <li key={product.id} className="group relative">
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[var(--bg-tertiary)] ring-1 ring-[var(--border-color)] transition-shadow duration-300 group-hover:shadow-[var(--shadow-lg)] group-hover:ring-[var(--gold-primary)]">
                <ProductPhoto
                  image={product.images[0]}
                  name={product.name}
                  sizes="(min-width: 1024px) 320px, 50vw"
                  className={cn(
                    'transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]',
                    !product.in_stock && 'opacity-60 grayscale'
                  )}
                />
                {!product.in_stock && (
                  <span className="absolute left-3 top-3 rounded-full bg-[#111111] px-3 py-1 text-xs font-medium text-white">
                    Sin stock
                  </span>
                )}
              </div>
              <div className="mt-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-heading text-base font-semibold leading-snug sm:text-lg">
                    {/* El ::after estira el botón a toda la tarjeta */}
                    <button
                      type="button"
                      onClick={() => open(product)}
                      className="text-left after:absolute after:inset-0 after:rounded-2xl"
                    >
                      {product.name}
                    </button>
                  </h3>
                  {product.presentation && (
                    <p className="text-sm text-[var(--text-secondary)]">{product.presentation}</p>
                  )}
                  <p className="mt-1 text-sm font-semibold tabular-nums sm:text-base">
                    {product.price === null ? 'Consultar precio' : formatPrice(product.price)}
                  </p>
                </div>
                {phone && (
                  <a
                    href={inquiryUrl(product)}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Consultar por WhatsApp: ${product.name}`}
                    className="relative z-10 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-[var(--gold-primary)] text-gray-950 transition-all duration-200 hover:shadow-[var(--shadow-gold)] hover:brightness-110"
                  >
                    <WhatsAppIcon className="h-5 w-5" />
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        !hero && (
          <div className="py-12 text-center">
            <p className="text-[var(--text-secondary)]">No encontramos productos con esa búsqueda.</p>
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setCategory(null)
              }}
              className="mt-3 min-h-11 font-semibold underline decoration-[var(--gold-primary)] decoration-2 underline-offset-4"
            >
              Ver todos
            </button>
          </div>
        )
      )}

      {openProduct && (
        <ProductDialog
          key={openProduct.id}
          product={openProduct}
          phone={phone}
          message={getProductInquiryMessage(openProduct, siteName, siteUrl)}
          onClose={close}
        />
      )}
    </div>
  )
}
