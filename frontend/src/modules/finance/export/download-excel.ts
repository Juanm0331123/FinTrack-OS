import { exportFileName } from './export-range'
import type { ExcelExportInput } from './excel-workbook'

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

// ExcelJS pesa cerca de 860 KB: se descarga solo al exportar (o al acercarse al botón) y nunca
// entra en el bundle inicial del resumen.
function loadExcelLibrary() {
    return import('exceljs/dist/exceljs.bare.min.js')
}

export function preloadExcelLibrary() {
    void loadExcelLibrary()
}

// Arma el .xlsx en el navegador y lo descarga: los datos no viajan a ningún servidor.
export async function downloadFinanceExcel(input: ExcelExportInput) {
    const [library, { fillFinanceWorkbook }] = await Promise.all([loadExcelLibrary(), import('./excel-workbook')])
    // El paquete UMD llega como módulo CommonJS: según el bundler, sus clases están en el módulo o en default.
    const { Workbook } = 'Workbook' in library ? library : (library as { default: typeof library }).default
    const book = new Workbook()

    fillFinanceWorkbook(book, input)

    const buffer = await book.xlsx.writeBuffer()
    const url = URL.createObjectURL(new Blob([buffer], { type: XLSX_TYPE }))
    const link = document.createElement('a')
    const fileName = exportFileName(input.from, input.to)

    link.href = url
    link.download = fileName
    link.hidden = true
    document.body.append(link)
    link.click()
    link.remove()
    // Safari necesita que la URL siga viva mientras arranca la descarga.
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)

    return fileName
}
