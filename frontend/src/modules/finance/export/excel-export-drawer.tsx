'use client'

import { CalendarRange, FileSpreadsheet, Landmark } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import type { Workbook } from '../domain/types'
import { monthLabel, toIsoDate } from '../domain/year-month'
import { FtButton } from '../ui/button'
import { Drawer } from '../ui/drawer'
import { Field, SELECT_CHEVRON_STYLE, selectClassName } from '../ui/fields'
import { downloadFinanceExcel, preloadExcelLibrary } from './download-excel'
import { defaultExportRange, monthsInRange } from './export-range'

const FORM_ID = 'excel-export'

const CONTENTS = [
    { icon: CalendarRange, text: 'Resumen: cada mes elegido con su disponible, colchón y ahorro acumulado.' },
    { icon: FileSpreadsheet, text: 'Una hoja por mes: ingresos, gastos por categoría y cuenta, y totales con fórmulas.' },
    { icon: Landmark, text: 'Deudas: saldos, tasas y cuotas como están hoy.' },
] as const

function countLabel(count: number) {
    return count === 1 ? '1 mes' : `${count} meses`
}

export function ExcelExportDrawer({
    months,
    onDownloaded,
    onOpenChange,
    open,
    today,
    workbook,
    year,
}: {
    // Meses con hoja, en orden cronológico (al menos uno).
    months: readonly string[]
    onDownloaded: (fileName: string) => void
    onOpenChange: (open: boolean) => void
    open: boolean
    today: string
    workbook: Workbook
    year: number
}) {
    const [range, setRange] = useState(() => defaultExportRange(months, year) ?? { from: months[0], to: months[0] })
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const selected = monthsInRange(months, range.from, range.to)

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        if (busy) {
            return
        }

        setBusy(true)
        setError(null)

        try {
            const fileName = await downloadFinanceExcel({
                exportedOn: today || toIsoDate(new Date()),
                from: range.from,
                to: range.to,
                workbook,
            })

            onDownloaded(fileName)
        } catch {
            setError('No pudimos preparar el archivo. Revisa tu conexión e inténtalo de nuevo.')
        } finally {
            setBusy(false)
        }
    }

    return (
        <Drawer
            open={open}
            onOpenChange={onOpenChange}
            title="Descargar en Excel"
            description="Elige los meses. El archivo se arma en tu navegador con tus datos de FinTrack OS."
            footer={
                <>
                    <FtButton type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                        Cancelar
                    </FtButton>
                    <FtButton
                        type="submit"
                        form={FORM_ID}
                        variant="primary"
                        loading={busy}
                        loadingLabel="Preparando…"
                        onPointerEnter={preloadExcelLibrary}
                        onFocus={preloadExcelLibrary}
                    >
                        Descargar Excel
                    </FtButton>
                </>
            }
        >
            <form id={FORM_ID} className="flex flex-col gap-5" onSubmit={(event) => void submit(event)}>
                <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Desde" htmlFor={`${FORM_ID}-from`}>
                        <select
                            id={`${FORM_ID}-from`}
                            className={selectClassName}
                            style={SELECT_CHEVRON_STYLE}
                            value={range.from}
                            onChange={(event) => {
                                const from = event.target.value

                                // «Hasta» nunca queda antes de «Desde».
                                setRange((current) => ({ from, to: current.to < from ? from : current.to }))
                            }}
                        >
                            {months.map((month) => (
                                <option key={month} value={month}>
                                    {monthLabel(month)}
                                </option>
                            ))}
                        </select>
                    </Field>
                    <Field label="Hasta" htmlFor={`${FORM_ID}-to`}>
                        <select
                            id={`${FORM_ID}-to`}
                            className={selectClassName}
                            style={SELECT_CHEVRON_STYLE}
                            value={range.to}
                            onChange={(event) => {
                                const to = event.target.value

                                setRange((current) => ({ from: current.from, to }))
                            }}
                        >
                            {months
                                .filter((month) => month >= range.from)
                                .map((month) => (
                                    <option key={month} value={month}>
                                        {monthLabel(month)}
                                    </option>
                                ))}
                        </select>
                    </Field>
                </div>

                <p className="rounded-lg border border-ft-line-soft bg-ft-muted/50 px-3.5 py-3 text-sm text-ft-ink-2" aria-live="polite">
                    <span className="font-semibold text-ft-ink">{countLabel(selected.length)}</span>
                    {selected.length > 1
                        ? `: de ${monthLabel(range.from)} a ${monthLabel(range.to)}.`
                        : `: ${monthLabel(range.from)}.`}{' '}
                    Solo se incluyen los meses que tienen hoja.
                </p>

                <section aria-labelledby={`${FORM_ID}-contents`} className="flex flex-col gap-2.5">
                    <h3 id={`${FORM_ID}-contents`} className="text-[13px] font-medium text-ft-ink-2">
                        El archivo trae
                    </h3>
                    <ul className="flex flex-col gap-2.5">
                        {CONTENTS.map(({ icon: Icon, text }) => (
                            <li key={text} className="flex gap-2.5 text-sm leading-5 text-ft-ink">
                                <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ft-primary" />
                                {text}
                            </li>
                        ))}
                    </ul>
                    <p className="text-[12.5px] leading-5 text-ft-ink-3">
                        Si cambias un valor en Excel, los totales se recalculan. Los cambios en el archivo no vuelven a
                        FinTrack OS.
                    </p>
                </section>

                {error ? (
                    <p role="alert" className="text-sm font-medium text-ft-neg">
                        {error}
                    </p>
                ) : null}
            </form>
        </Drawer>
    )
}
