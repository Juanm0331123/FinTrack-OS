import type { ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'
import type { MonthSheetSummary } from '../domain/month-sheet'
import type { PayPeriod } from '../domain/pay-periods'
import { formatMoney } from '../lib/format'
import type { HelpTopic } from '../lib/help-texts'
import { HelpTip } from '../ui/help-tip'
import { Meter } from '../ui/layout-parts'

function Kpi({
    caption,
    captionTone,
    children,
    className,
    help,
    label,
    value,
    valueTone,
}: {
    caption?: ReactNode
    captionTone?: 'neg' | 'pos'
    children?: ReactNode
    className?: string
    help?: HelpTopic
    label: string
    value: string
    valueTone?: 'neg'
}) {
    return (
        <div className={cn('min-w-0 bg-ft-card px-4 py-4 sm:px-[18px]', className)}>
            <dt className="flex items-center gap-1.5 text-[13px] font-medium text-ft-ink-3">
                {label}
                {help ? <HelpTip topic={help} /> : null}
            </dt>
            {/* El monto se muestra íntegro: con cifras grandes o texto ampliado envuelve en vez de cortarse. */}
            <dd
                className={cn(
                    'mt-1 text-xl leading-tight font-semibold tracking-[-0.015em] text-ft-ink tabular [overflow-wrap:anywhere] sm:text-[22px]',
                    valueTone === 'neg' && 'text-ft-neg',
                )}
            >
                {value}
            </dd>
            {caption ? (
                <dd
                    className={cn(
                        'mt-0.5 text-[12.5px] text-ft-ink-3',
                        captionTone === 'pos' && 'text-ft-pos',
                        captionTone === 'neg' && 'font-medium text-ft-neg',
                    )}
                >
                    {caption}
                </dd>
            ) : null}
            {children}
        </div>
    )
}

function cushionRatio(summary: MonthSheetSummary) {
    if (summary.cushion > 0) {
        return Math.round((summary.available / summary.cushion) * 100)
    }

    return summary.available > 0 ? 100 : 0
}

export function KpiCard({
    accumulatedSavings,
    isNetMode,
    summary,
}: {
    accumulatedSavings: number
    isNetMode: boolean
    summary: MonthSheetSummary
}) {
    const ratio = cushionRatio(summary)

    return (
        <section aria-label="Resumen del mes" className="overflow-hidden rounded-xl border border-ft-line">
            <dl className="grid grid-cols-2 gap-px bg-ft-line-soft lg:grid-cols-5">
                <Kpi
                    label="Ingreso neto"
                    help="netIncome"
                    value={formatMoney(summary.netIncome)}
                    caption={
                        isNetMode
                            ? 'Lo que te llega a la cuenta'
                            : summary.usesDisabilityIncome
                              ? 'Con salario de incapacidad'
                              : 'Salario menos descuentos'
                    }
                />
                <Kpi
                    label="Total gastos"
                    help="totalExpenses"
                    value={formatMoney(summary.totalExpenses)}
                    caption={`${summary.entryCount} ${summary.entryCount === 1 ? 'movimiento' : 'movimientos'}`}
                />
                <Kpi
                    label="Disponible"
                    help="available"
                    value={formatMoney(summary.available)}
                    valueTone={summary.isOverspent ? 'neg' : undefined}
                    caption={
                        summary.pockets.overspent > 0
                            ? `${formatMoney(summary.pockets.overspent)} de más en bolsillos`
                            : undefined
                    }
                    captionTone="neg"
                >
                    <dd className="mt-2">
                        <Meter
                            value={ratio}
                            label={`Disponible frente al colchón: ${ratio}%`}
                        />
                    </dd>
                </Kpi>
                <Kpi
                    label="Excedente sobre colchón"
                    help="surplus"
                    value={formatMoney(summary.surplus)}
                    caption={`Colchón ${formatMoney(summary.cushion)}`}
                    captionTone={summary.meetsCushion ? 'pos' : undefined}
                />
                <Kpi
                    className="col-span-2 lg:col-span-1"
                    label="Ahorro del mes"
                    help="monthSavings"
                    value={formatMoney(summary.savings)}
                    caption={`Acumulado ${formatMoney(accumulatedSavings)}`}
                />
            </dl>
        </section>
    )
}

export type PayHalf = 'first' | 'second'

function carryCaption(half: PayHalf, carryIn: number) {
    if (carryIn === 0) {
        return half === 'first' ? 'Primer pago del mes' : 'Segundo pago del mes'
    }

    if (half === 'first') {
        return `Más ${formatMoney(carryIn)} del sobrante`
    }

    return carryIn > 0
        ? `Más ${formatMoney(carryIn)} que quedó de la 1.ª`
        : `Menos ${formatMoney(-carryIn)} que faltó en la 1.ª`
}

function remainingCaption(half: PayHalf, remaining: number) {
    if (half === 'second') {
        return 'Es el disponible del mes'
    }

    return remaining < 0 ? `Te faltan ${formatMoney(-remaining)} en esta quincena` : 'Pasa a la 2.ª quincena'
}

// Resumen de una quincena con la misma tarjeta del mes. La 2.ª termina en el disponible del mes,
// así que conserva el colchón; la 1.ª muestra el ingreso de todo el mes como referencia.
export function PayPeriodKpiCard({
    accumulatedSavings,
    half,
    period,
    summary,
}: {
    accumulatedSavings: number
    half: PayHalf
    period: PayPeriod
    summary: MonthSheetSummary
}) {
    const isShort = period.remaining < 0
    const ratio = cushionRatio(summary)
    const bills = period.items.filter((item) => !item.isHalf)
    const pocketShare = period.items.reduce((total, item) => (item.isHalf ? total + item.amount : total), 0)
    const billsCaption = `${bills.length} ${bills.length === 1 ? 'pago' : 'pagos'}`

    return (
        <section
            aria-label={half === 'first' ? 'Resumen de la 1.ª quincena' : 'Resumen de la 2.ª quincena'}
            className="overflow-hidden rounded-xl border border-ft-line"
        >
            <dl className="grid grid-cols-2 gap-px bg-ft-line-soft lg:grid-cols-5">
                <Kpi
                    label={half === 'first' ? 'Te llega el 15' : 'Te llega a fin de mes'}
                    value={formatMoney(period.income)}
                    caption={carryCaption(half, period.carryIn)}
                    captionTone={period.carryIn < 0 ? 'neg' : undefined}
                />
                <Kpi
                    label="Gastos de la quincena"
                    help="biweeklyExpenses"
                    value={formatMoney(period.expenses)}
                    caption={
                        pocketShare > 0
                            ? `${billsCaption} y ${formatMoney(pocketShare)} de bolsillos (la mitad)`
                            : billsCaption
                    }
                />
                <Kpi
                    label="Te queda"
                    help="biweeklyLeft"
                    value={formatMoney(period.remaining)}
                    valueTone={isShort ? 'neg' : undefined}
                    caption={remainingCaption(half, period.remaining)}
                    captionTone={isShort ? 'neg' : undefined}
                >
                    {half === 'second' ? (
                        <dd className="mt-2">
                            <Meter value={ratio} label={`Disponible frente al colchón: ${ratio}%`} />
                        </dd>
                    ) : null}
                </Kpi>
                {half === 'first' ? (
                    <Kpi label="Ingreso del mes" value={formatMoney(summary.netIncome)} caption="Suma de las dos quincenas" />
                ) : (
                    <Kpi
                        label="Excedente sobre colchón"
                        help="surplus"
                        value={formatMoney(summary.surplus)}
                        caption={`Colchón ${formatMoney(summary.cushion)}`}
                        captionTone={summary.meetsCushion ? 'pos' : undefined}
                    />
                )}
                <Kpi
                    className="col-span-2 lg:col-span-1"
                    label="Ahorro del mes"
                    help="monthSavings"
                    value={formatMoney(summary.savings)}
                    caption={`Acumulado ${formatMoney(accumulatedSavings)}`}
                />
            </dl>
        </section>
    )
}
