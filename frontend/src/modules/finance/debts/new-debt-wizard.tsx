'use client'

import { ArrowLeft, ArrowRight, Check, ChevronDown } from 'lucide-react'
import { type FormEvent, type ReactNode, type RefObject, useEffect, useRef, useState } from 'react'

import { cn } from '@/shared/lib/utils'
import { myMinimumOf, sharedAmountExceedsBalance } from '../domain/debt-plan'
import { annualToMonthlyRate, type DebtPreview, monthlyToAnnualRate, previewDebt } from '../domain/debt-rates'
import { formatMoney, formatRate } from '../lib/format'
import { createId } from '../store/create-id'
import { useWorkbookActions } from '../store/workbook-context'
import { FtButton } from '../ui/button'
import {
    Field,
    FieldError,
    inputClassName,
    MoneyInput,
    PercentInput,
    SELECT_CHEVRON_STYLE,
    Segmented,
    selectClassName,
    Switch,
} from '../ui/fields'
import {
    DAY_OPTIONS,
    type DebtDraft,
    EMPTY_DEBT,
    PAYMENT_CAP_HINT,
    SHARED_ERROR_ID,
    SharedPercentInput,
    sharedErrorOf,
} from './debt-form-parts'

type Step = 1 | 2 | 3 | 4 | 5
type RateBasis = 'ANNUAL' | 'MONTHLY'
type Update = (patch: Partial<DebtDraft>) => void

const STEPS: Record<Step, { lead: string; title: string }> = {
    1: { lead: 'Empecemos por lo básico. Antes de guardar puedes revisar y cambiar todo.', title: '¿Qué debes?' },
    2: { lead: 'Escribe el saldo total que aparece en tu último extracto, no solo la cuota.', title: '¿Cuánto debes?' },
    3: { lead: 'Busca en tu extracto el «pago mínimo». Si cambia el otro mes, lo actualizas en la deuda.', title: '¿Cuánto pagas al mes?' },
    4: { lead: 'En el extracto aparece como «tasa de interés». Puede venir mensual o anual: escríbela como la veas.', title: '¿Cuánto interés te cobran?' },
    5: { lead: 'Si algo no cuadra, cámbialo aquí mismo.', title: 'Revisa antes de guardar' },
}

const STEP_COUNT = 5

const NAME_PRESETS = ['Tarjeta de crédito', 'Crédito de libre inversión', 'Vehículo', 'Celular', 'Préstamo personal'] as const

const CHIP_CLASS =
    'min-h-11 cursor-pointer rounded-full border border-ft-line bg-white px-3.5 text-[13px] font-medium text-ft-ink-2 transition-colors duration-150 focus-ring hover:border-ft-ink-3 hover:text-ft-ink aria-pressed:border-ft-primary aria-pressed:bg-ft-primary-soft aria-pressed:text-ft-primary-hover lg:min-h-10'

const LINK_CLASS =
    'min-h-11 cursor-pointer rounded-md px-1 text-[13px] font-medium text-ft-primary focus-ring hover:text-ft-primary-hover lg:min-h-9'

const OPTIONAL = <span className="font-normal text-ft-ink-3">(opcional)</span>

function Amount({ children }: { children: ReactNode }) {
    return <span className="font-semibold whitespace-nowrap text-ft-ink tabular">{children}</span>
}

function monthsLabel(months: number) {
    return months === 1 ? '1 mes' : `${months} meses`
}

function StepHeader({ headingRef, step }: { headingRef: RefObject<HTMLHeadingElement | null>; step: Step }) {
    return (
        <div className="flex flex-col gap-2">
            <p aria-live="polite" className="text-[12.5px] font-medium text-ft-ink-3">
                Paso {step} de {STEP_COUNT}
            </p>
            <div aria-hidden="true" className="grid grid-cols-5 gap-1">
                {Array.from({ length: STEP_COUNT }, (_, index) => (
                    <span
                        key={index}
                        className={cn(
                            'h-1 rounded-full transition-colors duration-200 motion-reduce:transition-none',
                            index < step ? 'bg-ft-primary' : 'bg-ft-line-soft',
                        )}
                    />
                ))}
            </div>
            <h3
                ref={headingRef}
                tabIndex={-1}
                className="mt-1.5 text-xl font-semibold tracking-[-0.015em] text-ft-ink outline-none"
            >
                {STEPS[step].title}
            </h3>
            <p className="text-sm leading-relaxed text-ft-ink-2">{STEPS[step].lead}</p>
        </div>
    )
}

function PayoffLine({ isShared, preview }: { isShared: boolean; preview: DebtPreview }) {
    if (preview.myMinimum <= 0) {
        return <>Escribe la cuota en el paso 3 para ver en cuánto tiempo la terminas.</>
    }

    const payment = isShared ? (
        <>
            tu parte de la cuota, <Amount>{formatMoney(preview.myMinimum)}</Amount>,
        </>
    ) : (
        <>
            la cuota de <Amount>{formatMoney(preview.myMinimum)}</Amount>
        </>
    )

    if (preview.monthsToPayOff === null) {
        return (
            <span className="font-medium text-ft-neg">
                Con <Amount>{formatMoney(preview.myMinimum)}</Amount> al mes, los intereses se comen el pago y la deuda no
                baja. Revisa la cuota o la tasa.
            </span>
        )
    }

    return (
        <>
            Si pagas {payment} cada mes, terminas en unos <Amount>{monthsLabel(preview.monthsToPayOff)}</Amount>.
        </>
    )
}

function WhatStep({ draft, update }: { draft: DebtDraft; update: Update }) {
    return (
        <>
            <div>
                <p className="mb-1.5 text-[13px] font-medium text-ft-ink-2">Elige una o escribe la tuya</p>
                <div className="flex flex-wrap gap-2">
                    {NAME_PRESETS.map((preset) => (
                        <button
                            key={preset}
                            type="button"
                            aria-pressed={draft.name === preset}
                            className={CHIP_CLASS}
                            onClick={() => update({ name: preset })}
                        >
                            {preset}
                        </button>
                    ))}
                </div>
            </div>
            <Field label="Nombre" htmlFor="debt-name" hint="Así la verás en tu plan.">
                <input
                    id="debt-name"
                    required
                    className={inputClassName}
                    value={draft.name}
                    maxLength={80}
                    autoComplete="off"
                    onChange={(event) => update({ name: event.target.value })}
                />
            </Field>
            <Field label="¿A quién le debes?" htmlFor="debt-lender" hint="El banco, la tienda o la persona. Opcional.">
                <input
                    id="debt-lender"
                    className={inputClassName}
                    value={draft.lender ?? ''}
                    maxLength={120}
                    autoComplete="off"
                    onChange={(event) => update({ lender: event.target.value || null })}
                />
            </Field>
        </>
    )
}

function BalanceStep({
    draft,
    isShared,
    onSharedChange,
    preview,
    update,
}: {
    draft: DebtDraft
    isShared: boolean
    onSharedChange: (shared: boolean) => void
    preview: DebtPreview
    update: Update
}) {
    const sharedError = sharedErrorOf(draft)
    const sharedMode = draft.sharedPercent !== null ? 'PERCENT' : 'AMOUNT'

    return (
        <>
            <Field
                label="Saldo total"
                htmlFor="debt-balance"
                hint="Si no tienes el extracto a la mano, pon un valor aproximado y lo ajustas después."
            >
                <MoneyInput
                    id="debt-balance"
                    required
                    aria-describedby={sharedError ? SHARED_ERROR_ID : undefined}
                    value={draft.totalBalance || null}
                    onValueChange={(totalBalance) => update({ totalBalance: totalBalance ?? 0 })}
                />
            </Field>
            <div className="flex flex-col gap-3 rounded-lg border border-ft-line-soft bg-ft-hover p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-medium text-ft-ink-2">¿Alguien te ayuda a pagarla?</span>
                    <Segmented
                        label="¿Alguien te ayuda a pagarla?"
                        value={isShared ? 'YES' : 'NO'}
                        options={[
                            { label: 'No', value: 'NO' },
                            { label: 'Sí', value: 'YES' },
                        ]}
                        onChange={(answer) => onSharedChange(answer === 'YES')}
                    />
                </div>
                {isShared ? (
                    <>
                        <Field label="¿Quién?" htmlFor="debt-shared-with">
                            <input
                                id="debt-shared-with"
                                className={inputClassName}
                                value={draft.sharedWith ?? ''}
                                maxLength={60}
                                autoComplete="off"
                                onChange={(event) => update({ sharedWith: event.target.value || null })}
                            />
                        </Field>
                        <div className="min-w-0">
                            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                                <label
                                    htmlFor={sharedMode === 'PERCENT' ? 'debt-shared-percent' : 'debt-shared-amount'}
                                    className="text-[13px] font-medium text-ft-ink-2"
                                >
                                    Su parte de la deuda
                                </label>
                                <Segmented
                                    label="Cómo se reparte"
                                    value={sharedMode}
                                    options={[
                                        { label: 'Valor', value: 'AMOUNT' },
                                        { label: 'Porcentaje', value: 'PERCENT' },
                                    ]}
                                    onChange={(mode) => update(mode === 'PERCENT' ? { sharedPercent: 50 } : { sharedPercent: null })}
                                />
                            </div>
                            {sharedMode === 'PERCENT' ? (
                                <SharedPercentInput
                                    key="percent"
                                    value={draft.sharedPercent ?? 0}
                                    onValueChange={(sharedPercent) => update({ sharedPercent })}
                                />
                            ) : (
                                <MoneyInput
                                    id="debt-shared-amount"
                                    aria-invalid={sharedError ? true : undefined}
                                    aria-describedby={sharedError ? SHARED_ERROR_ID : undefined}
                                    value={draft.sharedAmount || null}
                                    onValueChange={(sharedAmount) => update({ sharedAmount: sharedAmount ?? 0 })}
                                />
                            )}
                            <FieldError id={SHARED_ERROR_ID} message={sharedError} />
                        </div>
                        <Field
                            label="Cuánto pone al mes"
                            htmlFor="debt-partner"
                            hint="Se resta de la cuota para saber cuánto pagas tú."
                        >
                            <MoneyInput
                                id="debt-partner"
                                value={draft.partnerContribution || null}
                                onValueChange={(partnerContribution) => update({ partnerContribution: partnerContribution ?? 0 })}
                            />
                        </Field>
                        <p className="text-sm text-ft-ink-2">
                            Tu parte del saldo: <Amount>{formatMoney(preview.myBalance)}</Amount>
                        </p>
                    </>
                ) : (
                    <p className="text-[12.5px] text-ft-ink-3">Por ejemplo, si la pagas a medias con tu pareja o un familiar.</p>
                )}
            </div>
        </>
    )
}

function PaymentStep({
    draft,
    isShared,
    preview,
    update,
}: {
    draft: DebtDraft
    isShared: boolean
    preview: DebtPreview
    update: Update
}) {
    return (
        <>
            <Field label="Cuota mínima del extracto" htmlFor="debt-minimum" hint="Lo mínimo que te piden pagar este mes.">
                <MoneyInput
                    id="debt-minimum"
                    value={draft.minimumPayment || null}
                    onValueChange={(minimumPayment) => update({ minimumPayment: minimumPayment ?? 0 })}
                />
            </Field>
            {isShared && draft.partnerContribution > 0 ? (
                <p className="-mt-2 text-sm text-ft-ink-2">
                    Tu parte de la cuota: <Amount>{formatMoney(preview.myMinimum)}</Amount>
                </p>
            ) : null}
            <Field
                label="Día de pago"
                htmlFor="debt-day"
                hint="Con este día la ves en el calendario y en la quincena que le toca."
            >
                <select
                    id="debt-day"
                    className={selectClassName}
                    style={SELECT_CHEVRON_STYLE}
                    value={draft.dueDay ?? ''}
                    onChange={(event) => update({ dueDay: event.target.value ? Number(event.target.value) : null })}
                >
                    <option value="">Sin día fijo</option>
                    {DAY_OPTIONS.map((day) => (
                        <option key={day} value={day}>
                            Día {day}
                        </option>
                    ))}
                </select>
            </Field>
            <Field label={<>Fechas de corte y pago {OPTIONAL}</>} htmlFor="debt-dates">
                <input
                    id="debt-dates"
                    className={inputClassName}
                    value={draft.datesNote ?? ''}
                    maxLength={120}
                    placeholder="Corte 20, pago 5"
                    autoComplete="off"
                    onChange={(event) => update({ datesNote: event.target.value || null })}
                />
            </Field>
        </>
    )
}

function RateExample({ draft, isShared, preview }: { draft: DebtDraft; isShared: boolean; preview: DebtPreview }) {
    if (preview.myBalance <= 0) {
        return null
    }

    const balance = isShared ? (
        <>
            De tu parte del saldo, <Amount>{formatMoney(preview.myBalance)}</Amount>,
        </>
    ) : (
        <>
            De tu saldo de <Amount>{formatMoney(preview.myBalance)}</Amount>,
        </>
    )

    return (
        <section aria-label="Ejemplo con tus números" className="flex flex-col gap-2 rounded-lg bg-ft-primary-soft px-4 py-3.5">
            <p className="text-[13px] font-semibold text-ft-primary-hover">Así se ve con tus números</p>
            <p className="text-sm leading-relaxed text-ft-ink">
                {draft.monthlyRate + draft.insuranceRate > 0 ? (
                    <>
                        {balance} este mes pagas <Amount>{formatMoney(preview.interestThisMonth)}</Amount> solo de intereses
                        {preview.insuranceThisMonth > 0 ? (
                            <>
                                {' '}
                                y <Amount>{formatMoney(preview.insuranceThisMonth)}</Amount> de seguro
                            </>
                        ) : null}
                        .
                    </>
                ) : (
                    'Sin tasa no se suman intereses, y el plan pondrá esta deuda de última al decidir qué pagar primero.'
                )}
            </p>
            <p className="text-sm leading-relaxed text-ft-ink">
                <PayoffLine isShared={isShared} preview={preview} />
            </p>
            <p className="text-[12.5px] text-ft-ink-2">Cálculo aproximado con el saldo, la tasa y la cuota de hoy.</p>
        </section>
    )
}

function RateStep({
    annualRate,
    draft,
    isShared,
    onAnnualRateChange,
    onBasisChange,
    preview,
    rateBasis,
    update,
}: {
    annualRate: number
    draft: DebtDraft
    isShared: boolean
    onAnnualRateChange: (annualRate: number) => void
    onBasisChange: (basis: RateBasis) => void
    preview: DebtPreview
    rateBasis: RateBasis
    update: Update
}) {
    const [helpOpen, setHelpOpen] = useState(false)
    const isAnnual = rateBasis === 'ANNUAL'
    const rateHint = isAnnual
        ? annualRate > 0
            ? `Equivale a ${formatRate(draft.monthlyRate)} mensual. El plan usa la mensual.`
            : 'Por ejemplo: 28,32 %.'
        : draft.monthlyRate > 0
          ? `Equivale a ${formatRate(monthlyToAnnualRate(draft.monthlyRate))} anual (E.A.).`
          : 'Por ejemplo: 2,1 %.'

    return (
        <>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-ft-ink-2">Tu extracto dice</span>
                <Segmented
                    label="Cómo aparece la tasa en tu extracto"
                    value={rateBasis}
                    options={[
                        { label: 'Mensual (M.V.)', value: 'MONTHLY' },
                        { label: 'Anual (E.A.)', value: 'ANNUAL' },
                    ]}
                    onChange={onBasisChange}
                />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
                <Field label={isAnnual ? 'Tasa anual (E.A.)' : 'Tasa mensual (M.V.)'} htmlFor="debt-rate" hint={rateHint}>
                    {isAnnual ? (
                        <PercentInput key="annual" id="debt-rate" value={annualRate} onValueChange={onAnnualRateChange} />
                    ) : (
                        <PercentInput
                            key="monthly"
                            id="debt-rate"
                            value={draft.monthlyRate}
                            onValueChange={(monthlyRate) => update({ monthlyRate })}
                        />
                    )}
                </Field>
                <Field label={<>Seguro al mes {OPTIONAL}</>} htmlFor="debt-insurance" hint="Si te cobran seguro aparte.">
                    <PercentInput
                        id="debt-insurance"
                        value={draft.insuranceRate}
                        onValueChange={(insuranceRate) => update({ insuranceRate })}
                    />
                </Field>
            </div>
            <RateExample draft={draft} isShared={isShared} preview={preview} />
            <div>
                <button
                    type="button"
                    aria-expanded={helpOpen}
                    aria-controls="debt-rate-help"
                    className={cn(LINK_CLASS, '-ml-1 inline-flex items-center gap-1')}
                    onClick={() => setHelpOpen((open) => !open)}
                >
                    No sé mi tasa
                    <ChevronDown
                        aria-hidden="true"
                        className={cn('size-4 transition-transform duration-150 motion-reduce:transition-none', helpOpen && 'rotate-180')}
                    />
                </button>
                {helpOpen ? (
                    <p id="debt-rate-help" className="text-[13px] leading-5 text-ft-ink-2">
                        Búscala en el extracto o en la app del banco como «tasa de interés», «tasa M.V.» o «tasa E.A.». Si
                        la dejas en 0, puedes guardar igual: el plan la pondrá de última al decidir qué pagar primero, y
                        la puedes completar después.
                    </p>
                ) : null}
            </div>
        </>
    )
}

function ReviewRow({ children, label, onChange }: { children: ReactNode; label: string; onChange: () => void }) {
    return (
        <div className="flex items-start justify-between gap-3 py-3">
            <div className="min-w-0">
                <dt className="text-[12.5px] font-medium text-ft-ink-3">{label}</dt>
                <dd className="mt-0.5 text-sm leading-relaxed text-ft-ink">{children}</dd>
            </div>
            <button type="button" className={cn(LINK_CLASS, '-mt-2.5 flex-none')} aria-label={`Cambiar: ${label.toLowerCase()}`} onClick={onChange}>
                Cambiar
            </button>
        </div>
    )
}

function ReviewStep({
    draft,
    error,
    goTo,
    isShared,
    preview,
    update,
}: {
    draft: DebtDraft
    error: string | null
    goTo: (step: Step) => void
    isShared: boolean
    preview: DebtPreview
    update: Update
}) {
    const [moreOpen, setMoreOpen] = useState(false)
    const manualMinimum = draft.myMinimumOverride !== null
    const autoMinimum = myMinimumOf({ ...draft, myMinimumOverride: null })
    const partner = draft.sharedWith ?? 'otra persona'

    return (
        <>
            <dl className="divide-y divide-ft-line-soft border-y border-ft-line-soft">
                <ReviewRow label="Qué debes" onChange={() => goTo(1)}>
                    {draft.name.trim()}
                    {draft.lender ? ` · ${draft.lender}` : ''}
                </ReviewRow>
                <ReviewRow label="Cuánto debes" onChange={() => goTo(2)}>
                    <Amount>{formatMoney(draft.totalBalance)}</Amount>
                    {isShared ? (
                        <>
                            {' '}
                            · compartida con {partner}, tu parte <Amount>{formatMoney(preview.myBalance)}</Amount>
                        </>
                    ) : (
                        ' · la pagas sin ayuda'
                    )}
                </ReviewRow>
                <ReviewRow label="Cuota del mes" onChange={() => goTo(3)}>
                    <Amount>{formatMoney(draft.minimumPayment)}</Amount>
                    {preview.myMinimum !== draft.minimumPayment ? (
                        <>
                            {' '}
                            · tu parte <Amount>{formatMoney(preview.myMinimum)}</Amount>
                        </>
                    ) : null}
                    {draft.dueDay ? ` · día ${draft.dueDay}` : ' · sin día fijo'}
                    {draft.datesNote ? ` · ${draft.datesNote}` : ''}
                </ReviewRow>
                <ReviewRow label="Interés" onChange={() => goTo(4)}>
                    {draft.monthlyRate > 0 ? (
                        <>
                            <Amount>{formatRate(draft.monthlyRate)}</Amount> mensual (
                            <Amount>{formatRate(monthlyToAnnualRate(draft.monthlyRate))}</Amount> anual)
                            {preview.interestThisMonth > 0 ? (
                                <>
                                    {' '}
                                    · <Amount>{formatMoney(preview.interestThisMonth)}</Amount> de intereses este mes
                                </>
                            ) : null}
                        </>
                    ) : (
                        'Sin tasa: el plan la pondrá de última'
                    )}
                    {draft.insuranceRate > 0 ? ` · seguro ${formatRate(draft.insuranceRate)} al mes` : ''}
                </ReviewRow>
            </dl>
            {preview.myBalance > 0 ? (
                <p className="rounded-lg border border-ft-line-soft bg-ft-hover px-3.5 py-3 text-sm leading-relaxed text-ft-ink">
                    <PayoffLine isShared={isShared} preview={preview} />
                    {preview.monthsToPayOff ? ' El plan te dirá cuánto abonar de más para salir antes.' : null}
                </p>
            ) : null}
            <div>
                <button
                    type="button"
                    aria-expanded={moreOpen}
                    aria-controls="debt-more-options"
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-ft-line bg-white px-3.5 text-left text-sm font-medium text-ft-ink transition-colors duration-150 focus-ring hover:bg-ft-hover"
                    onClick={() => setMoreOpen((open) => !open)}
                >
                    Más opciones: tope al mes y notas
                    <ChevronDown
                        aria-hidden="true"
                        className={cn('size-4 flex-none transition-transform duration-150 motion-reduce:transition-none', moreOpen && 'rotate-180')}
                    />
                </button>
                {moreOpen ? (
                    <div id="debt-more-options" className="mt-3 flex flex-col gap-4">
                        <Field label="Mi tope al mes" htmlFor="debt-cap" hint={PAYMENT_CAP_HINT} help="debtCap">
                            <MoneyInput
                                id="debt-cap"
                                placeholder="Sin tope"
                                value={draft.paymentCap}
                                onValueChange={(paymentCap) => update({ paymentCap })}
                            />
                        </Field>
                        <div className="rounded-lg border border-ft-line-soft bg-ft-hover p-3">
                            <Switch
                                checked={manualMinimum}
                                label="Definir mi cuota mínima a mano"
                                onCheckedChange={(checked) => update({ myMinimumOverride: checked ? autoMinimum : null })}
                            />
                            {manualMinimum ? (
                                <div className="mt-2">
                                    <Field label="Mi cuota mínima" htmlFor="debt-my-minimum">
                                        <MoneyInput
                                            id="debt-my-minimum"
                                            value={draft.myMinimumOverride}
                                            onValueChange={(myMinimumOverride) => update({ myMinimumOverride: myMinimumOverride ?? 0 })}
                                        />
                                    </Field>
                                </div>
                            ) : (
                                <p className="mt-1 text-[13px] text-ft-ink-3">
                                    Para pactos distintos a restar el aporte, como pagar solo la mitad de la cuota.
                                </p>
                            )}
                        </div>
                        <Field label="Notas" htmlFor="debt-notes">
                            <textarea
                                id="debt-notes"
                                rows={3}
                                maxLength={300}
                                className={`${inputClassName} h-auto py-2`}
                                value={draft.notes ?? ''}
                                onChange={(event) => update({ notes: event.target.value || null })}
                            />
                        </Field>
                    </div>
                ) : null}
            </div>
            {error ? (
                <p role="alert" className="text-sm font-medium text-ft-neg">
                    {error}
                </p>
            ) : null}
        </>
    )
}

// Asistente de deuda nueva: un paso por pregunta, en el mismo panel lateral. Cada paso es un
// formulario: «Siguiente» valida sus campos con el navegador antes de avanzar, y solo el resumen
// guarda. Atrás conserva lo escrito; cerrar el panel descarta el borrador.
export function NewDebtWizard({ onClose }: { onClose: () => void }) {
    const actions = useWorkbookActions()
    const [draft, setDraft] = useState<DebtDraft>(EMPTY_DEBT)
    const [step, setStep] = useState<Step>(1)
    const [isShared, setIsShared] = useState(false)
    const [rateBasis, setRateBasis] = useState<RateBasis>('MONTHLY')
    const [annualRate, setAnnualRate] = useState(0)
    // Una deuda nueva = una acción: los reintentos de este asistente conservan su identidad.
    const [clientId] = useState(createId)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const headingRef = useRef<HTMLHeadingElement>(null)
    const focusHeading = useRef(false)
    const preview = previewDebt(draft)
    const update: Update = (patch) => setDraft((current) => ({ ...current, ...patch }))
    const canAdvance =
        step === 1 ? draft.name.trim().length > 0 : step === 2 ? !sharedAmountExceedsBalance(draft) : !busy

    useEffect(() => {
        if (focusHeading.current) {
            focusHeading.current = false
            headingRef.current?.focus()
        }
    }, [step])

    const goTo = (next: Step) => {
        focusHeading.current = true
        setStep(next)
    }

    const changeShared = (shared: boolean) => {
        setIsShared(shared)

        if (!shared) {
            update({ partnerContribution: 0, sharedAmount: 0, sharedPercent: null, sharedWith: null })
        }
    }

    const changeBasis = (basis: RateBasis) => {
        if (basis === 'ANNUAL') {
            setAnnualRate(monthlyToAnnualRate(draft.monthlyRate))
        }

        setRateBasis(basis)
    }

    const changeAnnualRate = (fraction: number) => {
        const monthlyRate = annualToMonthlyRate(fraction)

        setAnnualRate(fraction)

        if (monthlyRate !== null) {
            update({ monthlyRate })
        }
    }

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        if (!event.currentTarget.reportValidity() || !canAdvance) {
            return
        }

        if (step < STEP_COUNT) {
            goTo((step + 1) as Step)

            return
        }

        setBusy(true)
        setError(null)

        try {
            await actions.createDebt({ ...draft, name: draft.name.trim() }, clientId)
            onClose()
        } catch (createError) {
            setError(createError instanceof Error ? createError.message : 'No pudimos guardar la deuda.')
            setBusy(false)
        }
    }

    return (
        <div className="flex min-h-full flex-col gap-[18px]">
            <StepHeader headingRef={headingRef} step={step} />
            <form key={step} onSubmit={submit} className="flex flex-1 flex-col gap-[18px]">
                {step === 1 ? <WhatStep draft={draft} update={update} /> : null}
                {step === 2 ? (
                    <BalanceStep draft={draft} isShared={isShared} onSharedChange={changeShared} preview={preview} update={update} />
                ) : null}
                {step === 3 ? <PaymentStep draft={draft} isShared={isShared} preview={preview} update={update} /> : null}
                {step === 4 ? (
                    <RateStep
                        annualRate={annualRate}
                        draft={draft}
                        isShared={isShared}
                        onAnnualRateChange={changeAnnualRate}
                        onBasisChange={changeBasis}
                        preview={preview}
                        rateBasis={rateBasis}
                        update={update}
                    />
                ) : null}
                {step === 5 ? (
                    <ReviewStep draft={draft} error={error} goTo={goTo} isShared={isShared} preview={preview} update={update} />
                ) : null}
                <div className="sticky bottom-0 -mx-5 -mb-5 mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-ft-line bg-ft-card px-5 py-4">
                    {step === 1 ? (
                        <FtButton type="button" variant="secondary" onClick={onClose}>
                            Cancelar
                        </FtButton>
                    ) : (
                        <FtButton type="button" variant="secondary" onClick={() => goTo((step - 1) as Step)}>
                            <ArrowLeft aria-hidden="true" />
                            Atrás
                        </FtButton>
                    )}
                    {step < STEP_COUNT ? (
                        <FtButton type="submit" variant="primary" disabled={!canAdvance}>
                            Siguiente
                            <ArrowRight aria-hidden="true" />
                        </FtButton>
                    ) : (
                        <FtButton type="submit" variant="primary" disabled={!canAdvance} loading={busy} loadingLabel="Guardando…">
                            <Check aria-hidden="true" />
                            Guardar deuda
                        </FtButton>
                    )}
                </div>
            </form>
        </div>
    )
}
