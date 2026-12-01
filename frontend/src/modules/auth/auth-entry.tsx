'use client'

import { LoaderCircle, MailQuestionMark } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

import { APP_ROUTES } from '@/shared/config/routes'

import { useResolvedAuthSession } from './auth-session'
import { warmBackend } from './backend-warmup'

const SLOW_CHECK_DELAY_MS = 400

/**
 * Páginas de entrada (login, registro): despiertan el backend mientras la persona escribe y
 * redirigen al dashboard si ya hay sesión. Nunca bloquean el formulario esperando a la red.
 */
export function useAuthEntryPage() {
    const router = useRouter()
    const { isAuthenticated, isLoading } = useResolvedAuthSession()

    useEffect(() => {
        void warmBackend()
    }, [])

    useEffect(() => {
        if (isAuthenticated) {
            router.replace(APP_ROUTES.dashboard)
        }
    }, [isAuthenticated, router])

    // Sin marca de sesión la comprobación termina en milisegundos: el aviso solo aparece si de
    // verdad hay que esperar a la red, para no parpadear en cada visita.
    const [isSlowCheck, setIsSlowCheck] = useState(false)

    useEffect(() => {
        if (!isLoading) {
            return
        }

        const timer = window.setTimeout(() => setIsSlowCheck(true), SLOW_CHECK_DELAY_MS)

        return () => window.clearTimeout(timer)
    }, [isLoading])

    return { isCheckingSession: isLoading && isSlowCheck, isRedirecting: isAuthenticated }
}

/** Página de entrada sin comprobación de sesión (recuperar contraseña): solo precalienta. */
export function useBackendWarmupOnMount() {
    useEffect(() => {
        void warmBackend()
    }, [])
}

// El formulario ya está usable debajo: este aviso solo explica una posible redirección.
export function SessionCheckNotice() {
    return (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 flex-none animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
            Comprobando si ya tienes una sesión abierta…
        </p>
    )
}

/** Ayuda mientras la cuenta emisora gana reputación: el código puede caer en spam. */
export function SpamFolderHint() {
    return (
        <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
            <MailQuestionMark className="mt-0.5 size-4 flex-none text-primary" aria-hidden="true" />
            <span>
                ¿No ves el correo? Revisa las carpetas Spam y Promociones. Si está ahí, márcalo como «No es spam» para
                recibir los próximos en tu bandeja principal.
            </span>
        </p>
    )
}
