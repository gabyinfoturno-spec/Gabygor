'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const TABS = [
  {
    href: '/',
    label: 'Sacar turno',
    icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z',
  },
  {
    href: '/catalogo',
    label: 'Ver catálogo',
    icon: 'M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z',
  },
]

/**
 * Selector entre reservar y ver productos. Cambia la URL sin recargar y deja
 * las dos vistas montadas, así no se pierde una reserva a medio completar.
 */
export function HomeTabs({ booking, catalog }: { booking: ReactNode; catalog: ReactNode }) {
  const active = usePathname().startsWith('/catalogo') ? 1 : 0

  // El logo vuelve al inicio, igual que en el flujo de reserva
  useEffect(() => {
    const goHome = () => {
      if (window.location.pathname !== '/') window.history.pushState(null, '', '/')
    }
    window.addEventListener('gabygor-reset-flow', goHome)
    return () => window.removeEventListener('gabygor-reset-flow', goHome)
  }, [])

  return (
    <div className="space-y-8 sm:space-y-10">
      <nav
        aria-label="Secciones"
        className="relative mx-auto grid max-w-md grid-cols-2 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] p-1.5 shadow-[var(--shadow-sm)]"
      >
        <span
          aria-hidden="true"
          className={cn(
            'absolute bottom-1.5 left-1.5 top-1.5 w-[calc(50%-0.375rem)] rounded-xl bg-[var(--gold-primary)] shadow-[var(--shadow-gold)] transition-transform duration-300 ease-out motion-reduce:transition-none',
            active === 1 && 'translate-x-full'
          )}
        />
        {TABS.map((tab, index) => (
          <a
            key={tab.href}
            href={tab.href}
            aria-current={active === index ? 'page' : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return
              e.preventDefault()
              if (active !== index) window.history.pushState(null, '', tab.href)
            }}
            className={cn(
              'relative flex min-h-12 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors duration-200 sm:text-base',
              active === index
                ? 'text-gray-950'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
            </svg>
            {tab.label}
          </a>
        ))}
      </nav>

      <div hidden={active !== 0}>{booking}</div>
      <div hidden={active !== 1}>{catalog}</div>
    </div>
  )
}
