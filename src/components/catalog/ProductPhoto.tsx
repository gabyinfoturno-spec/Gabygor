import Image from 'next/image'
import { getProductImageUrl } from '@/lib/products'
import { cn } from '@/lib/utils'

interface ProductPhotoProps {
  image: string | undefined
  name: string
  sizes: string
  className?: string
}

/** Foto del producto, o su inicial si todavía no tiene. Llena al contenedor. */
export function ProductPhoto({ image, name, sizes, className }: ProductPhotoProps) {
  if (!image) {
    return (
      <span
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center font-heading text-7xl text-[var(--gold-primary)]"
      >
        {name.charAt(0).toUpperCase()}
      </span>
    )
  }
  return (
    <Image
      src={getProductImageUrl(image)}
      alt={name}
      fill
      sizes={sizes}
      className={cn('object-cover', className)}
    />
  )
}
