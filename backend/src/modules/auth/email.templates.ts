// Correos transaccionales. Se envían desde una cuenta Gmail sin dominio propio, así que la forma del
// mensaje pesa en la entrega: documento HTML completo en español, maquetado con tablas y estilos en
// línea (lo que soportan los clientes de correo), sin imágenes ni enlaces acortados, texto plano
// equivalente, asunto concreto y un pie que explica por qué llega el correo.

export type RenderedEmail = {
    html: string
    subject: string
    text: string
}

// RFC 3834 y convención de Exchange: correo automático, sin respuestas automáticas de vuelta.
export const TRANSACTIONAL_EMAIL_HEADERS: Readonly<Record<string, string>> = Object.freeze({
    'Auto-Submitted': 'auto-generated',
    'Content-Language': 'es',
    'X-Auto-Response-Suppress': 'All',
})

type CodeTemplateInput = {
    appUrl: string
    code: string
    email: string
    expiresAt: Date
    firstName: string
}

type CodeTemplate = {
    codeLabel: string
    heading: string
    ignoreNote: string
    intro: string
    reason: string
    subject: string
}

// Tokens de DESIGN.md.
const COLOR = {
    blue: '#2453d6',
    blueWash: '#eef4ff',
    edge: '#d5dce6',
    focusHalo: '#d1e0ff',
    ground: '#f3f5f8',
    ink: '#0f172a',
    inkSecondary: '#475467',
    inkTertiary: '#667085',
    sheet: '#ffffff',
} as const

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const CODE_FONT = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace"
const SECURITY_NOTE = 'Nunca te pediremos este código por teléfono, chat ni correo. No lo compartas con nadie.'

function escapeHtml(value: string) {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;')
}

function minutesUntil(expiresAt: Date) {
    return Math.max(1, Math.round((expiresAt.getTime() - Date.now()) / 60_000))
}

function siteLabel(appUrl: string) {
    return new URL(appUrl).host
}

type ParagraphStyle = { bottom?: number; color?: string; size?: number }

function paragraph(content: string, { bottom = 16, color = COLOR.inkSecondary, size = 16 }: ParagraphStyle = {}) {
    return `<p style="margin:0 0 ${bottom}px;font-family:${FONT};font-size:${size}px;line-height:1.6;color:${color}">${content}</p>`
}

// Estructura común: texto de previsualización oculto, tarjeta blanca de 560 px y pie fuera de la tarjeta.
function renderLayout(input: { appUrl: string; body: string; preheader: string; reason: string; title: string }) {
    const site = escapeHtml(siteLabel(input.appUrl))
    const href = escapeHtml(input.appUrl)

    return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escapeHtml(input.title)}</title>
</head>
<body style="margin:0;padding:0;background:${COLOR.ground}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${escapeHtml(input.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${COLOR.ground}">
<tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
<tr><td style="padding:0 4px 16px;font-family:${FONT};font-size:15px;font-weight:600;color:${COLOR.ink}">
<span style="display:inline-block;width:10px;height:10px;margin-right:8px;border-radius:3px;background:${COLOR.blue};vertical-align:middle"></span>FinTrack OS
</td></tr>
<tr><td style="background:${COLOR.sheet};border:1px solid ${COLOR.edge};border-radius:16px;padding:32px">
${input.body}
</td></tr>
<tr><td style="padding:20px 4px 0;font-family:${FONT};font-size:13px;line-height:1.6;color:${COLOR.inkTertiary}">
${escapeHtml(input.reason)} Es un correo automático de <a href="${href}" style="color:${COLOR.blue};text-decoration:underline">${site}</a>.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`
}

function renderCodeEmail(template: CodeTemplate, input: CodeTemplateInput): RenderedEmail {
    const minutes = minutesUntil(input.expiresAt)
    const expiry = `Este código vence en ${minutes} minutos y solo funciona para`
    const preheader = `${template.heading}. El código vence en ${minutes} minutos.`

    const body = [
        `<h1 style="margin:0 0 12px;font-family:${FONT};font-size:24px;line-height:1.25;font-weight:600;color:${COLOR.ink}">${template.heading}</h1>`,
        paragraph(`Hola ${escapeHtml(input.firstName)}, ${template.intro}`, { bottom: 24 }),
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px">
<tr><td align="center" style="background:${COLOR.blueWash};border:1px solid ${COLOR.focusHalo};border-radius:12px;padding:20px">
<p style="margin:0 0 8px;font-family:${FONT};font-size:13px;font-weight:600;color:${COLOR.blue}">${template.codeLabel}</p>
<p style="margin:0;font-family:${CODE_FONT};font-size:34px;line-height:1;font-weight:700;letter-spacing:8px;color:${COLOR.ink}">${escapeHtml(input.code)}</p>
</td></tr>
</table>`,
        paragraph(`${expiry} <strong style="color:${COLOR.ink}">${escapeHtml(input.email)}</strong>.`, { size: 15 }),
        paragraph(SECURITY_NOTE, { size: 15 }),
        paragraph(template.ignoreNote, { bottom: 0, color: COLOR.inkTertiary, size: 14 }),
    ].join('\n')

    return {
        html: renderLayout({ appUrl: input.appUrl, body, preheader, reason: template.reason, title: template.subject }),
        subject: template.subject,
        text: [
            'FinTrack OS',
            '',
            `Hola ${input.firstName}, ${template.intro}`,
            '',
            `${template.codeLabel}: ${input.code}`,
            '',
            `${expiry} ${input.email}.`,
            SECURITY_NOTE,
            '',
            template.ignoreNote,
            '',
            '--',
            `${template.reason} Es un correo automático de FinTrack OS: ${input.appUrl}`,
        ].join('\n'),
    }
}

export function renderVerificationCode(input: CodeTemplateInput) {
    return renderCodeEmail(
        {
            codeLabel: 'Código de verificación',
            heading: 'Verifica tu correo',
            ignoreNote: 'Si no creaste una cuenta ni intentaste entrar, ignora este correo: nadie podrá usarlo sin el código.',
            intro: 'usa este código para confirmar tu correo y entrar a FinTrack OS.',
            reason: 'Recibes este mensaje porque se pidió verificar este correo en FinTrack OS.',
            subject: 'Tu código de verificación de FinTrack OS',
        },
        input,
    )
}

export function renderPasswordResetCode(input: CodeTemplateInput) {
    return renderCodeEmail(
        {
            codeLabel: 'Código de recuperación',
            heading: 'Recupera tu contraseña',
            ignoreNote: 'Si no pediste cambiar tu contraseña, ignora este correo: tu cuenta sigue igual.',
            intro: 'usa este código para crear una contraseña nueva.',
            reason: 'Recibes este mensaje porque se pidió recuperar la contraseña de tu cuenta de FinTrack OS.',
            subject: 'Recupera tu contraseña de FinTrack OS',
        },
        input,
    )
}

export function renderEmailChangeCode(input: CodeTemplateInput) {
    return renderCodeEmail(
        {
            codeLabel: 'Código de confirmación',
            heading: 'Confirma tu nuevo correo',
            ignoreNote: 'Si no pediste este cambio, ignora este correo: tu cuenta no cambiará.',
            intro: 'usa este código en FinTrack OS para confirmar que este será tu nuevo correo de acceso.',
            reason: 'Recibes este mensaje porque se pidió usar este correo en una cuenta de FinTrack OS.',
            subject: 'Confirma tu nuevo correo en FinTrack OS',
        },
        input,
    )
}

export function renderEmailChangedNotice(input: { appUrl: string; firstName: string; newEmail: string }): RenderedEmail {
    const subject = 'El correo de tu cuenta de FinTrack OS cambió'
    const reason = 'Recibes este mensaje porque este era el correo de acceso de tu cuenta de FinTrack OS.'
    const message = `El correo de acceso de tu cuenta cambió a ${input.newEmail}.`
    const recovery = 'Si no fuiste tú, recupera tu contraseña desde el nuevo correo o responde a este mensaje.'

    const body = [
        `<h1 style="margin:0 0 12px;font-family:${FONT};font-size:24px;line-height:1.25;font-weight:600;color:${COLOR.ink}">Tu correo de acceso cambió</h1>`,
        paragraph(`Hola ${escapeHtml(input.firstName)}, ${escapeHtml(message)}`),
        paragraph(recovery, { bottom: 0, size: 15 }),
    ].join('\n')

    return {
        html: renderLayout({ appUrl: input.appUrl, body, preheader: message, reason, title: subject }),
        subject,
        text: [
            'FinTrack OS',
            '',
            `Hola ${input.firstName}, ${message}`,
            recovery,
            '',
            '--',
            `${reason} Es un correo automático de FinTrack OS: ${input.appUrl}`,
        ].join('\n'),
    }
}
