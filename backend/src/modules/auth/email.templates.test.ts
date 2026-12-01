import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
    TRANSACTIONAL_EMAIL_HEADERS,
    renderEmailChangeCode,
    renderEmailChangedNotice,
    renderPasswordResetCode,
    renderVerificationCode,
} from './email.templates.ts'

const APP_URL = 'https://fintrackos.vercel.app'
const TEN_MINUTES_MS = 10 * 60_000

function codeInput(overrides: Partial<Parameters<typeof renderVerificationCode>[0]> = {}) {
    return {
        appUrl: APP_URL,
        code: '482913',
        email: 'laura@example.com',
        expiresAt: new Date(Date.now() + TEN_MINUTES_MS),
        firstName: 'Laura',
        ...overrides,
    }
}

describe('plantillas de correo con código', () => {
    const renderers = [renderVerificationCode, renderPasswordResetCode, renderEmailChangeCode]

    it('el código es el primer número de 6 dígitos del texto plano (lo leen personas y pruebas)', () => {
        for (const render of renderers) {
            const { text } = render(codeInput())

            assert.equal(text.match(/\b(\d{6})\b/)?.[1], '482913')
        }
    })

    it('el HTML es un documento completo en español, sin imágenes, con texto de previsualización', () => {
        for (const render of renderers) {
            const { html } = render(codeInput())

            assert.match(html, /^<!doctype html>/i)
            assert.match(html, /<html lang="es"/)
            assert.match(html, /<meta charset="utf-8">/i)
            assert.doesNotMatch(html, /<img\b/i)
            assert.match(html, /vence en 10 minutos/)
        }
    })

    it('explica por qué llega el correo, avisa que el código no se comparte y enlaza al sitio', () => {
        for (const render of renderers) {
            const { html, text } = render(codeInput())

            for (const body of [html, text]) {
                assert.match(body, /Nunca te pediremos este código/)
                assert.match(body, /Recibes este mensaje porque/)
                assert.ok(body.includes(APP_URL), 'incluye el enlace al sitio')
            }
        }
    })

    it('escapa el nombre y el correo en el HTML', () => {
        const { html } = renderVerificationCode(codeInput({ email: 'a"b@example.com', firstName: '<script>alert(1)</script>' }))

        assert.doesNotMatch(html, /<script>/)
        assert.match(html, /&lt;script&gt;/)
        assert.match(html, /a&quot;b@example\.com/)
    })

    it('usa asuntos cortos y concretos por cada flujo', () => {
        assert.equal(renderVerificationCode(codeInput()).subject, 'Tu código de verificación de FinTrack OS')
        assert.equal(renderPasswordResetCode(codeInput()).subject, 'Recupera tu contraseña de FinTrack OS')
        assert.equal(renderEmailChangeCode(codeInput()).subject, 'Confirma tu nuevo correo en FinTrack OS')
    })
})

describe('aviso de cambio de correo', () => {
    it('avisa al correo anterior con un asunto que dice que cambió y escapa el correo nuevo', () => {
        const notice = renderEmailChangedNotice({ appUrl: APP_URL, firstName: 'Laura', newEmail: 'x<y@example.com' })

        assert.match(notice.subject, /cambió/)
        assert.match(notice.html, /^<!doctype html>/i)
        assert.match(notice.html, /x&lt;y@example\.com/)
        assert.ok(notice.text.includes('x<y@example.com'))
    })
})

describe('encabezados de correo automático', () => {
    it('marcan el correo como generado automáticamente y en español', () => {
        assert.deepEqual(TRANSACTIONAL_EMAIL_HEADERS, {
            'Auto-Submitted': 'auto-generated',
            'Content-Language': 'es',
            'X-Auto-Response-Suppress': 'All',
        })
    })
})
