import { myMinimumOf, paymentPeriods, sharedPortionOf } from './debt-plan'
import { roundHalfUp, roundMoney } from './money'
import type { Debt } from './types'

// Las tasas se guardan como fracción mensual (M.V.) con 6 decimales, la escala del API.
const RATE_DECIMALS = 6
const MONTHS_PER_YEAR = 12

// Muchos extractos muestran la tasa efectiva anual (E.A.). Equivalencia compuesta:
// (1 + E.A.)^(1/12) − 1. Fuera de 0–100 % no es una tasa que la app acepte.
export function annualToMonthlyRate(annualRate: number) {
    if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 1) {
        return null
    }

    return roundHalfUp(Math.pow(1 + annualRate, 1 / MONTHS_PER_YEAR) - 1, RATE_DECIMALS)
}

// (1 + M.V.)^12 − 1: la misma equivalencia que usa el plan de deudas para comparar costos.
export function monthlyToAnnualRate(monthlyRate: number) {
    return roundHalfUp(Math.pow(1 + monthlyRate, MONTHS_PER_YEAR) - 1, RATE_DECIMALS)
}

export type DebtPreviewInput = Pick<
    Debt,
    | 'insuranceRate'
    | 'minimumPayment'
    | 'monthlyRate'
    | 'myMinimumOverride'
    | 'partnerContribution'
    | 'sharedAmount'
    | 'sharedPercent'
    | 'totalBalance'
>

export type DebtPreview = {
    insuranceThisMonth: number
    interestThisMonth: number
    // null: la cuota no alcanza a cubrir los intereses y el saldo no baja.
    monthsToPayOff: number | null
    myBalance: number
    myMinimum: number
}

// Ejemplo con los números de la persona, con las mismas cuentas del plan de deudas: saldo propio
// (sin la parte de la otra persona), mi cuota mínima y costo mensual = tasa + seguro.
export function previewDebt(debt: DebtPreviewInput): DebtPreview {
    const myBalance = roundMoney(debt.totalBalance - sharedPortionOf(debt))
    const myMinimum = myMinimumOf(debt)

    return {
        insuranceThisMonth: roundMoney(myBalance * debt.insuranceRate),
        interestThisMonth: roundMoney(myBalance * debt.monthlyRate),
        monthsToPayOff: paymentPeriods(debt.monthlyRate + debt.insuranceRate, myMinimum, myBalance),
        myBalance,
        myMinimum,
    }
}
