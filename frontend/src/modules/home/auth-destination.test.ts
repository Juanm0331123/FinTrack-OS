import { describe, expect, it } from 'vitest'

import type { SessionSnapshot } from '@/modules/auth/session-manager'

import { chooseAuthDestination } from './auth-destination'

const authenticated = {
    session: { accessToken: 'token', expiresAt: 0, user: { id: 'u1' } },
    status: 'authenticated',
} as unknown as SessionSnapshot

describe('chooseAuthDestination', () => {
    it('lleva al dashboard cuando la sesión ya está resuelta como autenticada', () => {
        expect(chooseAuthDestination(authenticated, 'login')).toBe('/dashboard')
        expect(chooseAuthDestination(authenticated, 'register')).toBe('/dashboard')
    })

    it('navega de inmediato a login o registro mientras la sesión no se ha resuelto', () => {
        const unknown: SessionSnapshot = { session: null, status: 'unknown' }

        expect(chooseAuthDestination(unknown, 'login')).toBe('/login')
        expect(chooseAuthDestination(unknown, 'register')).toBe('/register')
    })

    it('navega a login o registro sin sesión o con el servicio no disponible', () => {
        expect(chooseAuthDestination({ session: null, status: 'unauthenticated' }, 'login')).toBe('/login')
        expect(chooseAuthDestination({ session: null, status: 'unavailable' }, 'register')).toBe('/register')
    })
})
