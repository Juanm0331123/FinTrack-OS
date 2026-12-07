'use client'

import { useState } from 'react'

import type { SheetFieldsInput } from '../api/finance-api'
import { incomeChoicePatch } from '../domain/income-choice'
import type { IncomeBreakdown } from '../domain/month-sheet'
import { roundMoney } from '../domain/money'
import type { IncomeMode, LeftoverDestination, MonthSheet, PayFrequency } from '../domain/types'
import { formatAmount, formatMoney, formatPercent } from '../lib/format'
import { useWorkbookActions } from '../store/workbook-context'
import { ftInlineActionClassName } from '../ui/button'
import { Field, MoneyInput, Segmented } from '../ui/fields'
import { Panel, PanelHeader } from '../ui/panel'

const DESTINATION_OPTIONS: ReadonlyArray<{ label: string; value: LeftoverDestination }> = [
    { label: 'Al disponible', value: 'AVAILABLE' },
    { label: 'Al ahorro', value: 'SAVINGS' },
]

const MODE_OPTIONS: ReadonlyArray<{ label: string; value: IncomeMode }> = [
    { label: 'Lo que me llega', value: 'NET' },
    { label: 'Con salario base', value: 'DETAILED' },
]

const FREQUENCY_OPTIONS: ReadonlyArray<{ label: string; value: PayFrequency }> = [
    { label: 'Mensual', value: 'MONTHLY' },
    { label: 'Quincenal', value: 'BIWEEKLY' },
]

const FIELD_ROWS = 'row-span-3 grid grid-cols-1 grid-rows-subgrid content-start pb-3'
const CHOICE_ROW = 'flex flex-wrap items-center justify-between gap-2 pb-3 sm:col-span-2'

export type PocketLeftover = {
    amount: number
    monthName: string
}

export function IncomeCard({
    benefitsRate,
    income,
    pocketLeftover,
    sheet,
}: {
    benefitsRate: number
    income: IncomeBreakdown
    pocketLeftover: PocketLeftover | null
    sheet: MonthSheet
}) {
    const actions = useWorkbookActions()
    const [adjustingBenefits, setAdjustingBenefits] = useState(false)
    const yearMonth = sheet.yearMonth
    const update = (patch: SheetFieldsInput) => actions.updateSheet(yearMonth, patch)
    const isNet = sheet.incomeMode === 'NET'
    const isBiweekly = sheet.payFrequency === 'BIWEEKLY'
    // En detallado quincenal se escriben los valores de cada quincena; se guardan mensuales (×2).
    const perPay = !isNet && isBiweekly
    const shown = (monthly: number) => (perPay ? roundMoney(monthly / 2) : monthly)
    const stored = (value: number) => (perPay ? roundMoney(value * 2) : value)
    const suffix = perPay ? ' por quincena' : ''
    const benefitsEditable = adjustingBenefits || income.benefitsIsManual
    const rateLabel = formatPercent(
        benefitsRate,
        Number.isInteger(Math.round(benefitsRate * 10_000) / 100) ? 0 : 2,
    )
    const choose = (next: Partial<{ incomeMode: IncomeMode; payFrequency: PayFrequency }>) =>
        update(
            incomeChoicePatch(sheet, income.baseNet, {
                incomeMode: next.incomeMode ?? sheet.incomeMode,
                payFrequency: next.payFrequency ?? sheet.payFrequency,
            }),
        )

    return (
        <Panel aria-labelledby="income-title">
            <PanelHeader id="income-title" title="Ingresos" aside={isNet ? undefined : `Prestaciones ${rateLabel}`} />
            <div className="grid grid-cols-1 gap-x-3 px-4 pb-1 sm:grid-cols-2 sm:px-[18px]">
                <div className={CHOICE_ROW}>
                    <span className="text-[13px] font-medium text-ft-ink-2">Registras</span>
                    <Segmented
                        label="Cómo registras tu ingreso"
                        options={MODE_OPTIONS}
                        value={sheet.incomeMode}
                        onChange={(value) => choose({ incomeMode: value })}
                    />
                </div>
                <div className={CHOICE_ROW}>
                    <span className="text-[13px] font-medium text-ft-ink-2">Te pagan</span>
                    <Segmented
                        label="Cada cuánto te pagan"
                        options={FREQUENCY_OPTIONS}
                        value={sheet.payFrequency}
                        onChange={(value) => choose({ payFrequency: value })}
                    />
                    <p className="w-full text-[12.5px] text-ft-ink-3">
                        {perPay
                            ? 'Escribe los valores de cada quincena; la app los suma para el mes. Aplica a este mes y a los nuevos.'
                            : 'Aplica a este mes y a los meses nuevos.'}
                    </p>
                </div>

                {isNet ? (
                    isBiweekly ? (
                        <>
                            <Field className={FIELD_ROWS} label="Te llega el 15" htmlFor="income-net-first">
                                <MoneyInput
                                    id="income-net-first"
                                    value={sheet.netPayFirst}
                                    onValueChange={(value) => update({ netPayFirst: value ?? 0 })}
                                />
                            </Field>
                            <Field className={FIELD_ROWS} label="Te llega a fin de mes" htmlFor="income-net-second">
                                <MoneyInput
                                    id="income-net-second"
                                    value={sheet.netPaySecond}
                                    onValueChange={(value) => update({ netPaySecond: value ?? 0 })}
                                />
                            </Field>
                        </>
                    ) : (
                        <Field
                            className={`${FIELD_ROWS} sm:col-span-2`}
                            label="Lo que te llega al mes"
                            htmlFor="income-net-first"
                            hint="Lo que entra a tu cuenta, ya con descuentos."
                        >
                            <MoneyInput
                                id="income-net-first"
                                value={sheet.netPayFirst}
                                onValueChange={(value) => update({ netPayFirst: value ?? 0 })}
                            />
                        </Field>
                    )
                ) : (
                    <>
                        <Field className={FIELD_ROWS} label={`Salario${suffix}`} htmlFor="income-salary">
                            <MoneyInput
                                id="income-salary"
                                value={shown(sheet.salary)}
                                onValueChange={(value) => update({ salary: stored(value ?? 0) })}
                            />
                        </Field>
                        <Field
                            className={FIELD_ROWS}
                            label={`Prestaciones${suffix}`}
                            help="benefits"
                            htmlFor="income-benefits"
                            hint={
                                benefitsEditable ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setAdjustingBenefits(false)
                                            update({ benefitsOverride: null })
                                        }}
                                        className={ftInlineActionClassName}
                                    >
                                        Volver al {rateLabel} del salario
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setAdjustingBenefits(true)}
                                        className={ftInlineActionClassName}
                                    >
                                        Ajustar a mano
                                    </button>
                                )
                            }
                        >
                            {benefitsEditable ? (
                                <MoneyInput
                                    id="income-benefits"
                                    prefix="−$"
                                    value={shown(sheet.benefitsOverride ?? income.benefits)}
                                    onValueChange={(value) => update({ benefitsOverride: stored(value ?? 0) })}
                                />
                            ) : (
                                <output
                                    id="income-benefits"
                                    className="flex h-10 items-center gap-1.5 rounded-lg border border-ft-line bg-ft-hover px-3 text-sm font-medium text-ft-ink-2 tabular"
                                >
                                    <span className="text-[13px] text-ft-ink-3">−$</span>
                                    {formatAmount(shown(income.benefits))}
                                </output>
                            )}
                        </Field>
                        <Field className={FIELD_ROWS} label={`Aux. transporte${suffix}`} htmlFor="income-transport" help="transportAllowance">
                            <MoneyInput
                                id="income-transport"
                                value={shown(sheet.transportAllowance)}
                                onValueChange={(value) => update({ transportAllowance: stored(value ?? 0) })}
                            />
                        </Field>
                        <Field className={FIELD_ROWS} label={`Otros descuentos${suffix}`} htmlFor="income-deductions">
                            <MoneyInput
                                id="income-deductions"
                                prefix="−$"
                                value={shown(sheet.otherDeductions)}
                                onValueChange={(value) => update({ otherDeductions: stored(value ?? 0) })}
                            />
                        </Field>
                        <Field
                            className={FIELD_ROWS}
                            label={`Salario con incapacidad${suffix}`}
                            help="disabilityIncome"
                            htmlFor="income-disability"
                            hint={income.usesDisabilityIncome ? 'Reemplaza el neto de este mes.' : undefined}
                        >
                            <MoneyInput
                                id="income-disability"
                                placeholder="Opcional"
                                value={sheet.disabilityIncome === null ? null : shown(sheet.disabilityIncome)}
                                onValueChange={(value) => update({ disabilityIncome: value === null ? null : stored(value) })}
                            />
                        </Field>
                    </>
                )}

                <Field
                    className={isNet ? `${FIELD_ROWS} sm:col-span-2` : FIELD_ROWS}
                    label="Sobrante mes anterior"
                    help="previousLeftover"
                    htmlFor="income-leftover"
                    hint={
                        pocketLeftover && pocketLeftover.amount !== sheet.previousLeftover ? (
                            <>
                                En {pocketLeftover.monthName} te sobraron {formatMoney(pocketLeftover.amount)} de
                                bolsillos.{' '}
                                <button
                                    type="button"
                                    onClick={() => update({ previousLeftover: pocketLeftover.amount })}
                                    className={ftInlineActionClassName}
                                >
                                    Usar ese valor
                                </button>
                            </>
                        ) : isBiweekly && sheet.leftoverDestination === 'AVAILABLE' && sheet.previousLeftover > 0 ? (
                            'Se suma a la 1.ª quincena.'
                        ) : undefined
                    }
                >
                    <MoneyInput
                        id="income-leftover"
                        placeholder="Opcional"
                        value={sheet.previousLeftover === 0 ? null : sheet.previousLeftover}
                        onValueChange={(value) => update({ previousLeftover: value ?? 0 })}
                    />
                </Field>
                <div className={CHOICE_ROW}>
                    <span className="text-[13px] font-medium text-ft-ink-2">El sobrante va</span>
                    <Segmented
                        label="Destino del sobrante"
                        options={DESTINATION_OPTIONS}
                        value={sheet.leftoverDestination}
                        onChange={(value) => update({ leftoverDestination: value })}
                    />
                </div>
            </div>
            <div className="mx-4 flex items-baseline justify-between gap-3 border-t border-ft-line-soft py-3.5 sm:mx-[18px]">
                <span className="text-sm text-ft-ink-2">{isBiweekly ? 'Ingreso neto del mes' : 'Ingreso neto'}</span>
                <span className="text-xl font-semibold text-ft-ink tabular">{formatMoney(income.netIncome)}</span>
            </div>
        </Panel>
    )
}
