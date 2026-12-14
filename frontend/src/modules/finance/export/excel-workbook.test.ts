import { Workbook, type Cell, type CellFormulaValue, type Worksheet } from 'exceljs'
import { describe, expect, it } from 'vitest'

import { accounts, categories, debt, entry, sampleSheet, settings } from '../domain/test-fixtures'
import type { Workbook as FinanceWorkbook } from '../domain/types'
import { fillFinanceWorkbook } from './excel-workbook'

// Valores esperados calculados a mano sobre sampleSheet (marzo 2026, modo detallado):
// prestaciones 2.500.000 × 8 % = 200.000; neto de nómina 2.500.000 − 200.000 − 20.000 + 200.000 =
// 2.480.000; ingreso neto 2.480.000 + 100.000 de sobrante = 2.580.000; gastos 2.155.000.
const march = sampleSheet()
const april = sampleSheet({
    entries: [entry('Ahorro abril', 200_000, 'SAVINGS'), entry('Arriendo', 900_000, 'FIXED', { isPaid: true })],
    id: 'sheet-2026-04',
    incomeMode: 'NET',
    netPayFirst: 1_300_000,
    netPaySecond: 1_250_000,
    payFrequency: 'BIWEEKLY',
    previousLeftover: 50_000,
    leftoverDestination: 'SAVINGS',
    yearMonth: '2026-04',
})
const february = sampleSheet({
    entries: [entry('Ahorro febrero', 120_000, 'SAVINGS')],
    id: 'sheet-2026-02',
    yearMonth: '2026-02',
})

const financeWorkbook: FinanceWorkbook = {
    accounts,
    categories,
    debts: [
        debt({
            id: 'card',
            minimumPayment: 180_000,
            monthlyRate: 0.021,
            name: 'Tarjeta Visa',
            totalBalance: 2_400_000,
        }),
        debt({
            id: 'loan',
            minimumPayment: 300_000,
            monthlyRate: 0.015,
            name: 'Préstamo',
            partnerContribution: 100_000,
            sharedPercent: 50,
            sharedWith: 'Ana',
            totalBalance: 4_000_000,
        }),
        debt({ id: 'phone', minimumPayment: 10_000, monthlyRate: 0.05, name: 'Celular', totalBalance: 1_000_000 }),
    ],
    settings,
    sheets: [april, march, february],
}

function build(from = '2026-03', to = '2026-04') {
    const book = new Workbook()

    fillFinanceWorkbook(book, { exportedOn: '2026-12-11', from, to, workbook: financeWorkbook })

    return book
}

function sheetNamed(book: Workbook, name: string): Worksheet {
    const sheet = book.getWorksheet(name)

    if (!sheet) {
        throw new Error(`No existe la hoja ${name}`)
    }

    return sheet
}

// Primera celda (de arriba abajo) con ese texto visible; con `after`, solo debajo de esa fila.
function findLabel(sheet: Worksheet, label: string, after = 0): Cell {
    let found: Cell | null = null

    sheet.eachRow((row, rowNumber) => {
        row.eachCell((cell) => {
            if (!found && rowNumber > after && cell.text === label && cell.master === cell) {
                found = cell
            }
        })
    })

    if (!found) {
        throw new Error(`No existe la etiqueta «${label}» en ${sheet.name}`)
    }

    return found
}

// Primera celda con contenido a la derecha de una etiqueta (saltando su combinación).
function cellAfter(sheet: Worksheet, label: string, after = 0) {
    const labelCell = findLabel(sheet, label, after)
    const row = sheet.getRow(Number(labelCell.row))

    for (let column = Number(labelCell.col) + 1; column <= sheet.columnCount; column += 1) {
        const cell = row.getCell(column)

        if (cell.master !== labelCell && cell.value !== null && cell.value !== '') {
            return cell
        }
    }

    throw new Error(`«${label}» no tiene valor`)
}

function valueAfter(sheet: Worksheet, label: string, after = 0) {
    return cellAfter(sheet, label, after).value
}

// ExcelJS omite un resultado 0 en `cell.value`, pero lo conserva en `cell.result` y en el archivo.
function resultAfter(sheet: Worksheet, label: string, after = 0) {
    const cell = cellAfter(sheet, label, after)

    expect(cell.formula, `«${label}» debe ser una fórmula`).toBeTruthy()

    return cell.result
}

function columnValues(sheet: Worksheet, header: string) {
    const headerCell = findLabel(sheet, header)
    const values: unknown[] = []

    for (let row = Number(headerCell.row) + 1; row <= sheet.rowCount; row += 1) {
        values.push(sheet.getRow(row).getCell(Number(headerCell.col)).value)
    }

    return values
}

describe('fillFinanceWorkbook: estructura', () => {
    it('crea el Resumen, una hoja por mes del rango en orden y las Deudas', () => {
        expect(build().worksheets.map((sheet) => sheet.name)).toEqual(['Resumen', 'Mar 2026', 'Abr 2026', 'Deudas'])
    })

    it('pide a Excel recalcular las fórmulas al abrir el archivo', () => {
        expect(build().calcProperties.fullCalcOnLoad).toBe(true)
    })
})

describe('fillFinanceWorkbook: hoja del mes', () => {
    it('muestra el ingreso detallado con fórmulas y sus resultados', () => {
        const sheet = sheetNamed(build(), 'Mar 2026')

        expect(valueAfter(sheet, 'Salario base')).toBe(2_500_000)
        expect(resultAfter(sheet, 'Prestaciones')).toBe(200_000)
        expect(resultAfter(sheet, 'Neto de nómina')).toBe(2_480_000)
        expect(resultAfter(sheet, 'Ingreso neto')).toBe(2_580_000)
    })

    it('resume el mes con fórmulas sobre la tabla de gastos', () => {
        const sheet = sheetNamed(build(), 'Mar 2026')

        expect(resultAfter(sheet, 'Total gastos')).toBe(2_155_000)
        expect(resultAfter(sheet, 'Disponible')).toBe(425_000)
        expect(valueAfter(sheet, 'Colchón (meta)')).toBe(500_000)
        expect(resultAfter(sheet, '¿Cumple la meta?')).toBe('No')
        expect(resultAfter(sheet, 'Excedente sobre la meta')).toBe(0)
        expect(resultAfter(sheet, 'Ahorro del mes')).toBe(150_000)
        expect(resultAfter(sheet, 'Pagos a deudas')).toBe(550_000)
        expect(resultAfter(sheet, 'Suscripciones')).toBe(45_000)
        expect(resultAfter(sheet, 'Ya pagado')).toBe(930_000)
        expect(resultAfter(sheet, 'Pendiente por pagar')).toBe(825_000)
    })

    it('lista cada gasto con su categoría, tipo, cuenta y estado de pago', () => {
        const sheet = sheetNamed(build(), 'Mar 2026')

        expect(columnValues(sheet, 'Concepto').slice(0, 3)).toEqual(['Streaming', 'Música', 'Celular'])
        expect(columnValues(sheet, 'Categoría').slice(0, 5)).toEqual(['Suscripción', 'Suscripción', 'Fijo', 'Fijo', 'Bolsillo'])
        expect(columnValues(sheet, 'Tipo').slice(6, 10)).toEqual(['Ahorro', 'Deuda', 'Deuda', 'Gasto'])
        expect(columnValues(sheet, 'Cuenta').slice(8, 10)).toEqual(['Banco Uno', 'Sin cuenta asignada'])
        expect(columnValues(sheet, 'Pagado').slice(0, 5)).toEqual(['Sí', 'No', 'No', 'Sí', null])
    })

    it('suma por categoría y por cuenta con fórmulas', () => {
        const sheet = sheetNamed(build(), 'Mar 2026')
        const byCategory = findLabel(sheet, 'Por categoría')
        const fixedRow = sheet.getRow(Number(byCategory.row) + 1)

        expect(fixedRow.getCell(1).value).toBe('Fijo')
        expect((fixedRow.getCell(2).value as CellFormulaValue).result).toBe(950_000)
        const byAccount = Number(findLabel(sheet, 'Por cuenta').row)

        expect(resultAfter(sheet, 'Billetera', byAccount)).toBe(745_000)
        expect(resultAfter(sheet, 'Sin cuenta asignada', byAccount)).toBe(60_000)
    })

    it('en modo neto quincenal suma los dos pagos y lleva el sobrante al ahorro', () => {
        const sheet = sheetNamed(build(), 'Abr 2026')

        expect(valueAfter(sheet, 'Frecuencia de pago')).toBe('Quincenal')
        expect(valueAfter(sheet, 'Pago del 15')).toBe(1_300_000)
        expect(valueAfter(sheet, 'Pago de fin de mes')).toBe(1_250_000)
        expect(resultAfter(sheet, 'Ingreso neto')).toBe(2_550_000)
        expect(resultAfter(sheet, 'Ahorro del mes')).toBe(250_000)
        expect(resultAfter(sheet, 'Disponible')).toBe(1_450_000)
    })

    it('un mes sin gastos se exporta con total en cero', () => {
        const empty: FinanceWorkbook = {
            ...financeWorkbook,
            sheets: [sampleSheet({ entries: [], id: 'empty', yearMonth: '2026-06' })],
        }
        const book = new Workbook()

        fillFinanceWorkbook(book, { exportedOn: '2026-12-11', from: '2026-06', to: '2026-06', workbook: empty })

        expect(resultAfter(sheetNamed(book, 'Jun 2026'), 'Total gastos')).toBe(0)
    })
})

describe('fillFinanceWorkbook: resumen', () => {
    it('trae cada mes desde su hoja y acumula el ahorro desde antes del rango', () => {
        const sheet = sheetNamed(build(), 'Resumen')

        // Febrero queda fuera del rango, pero su ahorro (120.000) sí cuenta en el acumulado.
        expect(valueAfter(sheet, 'Ahorro acumulado antes de Marzo 2026')).toBe(120_000)

        const march = findLabel(sheet, 'Marzo 2026')
        const marchRow = sheet.getRow(Number(march.row))
        const aprilRow = sheet.getRow(Number(march.row) + 1)
        const result = (row: typeof marchRow, column: number) => (row.getCell(column).value as CellFormulaValue).result

        expect((marchRow.getCell(2).value as CellFormulaValue).formula).toContain("'Mar 2026'!")
        expect(result(marchRow, 2)).toBe(2_580_000)
        expect(result(marchRow, 10)).toBe(270_000)
        expect(result(aprilRow, 9)).toBe(250_000)
        expect(result(aprilRow, 10)).toBe(520_000)
    })

    it('cierra con los totales del rango', () => {
        const sheet = sheetNamed(build(), 'Resumen')

        expect(resultAfter(sheet, 'Total')).toBe(2_580_000 + 2_550_000)
    })
})

describe('fillFinanceWorkbook: deudas', () => {
    it('calcula mi saldo, mi cuota, la tasa E.A. y los meses para terminar', () => {
        const sheet = sheetNamed(build(), 'Deudas')
        const row = (name: string) => sheet.getRow(Number(findLabel(sheet, name).row))
        const result = (name: string, column: number) => (row(name).getCell(column).value as CellFormulaValue).result

        // Préstamo compartido al 50 %: mi saldo 2.000.000; mi cuota 300.000 − 100.000 = 200.000.
        expect(result('Préstamo', 6)).toBe(2_000_000)
        expect(result('Préstamo', 12)).toBe(200_000)
        // 2,1 % M.V. equivale a (1,021)^12 − 1 = 28,3243 % E.A. (escala de 6 decimales).
        expect(result('Tarjeta Visa', 8)).toBe(0.283243)
        // NPER(2,1 %; −180.000; 2.400.000) = 15,81 → 16 meses.
        expect(result('Tarjeta Visa', 14)).toBe(16)
        // 10.000 no cubre el 5 % de interés sobre 1.000.000: la deuda no baja.
        expect(result('Celular', 14)).toBe('No alcanza')
    })
})
