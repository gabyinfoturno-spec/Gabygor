'use client'

import { useCallback, useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import Swal from 'sweetalert2'
import { ProductForm } from '@/components/admin/products/ProductForm'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Skeleton'
import { useToast } from '@/components/ui/Toast'
import { Toggle } from '@/components/ui/index'
import { getProductImageUrl } from '@/lib/products'
import type { Product, SiteSettingsMap } from '@/lib/types'
import { formatPrice } from '@/lib/utils'

export default function AdminProductsPage() {
  const { toast } = useToast()
  const [products, setProducts] = useState<Product[]>([])
  const [settings, setSettings] = useState<SiteSettingsMap>({})
  const [catalogText, setCatalogText] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [savingSettings, setSavingSettings] = useState(false)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)

  const load = useCallback(async () => {
    setError(false)
    try {
      const [productsRes, settingsRes] = await Promise.all([
        fetch('/api/products'),
        fetch('/api/settings'),
      ])
      if (!productsRes.ok || !settingsRes.ok) throw new Error('Respuesta inválida')
      const nextSettings: SiteSettingsMap = await settingsRes.json()
      setProducts(await productsRes.json())
      setSettings(nextSettings)
      setCatalogText(nextSettings.catalog_text || '')
    } catch (err) {
      console.error('[Productos] Error al cargar:', err)
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const enabled = settings.catalog_enabled === 'true'
  const visibleCount = products.filter((p) => p.is_active).length
  const categories = Array.from(
    new Set(products.map((p) => p.category).filter((c): c is string => !!c))
  ).sort((a, b) => a.localeCompare(b, 'es'))

  const saveSettings = async (changes: SiteSettingsMap, message: string) => {
    setSavingSettings(true)
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      })
      if (!res.ok) throw new Error('Respuesta inválida')
      setSettings((prev) => ({ ...prev, ...changes }))
      toast(message, 'success')
    } catch (err) {
      console.error('[Productos] Error al guardar configuración:', err)
      toast('No se pudo guardar. Intentá de nuevo.', 'error')
    } finally {
      setSavingSettings(false)
    }
  }

  const updateProduct = async (product: Product, changes: Partial<Product>, message: string) => {
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      })
      if (!res.ok) throw new Error('Respuesta inválida')
      setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, ...changes } : p)))
      toast(message, 'success')
    } catch (err) {
      console.error('[Productos] Error al actualizar:', err)
      toast('No se pudo actualizar el producto.', 'error')
    }
  }

  const deleteProduct = async (product: Product) => {
    const { isConfirmed } = await Swal.fire({
      title: '¿Eliminar producto?',
      text: `Se va a borrar "${product.name}" con sus fotos. Si solo querés sacarlo de la web, podés ocultarlo.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#1a1a1a',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      background: 'var(--bg-primary)',
      color: 'var(--text-primary)',
    })
    if (!isConfirmed) return

    try {
      const res = await fetch(`/api/products/${product.id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Respuesta inválida')
      setProducts((prev) => prev.filter((p) => p.id !== product.id))
      toast('Producto eliminado.', 'success')
    } catch (err) {
      console.error('[Productos] Error al eliminar:', err)
      toast('No se pudo eliminar el producto.', 'error')
    }
  }

  const openForm = (product: Product | null) => {
    setEditing(product)
    setModalOpen(true)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Productos
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Lo que cargues acá se muestra en el catálogo y se consulta por WhatsApp
          </p>
        </div>
        <Button onClick={() => openForm(null)} disabled={loading || error} className="!text-gray-950">
          + Nuevo producto
        </Button>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      ) : error ? (
        <Card className="text-center">
          <p className="text-sm text-[var(--text-primary)]">No se pudieron cargar los productos.</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={load}>
            Reintentar
          </Button>
        </Card>
      ) : (
        <>
          <Card className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
                  Mostrar el catálogo en la web
                </h3>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {!enabled
                    ? 'Está apagado: los clientes solo ven la reserva de turnos.'
                    : visibleCount === 0
                      ? 'Está prendido, pero la pestaña aparece recién cuando haya un producto visible.'
                      : 'Está prendido: los clientes eligen entre sacar turno o ver el catálogo.'}
                </p>
              </div>
              <Toggle
                checked={enabled} ariaLabel="Mostrar el catálogo en la web"
                disabled={savingSettings}
                onChange={(next) =>
                  saveSettings(
                    { catalog_enabled: String(next) },
                    next ? 'Catálogo activado.' : 'Catálogo desactivado.'
                  )
                }
              />
            </div>

            {!settings.barber_phone && (
              <p className="rounded-xl border border-[var(--gold-primary)] bg-[var(--gold-light)] px-4 py-3 text-sm text-[var(--text-primary)]">
                Falta tu número de WhatsApp: sin él no aparece el botón de consulta.{' '}
                <Link href="/admin/configuracion" className="font-semibold underline">
                  Cargarlo en Configuración
                </Link>
              </p>
            )}

            <form
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
              onSubmit={(e) => {
                e.preventDefault()
                saveSettings({ catalog_text: catalogText.trim() }, 'Texto guardado.')
              }}
            >
              <div className="flex-1">
                <Input
                  label="Texto de presentación"
                  value={catalogText}
                  onChange={(e) => setCatalogText(e.target.value)}
                  maxLength={200}
                  placeholder="Los productos que uso y recomiendo."
                />
              </div>
              <Button
                type="submit"
                variant="secondary"
                disabled={savingSettings || catalogText.trim() === (settings.catalog_text || '')}
              >
                Guardar texto
              </Button>
            </form>

            {enabled && visibleCount > 0 && (
              <Link
                href="/catalogo"
                target="_blank"
                className="inline-block text-sm font-semibold text-[var(--text-primary)] underline decoration-[var(--gold-primary)] decoration-2 underline-offset-4"
              >
                Ver el catálogo como cliente
              </Link>
            )}
          </Card>

          {products.length === 0 ? (
            <Card padding="lg" className="text-center">
              <h3 className="font-heading text-lg font-bold text-[var(--text-primary)]">
                Todavía no hay productos
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-sm text-[var(--text-secondary)]">
                Cargá el primero con una foto, el nombre y el precio.
              </p>
              <Button className="mt-5 !text-gray-950" onClick={() => openForm(null)}>
                Cargar un producto
              </Button>
            </Card>
          ) : (
            <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {products.map((product) => (
                <li key={product.id}>
                  <Card padding="sm" className="flex h-full gap-4">
                    <div className="relative h-32 w-24 flex-shrink-0 overflow-hidden rounded-lg bg-[var(--bg-tertiary)]">
                      {product.images[0] ? (
                        <Image
                          src={getProductImageUrl(product.images[0])}
                          alt=""
                          fill
                          sizes="96px"
                          className={`object-cover ${product.is_active ? '' : 'opacity-50 grayscale'}`}
                        />
                      ) : (
                        <span className="flex h-full items-center justify-center px-2 text-center text-xs text-[var(--text-secondary)]">
                          Sin foto
                        </span>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col">
                      <h3 className="font-heading text-lg font-bold leading-snug text-[var(--text-primary)]">
                        {product.name}
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)]">
                        {[product.category, product.presentation].filter(Boolean).join(', ') ||
                          'Sin categoría'}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                        {product.price === null ? 'Consultar precio' : formatPrice(product.price)}
                        {product.is_featured && (
                          <span className="ml-2 rounded-full bg-[var(--gold-light)] px-2 py-0.5 text-xs font-medium">
                            Destacado
                          </span>
                        )}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--text-primary)]">
                        <span className="flex items-center gap-2">
                          <Toggle
                            checked={product.is_active} ariaLabel={`Visible: ${product.name}`}
                            onChange={(is_active) =>
                              updateProduct(
                                product,
                                { is_active },
                                is_active ? 'Producto visible.' : 'Producto oculto.'
                              )
                            }
                          />
                          Visible
                        </span>
                        <span className="flex items-center gap-2">
                          <Toggle
                            checked={product.in_stock} ariaLabel={`Hay stock: ${product.name}`}
                            onChange={(in_stock) =>
                              updateProduct(
                                product,
                                { in_stock },
                                in_stock ? 'Marcado con stock.' : 'Marcado sin stock.'
                              )
                            }
                          />
                          Stock
                        </span>
                      </div>

                      <div className="mt-auto flex gap-2 pt-3">
                        <Button variant="secondary" size="sm" onClick={() => openForm(product)}>
                          Editar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="!text-red-600"
                          onClick={() => deleteProduct(product)}
                        >
                          Eliminar
                        </Button>
                      </div>
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar producto' : 'Nuevo producto'}
        maxWidth="xl"
      >
        <ProductForm
          product={editing}
          categories={categories}
          onCancel={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false)
            load()
          }}
        />
      </Modal>
    </div>
  )
}
