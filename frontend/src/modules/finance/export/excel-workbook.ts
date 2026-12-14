import type { Borders, Cell, CellValue, Fill, Workbook, Worksheet } from 'exceljs'

import { computeSummaryRows } from '../domain/annual-summary'
import { categoryBreakdown, entryCategoryView } from '../domain/categories'
import { myMinimumOf, paymentPeriods, sharedPortionOf } from '../domain/debt-plan'
import { monthlyToAnnualRate } from '../domain/debt-rates'
import { roundMoney } from '../domain/money'
import { computeMonthSheet, UNASSIGNED_ACCOUNT_LABEL } from '../domain/month-sheet'
import { isPocket } from '../domain/pockets'
import type { Debt, EntryCategory, Workbook as FinanceWorkbook, MonthSheet } from '../domain/types'
import { monthLabel, monthName } from '../domain/year-month'
import { excelSheetName, monthsInRange } from './export-range'

export type ExcelExportInput = {
    // Fecha ISO de Bogotá en que se exporta (las deudas son una foto de ese día).
    exportedOn: string
    from: string
    to: string
    workbook: FinanceWorkbook
}

// Tipo de cálculo de cada fila. Las fórmulas de la hoja suman por esta columna, no por el nombre
// propio de la categoría, igual que la app (Fijo y Otro calculan igual: «Gasto»).
const KIND_LABELS: Record<EntryCategory, string> = {
    DEBT: 'Deuda',
    FIXED: 'Gasto',
    OTHER: 'Gasto',
    POCKET: 'Bolsillo',
    SAVINGS: 'Ahorro',
    SUBSCRIPTION: 'Suscripción',
}

// Tokens de DESIGN.md en ARGB.
const COLOR = {
    brand: 'FF2453D6',
    brandWash: 'FFEEF4FF',
    caution: 'FFB54708',
    cautionWash: 'FFFFFAEB',
    edge: 'FFD5DCE6',
    ink: 'FF0F172A',
    inkSecondary: 'FF475467',
    positive: 'FF067647',
    positiveWash: 'FFECFDF3',
    wash: 'FFF2F4F7',
    white: 'FFFFFFFF',
}

// Pesos sin centavos, como la app; los negativos en rojo y con signo.
const MONEY = '"$" #,##0;[Red]-"$" #,##0'
const PERCENT = '0.00%'
const RATE = '0.00##%'
const FONT = 'Calibri'

type Formula = { formula: string; result: number | string }
type Value = number | string | Formula | null

const solid = (argb: string): Fill => ({ fgColor: { argb }, pattern: 'solid', type: 'pattern' })
const hairline = { color: { argb: COLOR.edge }, style: 'thin' as const }
const bottomLine: Partial<Borders> = { bottom: hairline }

function formula(text: string, result: number | string): Formula {
    return { formula: text, result }
}

function longDate(isoDate: string) {
    return `${Number(isoDate.slice(8, 10))} de ${monthName(isoDate.slice(0, 7))} de ${isoDate.slice(0, 4)}`
}

// Referencia a otra hoja: los nombres llevan espacio («Mar 2026»), así que van entre comillas.
function ref(sheetName: string, address: string) {
    return `'${sheetName}'!${address}`
}

function addSheet(book: Workbook, name: string, widths: number[], freezeRows = 0) {
    const sheet = book.addWorksheet(name, {
        pageSetup: { fitToHeight: 0, fitToPage: true, fitToWidth: 1, orientation: 'landscape', paperSize: 9 },
        properties: { defaultRowHeight: 18 },
        views: [freezeRows > 0 ? { showGridLines: false, state: 'frozen', ySplit: freezeRows } : { showGridLines: false }],
    })

    sheet.columns = widths.map((width) => ({ width }))

    return sheet
}

function setCell(cell: Cell, value: Value, numFmt?: string) {
    cell.value = (value ?? null) as CellValue
    cell.font = { color: { argb: COLOR.ink }, name: FONT, size: 11 }
    cell.alignment = { vertical: 'middle' }

    if (numFmt) {
        cell.numFmt = numFmt
        cell.alignment = { horizontal: 'right', vertical: 'middle' }
    }
}

function writeTitle(sheet: Worksheet, title: string, subtitle: string, lastColumn: number) {
    sheet.mergeCells(1, 1, 1, lastColumn)
    sheet.mergeCells(2, 1, 2, lastColumn)

    const titleCell = sheet.getCell(1, 1)
    const subtitleCell = sheet.getCell(2, 1)

    titleCell.value = title
    titleCell.font = { bold: true, color: { argb: COLOR.ink }, name: FONT, size: 16 }
    titleCell.alignment = { vertical: 'middle' }
    subtitleCell.value = subtitle
    subtitleCell.font = { color: { argb: COLOR.inkSecondary }, name: FONT, size: 10 }
    sheet.getRow(1).height = 28
}

function writeSection(sheet: Worksheet, row: number, column: number, span: number, text: string) {
    if (span > 1) {
        sheet.mergeCells(row, column, row, column + span - 1)
    }

    const cell = sheet.getCell(row, column)

    cell.value = text
    cell.font = { bold: true, color: { argb: COLOR.brand }, name: FONT, size: 12 }
    cell.border = { bottom: { color: { argb: COLOR.brand }, style: 'medium' } }

    for (let offset = 1; offset < span; offset += 1) {
        sheet.getCell(row, column + offset).border = cell.border
    }
}

function writeHeader(
    sheet: Worksheet,
    row: number,
    labels: readonly string[],
    numeric: ReadonlySet<number>,
    centered: ReadonlySet<number> = new Set(),
) {
    const header = sheet.getRow(row)

    header.height = 32
    labels.forEach((label, index) => {
        const cell = header.getCell(index + 1)

        cell.value = label
        cell.fill = solid(COLOR.brand)
        cell.font = { bold: true, color: { argb: COLOR.white }, name: FONT, size: 11 }
        const column = index + 1

        cell.alignment = {
            horizontal: centered.has(column) ? 'center' : numeric.has(column) ? 'right' : 'left',
            vertical: 'middle',
            wrapText: true,
        }
    })
}

// Fila de etiqueta y valor (bloques de Ingresos y Resumen del mes). La etiqueta puede ocupar dos
// columnas combinadas; el valor queda en la columna siguiente.
function writePair(
    sheet: Worksheet,
    row: number,
    labelColumn: number,
    labelSpan: number,
    label: string,
    value: Value,
    numFmt?: string,
    emphasis = false,
) {
    if (labelSpan > 1) {
        sheet.mergeCells(row, labelColumn, row, labelColumn + labelSpan - 1)
    }

    const labelCell = sheet.getCell(row, labelColumn)
    const valueCell = sheet.getCell(row, labelColumn + labelSpan)

    labelCell.value = label
    labelCell.font = { bold: emphasis, color: { argb: emphasis ? COLOR.ink : COLOR.inkSecondary }, name: FONT, size: 11 }
    labelCell.alignment = { vertical: 'middle' }
    setCell(valueCell, value, numFmt)
    valueCell.alignment = { horizontal: 'right', vertical: 'middle' }

    if (emphasis) {
        valueCell.font = { bold: true, color: { argb: COLOR.ink }, name: FONT, size: 11 }
    }

    for (let column = labelColumn; column <= labelColumn + labelSpan; column += 1) {
        sheet.getCell(row, column).border = bottomLine
    }

    return valueCell.address
}

function styleTotalRow(sheet: Worksheet, row: number, lastColumn: number) {
    for (let column = 1; column <= lastColumn; column += 1) {
        const cell = sheet.getCell(row, column)

        cell.fill = solid(COLOR.wash)
        cell.font = { bold: true, color: { argb: COLOR.ink }, name: FONT, size: 11 }
        cell.border = { top: { color: { argb: COLOR.ink }, style: 'thin' } }
    }
}

// Verde para «Sí» y ámbar para «No»: el texto ya dice el estado; el color solo lo refuerza.
function highlightYesNo(sheet: Worksheet, range: string) {
    sheet.addConditionalFormatting({
        ref: range,
        rules: [
            {
                operator: 'equal',
                formulae: ['"Sí"'],
                priority: 1,
                style: { fill: { bgColor: { argb: COLOR.positiveWash }, pattern: 'solid', type: 'pattern' }, font: { bold: true, color: { argb: COLOR.positive } } },
                type: 'cellIs',
            },
            {
                operator: 'equal',
                formulae: ['"No"'],
                priority: 2,
                style: { fill: { bgColor: { argb: COLOR.cautionWash }, pattern: 'solid', type: 'pattern' }, font: { bold: true, color: { argb: COLOR.caution } } },
                type: 'cellIs',
            },
        ],
    })
}

type MonthRefs = {
    available: string
    cushion: string
    debtPayments: string
    meetsCushion: string
    netIncome: string
    savings: string
    subscriptions: string
    totalExpenses: string
}

const ENTRY_HEADERS = ['Concepto', 'Categoría', 'Tipo', 'Cuenta', 'Día de pago', 'Valor', 'Pagado', 'Nota'] as const
const ENTRY_WIDTHS = [36, 22, 14, 24, 11, 17, 10, 36]
const VALUE_COLUMN = 'F'

function writeIncome(sheet: Worksheet, month: MonthSheet, input: ExcelExportInput, startRow: number) {
    const { settings } = input.workbook
    const income = computeMonthSheet(month, settings, input.workbook.accounts)
    let row = startRow
    const pair = (label: string, value: Value, numFmt?: string, emphasis = false) => {
        const address = writePair(sheet, row, 1, 1, label, value, numFmt, emphasis)

        row += 1

        return address
    }
    const toSavings = month.leftoverDestination === 'SAVINGS'
    const leftoverLabel = toSavings ? 'Sobrante anterior (va al ahorro)' : 'Sobrante anterior (suma al disponible)'

    pair('Frecuencia de pago', month.payFrequency === 'BIWEEKLY' ? 'Quincenal' : 'Mensual')

    if (month.incomeMode === 'NET') {
        const pays =
            month.payFrequency === 'BIWEEKLY'
                ? [pair('Pago del 15', month.netPayFirst, MONEY), pair('Pago de fin de mes', month.netPaySecond, MONEY)]
                : [pair('Lo que llega al mes', month.netPayFirst, MONEY)]
        const leftover = pair(leftoverLabel, month.previousLeftover, MONEY)
        const sum = [...pays, ...(toSavings ? [] : [leftover])].join('+')
        const netIncome = pair('Ingreso neto', formula(`ROUND(${sum},2)`, income.netIncome), MONEY, true)

        return { income, leftover, netIncome, endRow: row - 1 }
    }

    const salary = pair('Salario base', month.salary, MONEY)
    let benefits: string

    if (month.benefitsOverride !== null) {
        benefits = pair('Prestaciones (valor manual)', month.benefitsOverride, MONEY)
    } else {
        const rate = pair('% de prestaciones', settings.benefitsRate, PERCENT)

        benefits = pair('Prestaciones', formula(`ROUND(${salary}*${rate},2)`, income.benefits), MONEY)
    }

    const deductions = pair('Otros descuentos', month.otherDeductions, MONEY)
    const transport = pair('Auxilio de transporte', month.transportAllowance, MONEY)
    const gross = pair(
        'Neto de nómina',
        formula(`ROUND(${salary}-${benefits}-${deductions}+${transport},2)`, income.grossNet),
        MONEY,
    )
    const disability = pair('Incapacidad', month.disabilityIncome ?? 0, MONEY)
    const leftover = pair(leftoverLabel, month.previousLeftover, MONEY)
    const base = `IF(${disability}>0,${disability},${gross})`
    const netIncome = pair(
        'Ingreso neto',
        formula(`ROUND(${toSavings ? base : `${base}+${leftover}`},2)`, income.netIncome),
        MONEY,
        true,
    )

    return { income, leftover, netIncome, endRow: row - 1 }
}

function addMonthSheet(book: Workbook, month: MonthSheet, input: ExcelExportInput): MonthRefs {
    const { accounts, categories } = input.workbook
    const name = excelSheetName(month.yearMonth)
    const sheet = addSheet(book, name, ENTRY_WIDTHS)
    const entries = [...month.entries].sort((left, right) => left.sortOrder - right.sortOrder)
    const categoryById = new Map(categories.map((category) => [category.id, category]))
    const accountById = new Map(accounts.map((account) => [account.id, account]))

    writeTitle(sheet, monthLabel(month.yearMonth), `Hoja del mes exportada de FinTrack OS el ${longDate(input.exportedOn)}`, 8)
    writeSection(sheet, 4, 1, 2, 'Ingresos')
    writeSection(sheet, 4, 4, 3, 'Resumen del mes')

    const { endRow: incomeEnd, income, leftover, netIncome } = writeIncome(sheet, month, input, 5)

    // La tabla de gastos va debajo de los dos bloques; las fórmulas del resumen ya la referencian.
    const summaryRows = 11
    const tableSection = Math.max(incomeEnd, 4 + summaryRows) + 2
    const headerRow = tableSection + 1
    const firstRow = headerRow + 1
    const lastRow = firstRow + Math.max(entries.length, 1) - 1
    const totalRow = lastRow + 1
    const span = (column: string) => `${column}${firstRow}:${column}${lastRow}`
    const values = span(VALUE_COLUMN)
    const kinds = span('C')

    writeSection(sheet, tableSection, 1, 8, 'Gastos del mes')
    writeHeader(sheet, headerRow, ENTRY_HEADERS, new Set([5, 6]), new Set([7]))

    if (entries.length === 0) {
        const cell = sheet.getCell(firstRow, 1)

        cell.value = 'Sin gastos en este mes'
        cell.font = { color: { argb: COLOR.inkSecondary }, italic: true, name: FONT, size: 11 }
    }

    entries.forEach((entry, index) => {
        const row = sheet.getRow(firstRow + index)
        const account = entry.accountId ? accountById.get(entry.accountId) : undefined
        const cells: Value[] = [
            entry.concept,
            entryCategoryView(entry, categoryById).label,
            KIND_LABELS[entry.category],
            account?.name ?? UNASSIGNED_ACCOUNT_LABEL,
            entry.dueDay,
            entry.amount,
            isPocket(entry) ? null : entry.isPaid ? 'Sí' : 'No',
            entry.note,
        ]

        cells.forEach((value, column) => {
            const cell = row.getCell(column + 1)

            setCell(cell, value, column === 5 ? MONEY : undefined)
            cell.border = bottomLine

            if (column === 4) {
                cell.alignment = { horizontal: 'right', vertical: 'middle' }
            }

            if (column === 6) {
                cell.alignment = { horizontal: 'center', vertical: 'middle' }
            }
        })
    })

    const summary = computeMonthSheet(month, input.workbook.settings, accounts)

    sheet.getCell(totalRow, 1).value = 'Total'
    sheet.getCell(totalRow, 6).value = formula(`ROUND(SUM(${values}),2)`, summary.totalExpenses) as CellValue
    sheet.getCell(totalRow, 6).numFmt = MONEY
    styleTotalRow(sheet, totalRow, 8)
    sheet.autoFilter = { from: { column: 1, row: headerRow }, to: { column: 8, row: lastRow } }

    // Resumen del mes (D:E etiqueta, F valor).
    let row = 5
    const pair = (label: string, value: Value, numFmt?: string, emphasis = false) => {
        const address = writePair(sheet, row, 4, 2, label, value, numFmt, emphasis)

        row += 1

        return address
    }
    const net = pair('Ingreso neto', formula(netIncome, income.netIncome), MONEY)
    const total = pair('Total gastos', formula(`F${totalRow}`, summary.totalExpenses), MONEY)
    const available = pair('Disponible', formula(`ROUND(${net}-${total},2)`, summary.available), MONEY, true)
    const cushion = pair('Colchón (meta)', summary.cushion, MONEY)
    const meets = pair('¿Cumple la meta?', formula(`IF(${available}>=${cushion},"Sí","No")`, summary.meetsCushion ? 'Sí' : 'No'))
    pair('Excedente sobre la meta', formula(`ROUND(MAX(0,${available}-${cushion}),2)`, summary.surplus), MONEY)
    const savingsSum = `SUMIF(${kinds},"Ahorro",${values})`
    const savings = pair(
        'Ahorro del mes',
        formula(`ROUND(${month.leftoverDestination === 'SAVINGS' ? `${savingsSum}+${leftover}` : savingsSum},2)`, summary.savings),
        MONEY,
    )
    const debtPayments = pair('Pagos a deudas', formula(`ROUND(SUMIF(${kinds},"Deuda",${values}),2)`, summary.byCategory.DEBT), MONEY)
    const subscriptions = pair(
        'Suscripciones',
        formula(`ROUND(SUMIF(${kinds},"Suscripción",${values}),2)`, summary.byCategory.SUBSCRIPTION),
        MONEY,
    )
    const paid = pair('Ya pagado', formula(`ROUND(SUMIFS(${values},${span('G')},"Sí",${kinds},"<>Bolsillo"),2)`, summary.paidTotal), MONEY)
    pair('Pendiente por pagar', formula(`ROUND(SUMIF(${kinds},"<>Bolsillo",${values})-${paid},2)`, summary.pendingTotal), MONEY)
    sheet.getCell(meets).alignment = { horizontal: 'center', vertical: 'middle' }
    highlightYesNo(sheet, meets)

    // Desglose por categoría (A:B) y por cuenta (D:F) debajo de la tabla. Una categoría propia y el
    // nombre por defecto de su tipo pueden coincidir: se agrupan por nombre y tipo, como suma SUMIFS.
    const breakdownStart = totalRow + 2
    const byCategory = new Map<string, { label: string; kind: string; total: number }>()

    for (const item of categoryBreakdown(entries, categories)) {
        const own = categoryById.get(item.key)
        const kind = own ? KIND_LABELS[own.kind] : KIND_LABELS[item.key as EntryCategory]
        const key = `${item.label}\u0000${kind}`
        const current = byCategory.get(key)

        byCategory.set(key, { kind, label: item.label, total: roundMoney((current?.total ?? 0) + item.total) })
    }

    writeSection(sheet, breakdownStart, 1, 2, 'Por categoría')
    ;[...byCategory.values()].forEach((item, index) => {
        writePair(
            sheet,
            breakdownStart + 1 + index,
            1,
            1,
            item.label,
            formula(`ROUND(SUMIFS(${values},${span('B')},"${item.label.replaceAll('"', '""')}",${kinds},"${item.kind}"),2)`, item.total),
            MONEY,
        )
    })

    writeSection(sheet, breakdownStart, 4, 3, 'Por cuenta')
    summary.byAccount.forEach((account, index) => {
        writePair(
            sheet,
            breakdownStart + 1 + index,
            4,
            2,
            account.name,
            formula(`ROUND(SUMIF(${span('D')},"${account.name.replaceAll('"', '""')}",${values}),2)`, account.total),
            MONEY,
        )
    })

    return {
        available: ref(name, available),
        cushion: ref(name, cushion),
        debtPayments: ref(name, debtPayments),
        meetsCushion: ref(name, meets),
        netIncome: ref(name, net),
        savings: ref(name, savings),
        subscriptions: ref(name, subscriptions),
        totalExpenses: ref(name, total),
    }
}

const SUMMARY_HEADERS = [
    'Mes',
    'Ingreso neto',
    'Total gastos',
    'Pagos a deudas',
    'Suscripciones',
    'Disponible',
    'Colchón',
    '¿Cumple meta?',
    'Ahorro del mes',
    'Ahorro acumulado',
] as const

function fillSummarySheet(sheet: Worksheet, months: readonly MonthSheet[], refs: readonly MonthRefs[], input: ExcelExportInput) {
    const { accounts, settings, sheets } = input.workbook
    const allRows = computeSummaryRows(sheets, settings, accounts)
    const firstIndex = allRows.findIndex((row) => row.yearMonth === months[0].yearMonth)
    const prior = firstIndex > 0 ? allRows[firstIndex - 1].accumulatedSavings : 0
    const rows = allRows.slice(firstIndex, firstIndex + months.length)

    writeTitle(
        sheet,
        'Resumen de FinTrack OS',
        `${monthLabel(input.from)} a ${monthLabel(input.to)} · exportado el ${longDate(input.exportedOn)}`,
        10,
    )

    const note = sheet.getCell(3, 1)

    sheet.mergeCells(3, 1, 3, 10)
    note.value = 'Los totales son fórmulas: si cambias un valor en la hoja de un mes, el resumen se recalcula.'
    note.font = { color: { argb: COLOR.inkSecondary }, italic: true, name: FONT, size: 10 }

    const priorAddress = writePair(sheet, 5, 1, 3, `Ahorro acumulado antes de ${monthLabel(input.from)}`, prior, MONEY)
    const headerRow = 7
    const firstRow = headerRow + 1
    const lastRow = firstRow + months.length - 1
    const totalRow = lastRow + 1

    writeHeader(sheet, headerRow, SUMMARY_HEADERS, new Set([2, 3, 4, 5, 6, 7, 9, 10]), new Set([8]))

    months.forEach((month, index) => {
        const rowNumber = firstRow + index
        const row = sheet.getRow(rowNumber)
        const data = rows[index]
        const monthRefs = refs[index]
        const previous = index === 0 ? priorAddress.replace(/([A-Z]+)(\d+)/, '$$$1$$$2') : `J${rowNumber - 1}`
        const cells: Value[] = [
            null,
            formula(monthRefs.netIncome, data.netIncome),
            formula(monthRefs.totalExpenses, data.totalExpenses),
            formula(monthRefs.debtPayments, data.debtPayments),
            formula(monthRefs.subscriptions, data.subscriptions),
            formula(monthRefs.available, data.available),
            formula(monthRefs.cushion, data.cushion),
            formula(monthRefs.meetsCushion, data.meetsCushion ? 'Sí' : 'No'),
            formula(monthRefs.savings, data.savings),
            formula(`ROUND(${previous}+I${rowNumber},2)`, data.accumulatedSavings),
        ]

        cells.forEach((value, column) => {
            const cell = row.getCell(column + 1)

            setCell(cell, value, column === 0 || column === 7 ? undefined : MONEY)
            cell.border = bottomLine
        })

        // El mes enlaza con su hoja.
        const monthCell = row.getCell(1)

        monthCell.value = { hyperlink: `#${ref(excelSheetName(month.yearMonth), 'A1')}`, text: monthLabel(month.yearMonth) }
        monthCell.font = { color: { argb: COLOR.brand }, name: FONT, size: 11, underline: true }
        row.getCell(8).alignment = { horizontal: 'center', vertical: 'middle' }
    })

    const column = (letter: string) => `${letter}${firstRow}:${letter}${lastRow}`
    const total = (letter: string, pick: (row: (typeof rows)[number]) => number) =>
        formula(`ROUND(SUM(${column(letter)}),2)`, roundMoney(rows.reduce((sum, row) => sum + pick(row), 0)))
    const meetsCount = rows.filter((row) => row.meetsCushion).length
    const totals: Value[] = [
        'Total',
        total('B', (row) => row.netIncome),
        total('C', (row) => row.totalExpenses),
        total('D', (row) => row.debtPayments),
        total('E', (row) => row.subscriptions),
        total('F', (row) => row.available),
        null,
        formula(`COUNTIF(${column('H')},"Sí")&" de "&ROWS(${column('H')})`, `${meetsCount} de ${rows.length}`),
        total('I', (row) => row.savings),
        formula(`J${lastRow}`, rows[rows.length - 1].accumulatedSavings),
    ]

    totals.forEach((value, index) => setCell(sheet.getCell(totalRow, index + 1), value, index === 0 || index === 6 || index === 7 ? undefined : MONEY))
    styleTotalRow(sheet, totalRow, 10)
    sheet.getCell(totalRow, 8).alignment = { horizontal: 'center', vertical: 'middle' }
    highlightYesNo(sheet, column('H'))
    sheet.views = [{ showGridLines: false, state: 'frozen', xSplit: 1, ySplit: headerRow }]
}

const DEBT_HEADERS = [
    'Deuda',
    'Entidad',
    'Estado',
    'Saldo total',
    'Parte de otra persona',
    'Mi saldo',
    'Tasa M.V.',
    'Tasa E.A.',
    'Seguro (% mes)',
    'Cuota mínima',
    'Aporte de otra persona',
    'Mi cuota',
    'Día de pago',
    'Meses para terminar',
    'Notas',
] as const

function debtNotes(debt: Debt) {
    const notes: string[] = []

    if (debt.sharedWith || debt.sharedPercent !== null || debt.sharedAmount > 0) {
        const share = debt.sharedPercent !== null ? ` (${String(debt.sharedPercent).replace('.', ',')} %)` : ''

        notes.push(`Compartida${debt.sharedWith ? ` con ${debt.sharedWith}` : ''}${share}`)
    }

    if (debt.myMinimumOverride !== null) {
        notes.push('Mi cuota escrita a mano')
    }

    if (debt.notes) {
        notes.push(debt.notes)
    }

    return notes.join(' · ') || null
}

function addDebtsSheet(book: Workbook, input: ExcelExportInput) {
    const sheet = addSheet(book, 'Deudas', [26, 20, 10, 16, 16, 16, 11, 11, 11, 15, 15, 15, 10, 14, 40], 4)
    const debts = [...input.workbook.debts].sort(
        (left, right) => Number(left.status === 'PAID') - Number(right.status === 'PAID') || left.sortOrder - right.sortOrder,
    )

    writeTitle(sheet, 'Deudas', `Saldos y cuotas al ${longDate(input.exportedOn)}, tal como están en FinTrack OS`, 15)
    writeHeader(sheet, 4, DEBT_HEADERS, new Set([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]))

    if (debts.length === 0) {
        const cell = sheet.getCell(5, 1)

        cell.value = 'Sin deudas registradas'
        cell.font = { color: { argb: COLOR.inkSecondary }, italic: true, name: FONT, size: 11 }

        return
    }

    debts.forEach((debt, index) => {
        const r = 5 + index
        const shared = sharedPortionOf(debt)
        const myBalance = roundMoney(debt.totalBalance - shared)
        const myMinimum = myMinimumOf(debt)
        const cost = debt.monthlyRate + debt.insuranceRate
        const months = paymentPeriods(cost, myMinimum, myBalance)
        const sharedFormula =
            debt.sharedPercent !== null
                ? `MIN(MAX(0,ROUND(D${r}*${debt.sharedPercent}/100,2)),MAX(0,D${r}))`
                : `MIN(MAX(0,${debt.sharedAmount}),MAX(0,D${r}))`
        // Igual que paymentPeriods: NPER redondeado hacia arriba, con la cuota que no cubre el costo
        // mensual («No alcanza») y sin cuota («Sin cuota») como textos.
        const monthsFormula =
            `IF(F${r}<=0,0,IF(L${r}<=0,"Sin cuota",IF(G${r}+I${r}=0,ROUNDUP(F${r}/L${r}-0.000000001,0),` +
            `IF(L${r}-F${r}*(G${r}+I${r})<=0,"No alcanza",ROUNDUP(NPER(G${r}+I${r},-L${r},F${r})-0.000000001,0)))))`
        const monthsResult = myBalance <= 0 ? 0 : myMinimum <= 0 ? 'Sin cuota' : (months ?? 'No alcanza')
        const cells: Array<[Value, string?]> = [
            [debt.name],
            [debt.lender],
            [debt.status === 'PAID' ? 'Pagada' : 'Activa'],
            [debt.totalBalance, MONEY],
            [formula(sharedFormula, shared), MONEY],
            [formula(`ROUND(D${r}-E${r},2)`, myBalance), MONEY],
            [debt.monthlyRate, RATE],
            [formula(`ROUND((1+G${r})^12-1,6)`, monthlyToAnnualRate(debt.monthlyRate)), RATE],
            [debt.insuranceRate, RATE],
            [debt.minimumPayment, MONEY],
            [debt.partnerContribution, MONEY],
            [debt.myMinimumOverride ?? formula(`ROUND(MAX(0,J${r}-K${r}),2)`, myMinimum), MONEY],
            [debt.dueDay],
            [formula(monthsFormula, monthsResult)],
            [debtNotes(debt)],
        ]
        const row = sheet.getRow(r)

        cells.forEach(([value, numFmt], column) => {
            const cell = row.getCell(column + 1)

            setCell(cell, value, numFmt)
            cell.border = bottomLine

            if (column === 12 || column === 13) {
                cell.alignment = { horizontal: 'right', vertical: 'middle' }
            }
        })

        if (debt.status === 'PAID') {
            row.getCell(3).font = { color: { argb: COLOR.positive }, name: FONT, size: 11 }
        }
    })

    const lastRow = 4 + debts.length
    const totalRow = lastRow + 1
    const sumOf = (letter: string, pick: (debt: Debt) => number) =>
        formula(`ROUND(SUM(${letter}5:${letter}${lastRow}),2)`, roundMoney(debts.reduce((sum, debt) => sum + pick(debt), 0)))

    setCell(sheet.getCell(totalRow, 1), 'Total')
    ;(
        [
            [4, sumOf('D', (debt) => debt.totalBalance)],
            [5, sumOf('E', (debt) => sharedPortionOf(debt))],
            [6, sumOf('F', (debt) => roundMoney(debt.totalBalance - sharedPortionOf(debt)))],
            [10, sumOf('J', (debt) => debt.minimumPayment)],
            [11, sumOf('K', (debt) => debt.partnerContribution)],
            [12, sumOf('L', (debt) => myMinimumOf(debt))],
        ] as const
    ).forEach(([column, value]) => setCell(sheet.getCell(totalRow, column), value, MONEY))
    styleTotalRow(sheet, totalRow, 15)
    sheet.autoFilter = { from: { column: 1, row: 4 }, to: { column: 15, row: lastRow } }
}

// Llena un libro de ExcelJS vacío con el Resumen, una hoja por mes del rango y las Deudas. Cada
// total es una fórmula con su resultado ya calculado por el dominio, así el archivo se ve bien
// aunque el programa que lo abra no recalcule.
export function fillFinanceWorkbook(book: Workbook, input: ExcelExportInput) {
    const byMonth = new Map(input.workbook.sheets.map((sheet) => [sheet.yearMonth, sheet]))
    const months = monthsInRange([...byMonth.keys()].sort(), input.from, input.to).map((month) => byMonth.get(month)!)

    if (months.length === 0) {
        throw new Error('El rango no tiene meses con hoja')
    }

    book.creator = 'FinTrack OS'
    book.title = `FinTrack OS · ${monthLabel(input.from)} a ${monthLabel(input.to)}`
    book.created = new Date(`${input.exportedOn}T12:00:00Z`)
    book.calcProperties.fullCalcOnLoad = true

    const summary = addSheet(book, 'Resumen', [20, 16, 16, 16, 16, 16, 16, 14, 16, 18])
    const refs = months.map((month) => addMonthSheet(book, month, input))

    fillSummarySheet(summary, months, refs, input)
    addDebtsSheet(book, input)
}
