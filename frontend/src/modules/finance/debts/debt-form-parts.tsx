'use client'

import { useState } from 'react'

import { sharedAmountExceedsBalance } from '../domain/debt-plan'
import { monthlyToAnnualRate, previewDebt } from '../domain/debt-rates'
import { roundHalfUp } from '../domain/money'
import type { Debt } from '../domain/types'
import { formatMoney, formatRate, parseDecimalInput } from '../lib/format'
import { affixBoxClassName, affixInputClassName } from '../ui/fields'

// Piezas compartidas por el asistente de deuda nueva y el formulario de edición.

export type DebtDraft = Omit<Debt, 'id' | 'sortOrder'>

export const EMPTY_DEBT: DebtDraft = {
    datesNote: null,
    dueDay: null,
    insuranceRate: 0,
    lender: null,
    minimumPayment: 0,
    monthlyRate: 0,
    myMinimumOverride: null,
    name: '',
    notes: null,
    partnerContribution: 0,
    paymentCap: null,
    sharedAmount: 0,
    sharedPercent: null,
    sharedWith: null,
    status: 'ACTIVE',
    totalBalance: 0,
}

export const DAY_OPTIONS = Array.from({ length: 31 }, (_, index) => index + 1)

export const SHARED_ERROR_ID = 'debt-shared-error'

export const PAYMENT_CAP_HINT = 'Vacío: sin tope. 0: sin abono extra. Un tope menor que la mínima conserva esa cuota, sin superar tu saldo.'

export function sharedErrorOf(value: DebtDraft) {
    return sharedAmountExceedsBalance(value)
        ? `La parte de la otra persona (${formatMoney(value.sharedAmount)}) no puede superar el saldo total (${formatMoney(value.totalBalance)}).`
        : null
}

// Ayuda bajo la tasa mensual: su equivalente anual y lo que cuesta este mes con el saldo propio.
export function monthlyRateHint(value: DebtDraft) {
    if (value.monthlyRate <= 0) {
        return 'Interés mes vencido (M.V.). Por ejemplo: 2,1 %.'
    }

    const interest = previewDebt(value).interestThisMonth
    const annual = `Equivale a ${formatRate(monthlyToAnnualRate(value.monthlyRate))} anual (E.A.).`

    return interest > 0 ? `${annual} Con tu saldo son unos ${formatMoney(interest)} de intereses al mes.` : annual
}

export function SharedPercentInput({ onValueChange, value }: { onValueChange: (value: number) => void; value: number }) {
    const [draft, setDraft] = useState(() => String(value).replace('.', ','))

    return (
        <div className={affixBoxClassName}>
            <input
                id="debt-shared-percent"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className={affixInputClassName}
                value={draft}
                onChange={(event) => {
                    setDraft(event.target.value)

                    const parsed = parseDecimalInput(event.target.value)

                    // El API guarda el porcentaje compartido con 2 decimales.
                    if (parsed !== null && parsed <= 100) {
                        onValueChange(roundHalfUp(parsed, 2))
                    }
                }}
            />
            <span aria-hidden="true" className="text-[13px] text-ft-ink-3">
                %
            </span>
        </div>
    )
}
