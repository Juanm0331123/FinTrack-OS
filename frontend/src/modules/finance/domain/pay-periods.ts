import type { IncomeBreakdown } from './month-sheet'
import { roundMoney } from './money'
import { isPocket } from './pockets'
import type { MonthEntry, MonthSheet } from './types'

// Último día que paga la 1.ª quincena; desde el 16 paga la 2.ª (mismo corte que el calendario).
export const FIRST_HALF_LAST_DAY = 15

export type PayPeriodItem = {
    amount: number
    concept: string
    dueDay: number | null
    id: string
    isHalf: boolean
    isPaid: boolean
    isUndated: boolean
}

export type PayPeriod = {
    // 1.ª: sobrante del mes anterior que va al disponible; 2.ª: lo que quedó de la 1.ª.
    carryIn: number
    expenses: number
    income: number
    items: PayPeriodItem[]
    remaining: number
}

export type PayPeriods = {
    first: PayPeriod
    firstShortfall: number
    second: PayPeriod
    undatedCount: number
}

export function halfOfDueDay(dueDay: number): 'first' | 'second' {
    return dueDay <= FIRST_HALF_LAST_DAY ? 'first' : 'second'
}

// Parte un monto en dos mitades en centavos; el centavo impar va a la segunda.
export function splitInHalves(amount: number): [number, number] {
    const cents = Math.round(amount * 100)
    const firstCents = Math.floor(cents / 2)

    return [firstCents / 100, (cents - firstCents) / 100]
}

function itemOf(entry: MonthEntry, amount: number, isHalf: boolean): PayPeriodItem {
    return {
        amount,
        concept: entry.concept,
        dueDay: entry.dueDay,
        id: entry.id,
        isHalf,
        isPaid: entry.isPaid,
        isUndated: !isHalf && entry.dueDay === null,
    }
}

// Orden de "qué pagar": por día de pago, luego los bolsillos y al final lo que no tiene día.
function rank(item: PayPeriodItem) {
    if (item.isHalf) {
        return 100
    }

    return item.dueDay ?? 200
}

function byRank(left: PayPeriodItem, right: PayPeriodItem) {
    return rank(left) - rank(right)
}

function total(items: readonly PayPeriodItem[]) {
    return roundMoney(items.reduce((sum, item) => sum + item.amount, 0))
}

// Reparto quincenal de la hoja: qué pagar con cada pago y cuánto queda. La 2.ª quincena termina
// exactamente en el disponible del mes, porque reparte el mismo ingreso neto y los mismos gastos.
export function computePayPeriods(sheet: MonthSheet, income: IncomeBreakdown): PayPeriods {
    const [firstPay, secondPay] =
        sheet.incomeMode === 'NET'
            ? [roundMoney(sheet.netPayFirst), roundMoney(sheet.netPaySecond)]
            : splitInHalves(income.baseNet)
    const firstItems: PayPeriodItem[] = []
    const secondItems: PayPeriodItem[] = []
    let undatedCount = 0

    for (const entry of sheet.entries) {
        const amount = entry.amount ?? 0

        if (isPocket(entry)) {
            const [firstHalf, secondHalf] = splitInHalves(amount)

            firstItems.push(itemOf(entry, firstHalf, true))
            secondItems.push(itemOf(entry, secondHalf, true))
        } else if (entry.dueDay === null) {
            undatedCount += 1
            firstItems.push(itemOf(entry, amount, false))
        } else {
            ;(halfOfDueDay(entry.dueDay) === 'first' ? firstItems : secondItems).push(itemOf(entry, amount, false))
        }
    }

    const firstExpenses = total(firstItems)
    const firstRemaining = roundMoney(income.leftoverToAvailable + firstPay - firstExpenses)
    const secondExpenses = total(secondItems)

    return {
        first: {
            carryIn: income.leftoverToAvailable,
            expenses: firstExpenses,
            income: firstPay,
            items: [...firstItems].sort(byRank),
            remaining: firstRemaining,
        },
        firstShortfall: firstRemaining < 0 ? -firstRemaining : 0,
        second: {
            carryIn: firstRemaining,
            expenses: secondExpenses,
            income: secondPay,
            items: [...secondItems].sort(byRank),
            remaining: roundMoney(firstRemaining + secondPay - secondExpenses),
        },
        undatedCount,
    }
}
