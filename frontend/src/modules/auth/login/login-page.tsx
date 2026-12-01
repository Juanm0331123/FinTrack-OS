'use client'

import { APP_ROUTES } from '@/shared/config/routes'
import { SessionCheckNotice, useAuthEntryPage } from '../auth-entry'
import { AuthShell } from '../auth-shell'
import { LoginForm } from './login-form'

export function LoginPage() {
    const { isCheckingSession, isRedirecting } = useAuthEntryPage()

    // Con sesión activa no se muestra el formulario: la redirección al dashboard ya está en curso.
    if (isRedirecting) {
        return null
    }

    return (
        <AuthShell
            badgeLabel="Acceso seguro"
            title="Accede a tu espacio financiero"
            description={
                <>
                    Ingresa con tus datos o usa Google y GitHub. Si tu correo aún no
                    ha sido validado, te pediremos un código obligatorio antes de
                    entrar a <span className="font-medium text-primary">FinTrack OS</span>.
                </>
            }
            switchPrompt="¿Aún no tienes cuenta?"
            switchLabel="Crear mi acceso"
            switchHref={APP_ROUTES.register}
        >
            {isCheckingSession ? <SessionCheckNotice /> : null}
            <LoginForm />
        </AuthShell>
    )
}
