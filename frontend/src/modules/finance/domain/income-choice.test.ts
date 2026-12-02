import { describe, expect, it } from 'vitest'

import { incomeChoicePatch } from './income-choice'

const detailedMonthly = { incomeMode: 'DETAILED', netPayFirst: 0, netPaySecond: 0, payFrequency: 'MONTHLY' } as const
const netMonthly = { incomeMode: 'NET', netPayFirst: 2_800_000, netPaySecond: 0, payFrequency: 'MONTHLY' } as const
const netBiweekly = { incomeMode: 'NET', netPayFirst: 1_400_000, netPaySecond: 1_450_000, payFrequency: 'BIWEEKLY' } as const

describe('incomeChoicePatch', () => {
    it('starts the simple mode with the net the detailed salary already gave', () => {
        expect(incomeChoicePatch(detailedMonthly, 2_480_000, { incomeMode: 'NET', payFrequency: 'MONTHLY' })).toEqual({
            incomeMode: 'NET',
            netPayFirst: 2_480_000,
            netPaySecond: 0,
            payFrequency: 'MONTHLY',
        })
    })

    it('keeps net payments written before when coming back to the simple mode', () => {
        expect(
            incomeChoicePatch({ ...detailedMonthly, netPayFirst: 3_000_000 }, 2_480_000, { incomeMode: 'NET', payFrequency: 'MONTHLY' }),
        ).toEqual({ incomeMode: 'NET', payFrequency: 'MONTHLY' })
    })

    it('splits the monthly net payment in two halves when switching to biweekly, odd cent to the second', () => {
        expect(incomeChoicePatch({ ...netMonthly, netPayFirst: 2_800_000.01 }, 0, { incomeMode: 'NET', payFrequency: 'BIWEEKLY' })).toEqual({
            incomeMode: 'NET',
            netPayFirst: 1_400_000,
            netPaySecond: 1_400_000.01,
            payFrequency: 'BIWEEKLY',
        })
    })

    it('adds both payments into one when switching back to monthly', () => {
        expect(incomeChoicePatch(netBiweekly, 0, { incomeMode: 'NET', payFrequency: 'MONTHLY' })).toEqual({
            incomeMode: 'NET',
            netPayFirst: 2_850_000,
            netPaySecond: 0,
            payFrequency: 'MONTHLY',
        })
    })

    it('only changes the mode or the frequency for the detailed salary, which is always stored monthly', () => {
        expect(incomeChoicePatch(netBiweekly, 2_850_000, { incomeMode: 'DETAILED', payFrequency: 'BIWEEKLY' })).toEqual({
            incomeMode: 'DETAILED',
            payFrequency: 'BIWEEKLY',
        })
    })
})
