import { describe, expect, it } from 'vitest'

import { annualToMonthlyRate, monthlyToAnnualRate, previewDebt } from './debt-rates'
import { debt } from './test-fixtures'

describe('conversión de tasas del extracto', () => {
    it('convierte una tasa mensual (M.V.) a su equivalente anual (E.A.) con 6 decimales', () => {
        // (1 + 0,02)^12 − 1 = 0,2682417…
        expect(monthlyToAnnualRate(0.02)).toBe(0.268242)
        expect(monthlyToAnnualRate(0.021)).toBe(0.283243)
    })

    it('convierte una tasa anual (E.A.) a la mensual (M.V.) que guarda el plan', () => {
        // (1 + 0,2832)^(1/12) − 1 = 0,0209971…
        expect(annualToMonthlyRate(0.2832)).toBe(0.020997)
        expect(annualToMonthlyRate(0.268242)).toBe(0.02)
    })

    it('deja la tasa cero en cero', () => {
        expect(annualToMonthlyRate(0)).toBe(0)
        expect(monthlyToAnnualRate(0)).toBe(0)
    })

    it('rechaza tasas anuales negativas o mayores que 100 %', () => {
        expect(annualToMonthlyRate(-0.01)).toBeNull()
        expect(annualToMonthlyRate(1.01)).toBeNull()
    })
})

describe('ejemplo de la deuda con los números de la persona', () => {
    it('calcula los intereses de este mes y en cuántos meses se termina con la cuota', () => {
        const card = debt({ id: 'd', name: 'Deuda', minimumPayment: 180_000, monthlyRate: 0.021, totalBalance: 2_400_000 })

        // 2.400.000 × 2,1 % = 50.400; n = ln(180.000 / 129.600) / ln(1,021) = 15,8 → 16 meses.
        expect(previewDebt(card)).toEqual({ insuranceThisMonth: 0, interestThisMonth: 50_400, monthsToPayOff: 16, myBalance: 2_400_000, myMinimum: 180_000 })
    })

    it('usa solo la parte propia cuando la deuda es compartida', () => {
        const car = debt({ id: 'd', name: 'Deuda', minimumPayment: 180_000, monthlyRate: 0.021, partnerContribution: 90_000, sharedPercent: 50, totalBalance: 2_400_000 })

        expect(previewDebt(car)).toEqual({ insuranceThisMonth: 0, interestThisMonth: 25_200, monthsToPayOff: 16, myBalance: 1_200_000, myMinimum: 90_000 })
    })

    it('suma el seguro al costo mensual', () => {
        const loan = debt({ id: 'd', name: 'Deuda', insuranceRate: 0.001, minimumPayment: 100_000, monthlyRate: 0.019, totalBalance: 1_000_000 })

        // 1.000.000 × 1,9 % = 19.000 y × 0,1 % = 1.000; n = ln(100.000 / 80.000) / ln(1,02) = 11,3 → 12.
        expect(previewDebt(loan)).toMatchObject({ insuranceThisMonth: 1_000, interestThisMonth: 19_000, monthsToPayOff: 12 })
    })

    it('avisa que la deuda no baja cuando la cuota no cubre los intereses', () => {
        const stuck = debt({ id: 'd', name: 'Deuda', minimumPayment: 40_000, monthlyRate: 0.05, totalBalance: 1_000_000 })

        expect(previewDebt(stuck).monthsToPayOff).toBeNull()
    })

    it('reparte el saldo entre cuotas cuando la tasa es cero', () => {
        const noInterest = debt({ id: 'd', name: 'Deuda', minimumPayment: 180_000, monthlyRate: 0, totalBalance: 1_000_000 })

        expect(previewDebt(noInterest)).toMatchObject({ interestThisMonth: 0, monthsToPayOff: 6 })
    })
})
