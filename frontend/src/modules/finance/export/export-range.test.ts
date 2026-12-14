import { describe, expect, it } from 'vitest'

import {
    defaultExportRange,
    excelSheetName,
    exportableMonths,
    exportFileName,
    monthsInRange,
} from './export-range'

const sheets = [{ yearMonth: '2026-03' }, { yearMonth: '2025-12' }, { yearMonth: '2026-01' }, { yearMonth: '2027-02' }]

describe('exportableMonths', () => {
    it('lista los meses con hoja en orden cronológico', () => {
        expect(exportableMonths(sheets)).toEqual(['2025-12', '2026-01', '2026-03', '2027-02'])
    })

    it('devuelve una lista vacía sin hojas', () => {
        expect(exportableMonths([])).toEqual([])
    })
})

describe('defaultExportRange', () => {
    const months = ['2025-12', '2026-01', '2026-03', '2027-02']

    it('propone el primer y el último mes con hoja del año que se está viendo', () => {
        expect(defaultExportRange(months, 2026)).toEqual({ from: '2026-01', to: '2026-03' })
    })

    it('sin hojas en ese año propone todos los meses', () => {
        expect(defaultExportRange(months, 2030)).toEqual({ from: '2025-12', to: '2027-02' })
    })

    it('sin meses no propone rango', () => {
        expect(defaultExportRange([], 2026)).toBeNull()
    })
})

describe('monthsInRange', () => {
    it('incluye los extremos y solo los meses que existen', () => {
        expect(monthsInRange(['2025-12', '2026-01', '2026-03', '2027-02'], '2025-12', '2026-03')).toEqual([
            '2025-12',
            '2026-01',
            '2026-03',
        ])
    })

    it('un rango invertido no incluye meses', () => {
        expect(monthsInRange(['2026-01', '2026-03'], '2026-03', '2026-01')).toEqual([])
    })
})

describe('nombres', () => {
    it('nombra cada hoja con el mes abreviado y el año', () => {
        expect(excelSheetName('2026-09')).toBe('Sep 2026')
    })

    it('nombra el archivo con el rango', () => {
        expect(exportFileName('2026-01', '2026-12')).toBe('FinTrack-OS_2026-01_a_2026-12.xlsx')
    })

    it('un solo mes lleva solo ese mes en el nombre', () => {
        expect(exportFileName('2026-05', '2026-05')).toBe('FinTrack-OS_2026-05.xlsx')
    })
})
