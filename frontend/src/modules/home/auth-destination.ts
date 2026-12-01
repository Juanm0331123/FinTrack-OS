import type { SessionSnapshot } from '@/modules/auth/session-manager'
import { APP_ROUTES } from '@/shared/config/routes'

export type AuthDestination = 'login' | 'register'

export function authRouteFor(destination: AuthDestination) {
    return destination === 'register' ? APP_ROUTES.register : APP_ROUTES.login
}

// Decisión síncrona: el clic nunca espera a la red. Solo una sesión ya resuelta salta al dashboard;
// en los demás casos se navega de inmediato y la página de acceso redirige si la sesión aparece.
export function chooseAuthDestination(snapshot: SessionSnapshot, destination: AuthDestination) {
    return snapshot.status === 'authenticated' && snapshot.session !== null
        ? APP_ROUTES.dashboard
        : authRouteFor(destination)
}
