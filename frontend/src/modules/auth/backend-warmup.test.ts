import { describe, expect, it, vi } from 'vitest'

import { createWarmup } from './backend-warmup'

describe('createWarmup', () => {
    it('despierta el backend una sola vez aunque se pida varias veces', async () => {
        const ping = vi.fn().mockResolvedValue(undefined)
        const warmup = createWarmup(ping)

        warmup()
        warmup()
        await warmup()

        expect(ping).toHaveBeenCalledTimes(1)
    })

    it('no propaga un fallo de red: precalentar es opcional', async () => {
        const warmup = createWarmup(() => Promise.reject(new TypeError('Failed to fetch')))

        await expect(warmup()).resolves.toBeUndefined()
    })

    it('permite reintentar en la siguiente intención si el intento anterior falló', async () => {
        const ping = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValue(undefined)
        const warmup = createWarmup(ping)

        await warmup()
        await warmup()
        await warmup()

        expect(ping).toHaveBeenCalledTimes(2)
    })
})
