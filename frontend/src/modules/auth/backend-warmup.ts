// En Vercel + Neon Free, la primera petición tras un rato sin uso paga el arranque en frío
// (medido: ~8 s). Precalentar cuando hay intención real de entrar (abrir login/registro o
// acercarse al botón) hace que el envío del formulario encuentre el backend despierto, sin
// gastar cómputo de la base con cada visita al landing.
const READY_PATH = '/api/health/ready'
const WARMUP_TIMEOUT_MS = 10_000

type Ping = () => Promise<unknown>

// Una sola petición en curso o exitosa por carga de página; si falla, la siguiente intención reintenta.
export function createWarmup(ping: Ping) {
    let state: 'idle' | 'pending' | 'done' = 'idle'
    let inFlight: Promise<void> = Promise.resolve()

    return function warmup(): Promise<void> {
        if (state !== 'idle') {
            return inFlight
        }

        state = 'pending'
        inFlight = ping().then(
            () => {
                state = 'done'
            },
            () => {
                state = 'idle'
            },
        )

        return inFlight
    }
}

export const warmBackend = createWarmup(() =>
    fetch(READY_PATH, {
        cache: 'no-store',
        credentials: 'omit',
        signal: AbortSignal.timeout(WARMUP_TIMEOUT_MS),
    }).then((response) => response.body?.cancel()),
)
