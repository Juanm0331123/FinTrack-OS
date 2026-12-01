'use client'

import { ArrowRight, LogIn, UserPlus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { MouseEvent, ReactNode } from 'react'
import { useEffect } from 'react'

import { resolveAuthSession } from '@/modules/auth/auth-session'
import { warmBackend } from '@/modules/auth/backend-warmup'
import { getBrowserSession } from '@/modules/auth/browser-session'
import { Button } from '@/shared/ui/button'

import { authRouteFor, chooseAuthDestination, type AuthDestination } from './auth-destination'

// Clic que el navegador debe resolver por su cuenta (nueva pestaña, ventana, menú contextual).
function isModifiedClick(event: MouseEvent<HTMLAnchorElement>) {
    return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
}

function warmOnIntent() {
    void warmBackend()
}

// Enlace real a login o registro: el clic navega al instante, sin esperar a la red. Solo si la
// sesión ya está resuelta como activa se va directo al dashboard; la sesión se lee al hacer clic,
// sin suscribir el botón a sus cambios. La intención (hover, foco, toque) despierta el backend.
function useAuthNavigation(destination: AuthDestination) {
    const router = useRouter()
    const href = authRouteFor(destination)

    function handleClick(event: MouseEvent<HTMLAnchorElement>) {
        if (event.defaultPrevented || isModifiedClick(event)) {
            return
        }

        const target = chooseAuthDestination(getBrowserSession().getSnapshot(), destination)

        if (target !== href) {
            event.preventDefault()
            router.push(target)
        }
    }

    return {
        href,
        onClick: handleClick,
        onFocus: warmOnIntent,
        onPointerEnter: warmOnIntent,
        onTouchStart: warmOnIntent,
    }
}

/**
 * Resuelve la sesión en tiempo libre del navegador. Sin marca de sesión no hay petición de red;
 * con ella (quien ya entró antes), el clic en «Iniciar sesión» puede llevar directo al dashboard.
 */
export function LandingSessionPrefetch() {
    useEffect(() => {
        const resolve = () => void resolveAuthSession()

        if (typeof window.requestIdleCallback === 'function') {
            const handle = window.requestIdleCallback(resolve, { timeout: 2_000 })

            return () => window.cancelIdleCallback(handle)
        }

        const handle = window.setTimeout(resolve, 1)

        return () => window.clearTimeout(handle)
    }, [])

    return null
}

/** Enlace de texto con el mismo comportamiento de sesión (menú móvil, footer). */
export function HomeAuthLink({
    children,
    className,
    destination,
}: {
    children: ReactNode
    className?: string
    destination: AuthDestination
}) {
    const navigation = useAuthNavigation(destination)

    return (
        <Link className={className} {...navigation}>
            {children}
        </Link>
    )
}

export function HomeAuthButton({
    children,
    className,
    destination,
    size,
    variant,
    withArrowIcon = false,
    withLoginIcon = false,
    withRegisterIcon = false,
}: {
    children: ReactNode
    className?: string
    destination: AuthDestination
    size?: 'default' | 'lg'
    variant: 'access' | 'ghost'
    withArrowIcon?: boolean
    withLoginIcon?: boolean
    withRegisterIcon?: boolean
}) {
    const navigation = useAuthNavigation(destination)

    return (
        <Button asChild variant={variant} size={size} className={className}>
            <Link {...navigation}>
                {withLoginIcon ? <LogIn data-icon="inline-start" aria-hidden="true" /> : null}
                {withRegisterIcon ? <UserPlus data-icon="inline-start" aria-hidden="true" /> : null}
                {children}
                {withArrowIcon ? <ArrowRight data-icon="inline-end" aria-hidden="true" /> : null}
            </Link>
        </Button>
    )
}
