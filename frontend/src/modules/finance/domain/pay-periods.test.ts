import { describe, expect, it } from 'vitest'

import { computeIncome, computeMonthSheet } from './month-sheet'
import { computePayPeriods } from './pay-periods'
import { accounts, entry, sampleSheet, settings } from './test-fixtures'
import type { MonthSheet } from './types'

// Quincenal simple: llegan $1.400.000 el 15 y $1.400.000 a fin de mes, con $100.000 de sobrante
// al disponible. Los valores esperados están calculados a mano a partir de la regla aprobada:
// días 1–15 → 1.ª quincena, 16–31 → 2.ª, bolsillos mitad y mitad, sin día → 1.ª.
function biweekly(overrides: Partial<MonthSheet> = {}): MonthSheet {
    return sampleSheet({
        entries: [
            entry('Arriendo', 900_000, 'FIXED', { dueDay: 5, isPaid: true }),
            entry('Servicios', 150_000, 'FIXED', { dueDay: 16 }),
            entry('Tarjeta', 320_000, 'DEBT', { dueDay: 25 }),
            entry('Mercado', 500_000, 'POCKET'),
            entry('Ahorro', 150_000, 'SAVINGS'),
        ],
        incomeMode: 'NET',
        netPayFirst: 1_400_000,
        netPaySecond: 1_400_000,
        payFrequency: 'BIWEEKLY',
        ...overrides,
    })
}

function periodsOf(sheet: MonthSheet) {
    return computePayPeriods(sheet, computeIncome(sheet, settings))
}

describe('computePayPeriods', () => {
    it('pays days 1 to 15 with the first payment and days 16 to the end with the second', () => {
        const { first, second } = periodsOf(biweekly())

        expect(first.items.map((item) => item.concept)).toEqual(['Arriendo', 'Mercado', 'Ahorro'])
        expect(second.items.map((item) => item.concept)).toEqual(['Servicios', 'Tarjeta', 'Mercado'])
    })

    it('splits a pocket in half between both payments', () => {
        const { first, second } = periodsOf(biweekly())

        expect(first.items.find((item) => item.concept === 'Mercado')).toMatchObject({ amount: 250_000, isHalf: true })
        expect(second.items.find((item) => item.concept === 'Mercado')).toMatchObject({ amount: 250_000, isHalf: true })
    })

    it('gives the odd cent of a pocket to the second payment', () => {
        const { first, second } = periodsOf(biweekly({ entries: [entry('Mercado', 100_000.01, 'POCKET')] }))

        expect([first.expenses, second.expenses]).toEqual([50_000, 50_000.01])
    })

    it('counts entries without a due day in the first payment', () => {
        const periods = periodsOf(biweekly())

        expect(periods.undatedCount).toBe(1)
        expect(periods.first.items.find((item) => item.concept === 'Ahorro')?.isUndated).toBe(true)
    })

    it('adds the previous leftover to the first payment and carries what remains to the second', () => {
        const { first, second } = periodsOf(biweekly())

        expect(first).toMatchObject({ carryIn: 100_000, expenses: 1_300_000, income: 1_400_000, remaining: 200_000 })
        expect(second).toMatchObject({ carryIn: 200_000, expenses: 720_000, income: 1_400_000, remaining: 880_000 })
    })

    it('ends the second payment on the available money of the whole month', () => {
        const sheet = biweekly({ netPaySecond: 1_234_567.89 })
        const summary = computeMonthSheet(sheet, settings, accounts)

        expect(periodsOf(sheet).second.remaining).toBe(summary.available)
    })

    it('reports how much the first payment falls short', () => {
        const periods = periodsOf(biweekly({ netPayFirst: 1_000_000 }))

        expect(periods.first.remaining).toBe(-200_000)
        expect(periods.firstShortfall).toBe(200_000)
        expect(periods.second.carryIn).toBe(-200_000)
    })

    it('splits a detailed monthly net into two halves, giving the odd cent to the second', () => {
        const sheet = sampleSheet({ entries: [], payFrequency: 'BIWEEKLY', salary: 2_500_000.03 })
        const { first, second } = periodsOf(sheet)

        expect(computeIncome(sheet, settings).baseNet).toBe(2_480_000.03)
        expect([first.income, second.income]).toEqual([1_240_000.01, 1_240_000.02])
    })

    it('ignores the pocket spends and uses the budgeted amount, treating a missing amount as zero', () => {
        const { first, second } = periodsOf(
            biweekly({
                entries: [
                    entry('Mercado', 400_000, 'POCKET', { spends: [{ amount: 390_000, id: 's1', note: null, spentOn: '2026-03-02' }] }),
                    entry('Recibo', null, 'FIXED', { dueDay: 3 }),
                ],
            }),
        )

        expect([first.expenses, second.expenses]).toEqual([200_000, 200_000])
        expect(first.items.find((item) => item.concept === 'Recibo')?.amount).toBe(0)
    })
})
