'use client'

import { APP_ROUTES } from '@/shared/config/routes'
import { SessionCheckNotice, useAuthEntryPage } from '../auth-entry'
import { AuthShell } from '../auth-shell'
import { RegisterForm } from './register-form'

export function RegisterPage() {
    const { isCheckingSession, isRedirecting } = useAuthEntryPage()

    // Con sesión activa no se muestra el formulario: la redirección al dashboard ya está en curso.
    if (isRedirecting) {
        return null
    }

    return (
        <AuthShell
            badgeLabel="Crear cuenta"
            title="Crea tu acceso"
            description={
                <>
                    Registra tu cuenta con lo esencial para empezar. Antes de entrar,
                    validaremos tu correo con un código obligatorio en{' '}
                    <span className="font-medium text-primary">FinTrack OS</span>.
                </>
            }
            switchPrompt="¿Ya tienes una cuenta?"
            switchLabel="Inicia sesión"
            switchHref={APP_ROUTES.login}
        >
            {isCheckingSession ? <SessionCheckNotice /> : null}
            <RegisterForm />
        </AuthShell>
    )
}
