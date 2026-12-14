import { shortMonthLabel, yearOf } from '../domain/year-month'
import type { MonthSheet } from '../domain/types'

export type ExportRange = { from: string; to: string }

// Meses con hoja, en orden cronológico: son los únicos que se pueden exportar.
export function exportableMonths(sheets: readonly Pick<MonthSheet, 'yearMonth'>[]) {
    return sheets.map((sheet) => sheet.yearMonth).sort()
}

// Por defecto, el año que se está viendo; si ese año no tiene hojas, todos los meses.
export function defaultExportRange(months: readonly string[], year: number): ExportRange | null {
    const ofYear = months.filter((month) => yearOf(month) === year)
    const pool = ofYear.length > 0 ? ofYear : months

    return pool.length > 0 ? { from: pool[0], to: pool[pool.length - 1] } : null
}

export function monthsInRange(months: readonly string[], from: string, to: string) {
    return months.filter((month) => month >= from && month <= to)
}

// «Sep 2026»: único por mes, corto y sin los caracteres que Excel no admite en el nombre de una hoja.
export function excelSheetName(yearMonth: string) {
    return `${shortMonthLabel(yearMonth)} ${yearOf(yearMonth)}`
}

export function exportFileName(from: string, to: string) {
    return from === to ? `FinTrack-OS_${from}.xlsx` : `FinTrack-OS_${from}_a_${to}.xlsx`
}
