import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SitePage } from '@/components/site/SitePage'
import { getCatalogProducts, getSiteSettings } from '@/lib/catalog'
import { getProductImageUrl } from '@/lib/products'
import { formatPrice, getAppUrl } from '@/lib/utils'

export const revalidate = 0

interface CatalogPageProps {
  searchParams: Promise<{ p?: string | string[] }>
}

/** Con ?p=<id> la vista previa del link (WhatsApp, Instagram) es la del producto. */
export async function generateMetadata({ searchParams }: CatalogPageProps): Promise<Metadata> {
  const [{ p }, settings, products] = await Promise.all([
    searchParams,
    getSiteSettings(),
    getCatalogProducts(),
  ])
  const siteName = settings.main_title || 'GabyGor'
  const product = products.find((item) => item.id === p)

  const title = product ? `${product.name} | ${siteName}` : `Catálogo | ${siteName}`
  const description = product
    ? [product.price !== null && formatPrice(product.price), product.presentation, product.description]
        .filter(Boolean)
        .join('. ')
        .slice(0, 160) || settings.catalog_text
    : settings.catalog_text
  const image = (product ?? products[0])?.images[0]

  return {
    title: { absolute: title },
    description,
    openGraph: {
      type: 'website',
      locale: 'es_AR',
      siteName,
      title,
      description,
      url: `${getAppUrl()}/catalogo${product ? `?p=${product.id}` : ''}`,
      images: image ? [getProductImageUrl(image)] : undefined,
    },
  }
}

export default async function CatalogPage() {
  if ((await getCatalogProducts()).length === 0) redirect('/')
  return <SitePage />
}
