// Versión de ExcelJS ya empaquetada para navegador (sin polyfills): la entrada de Node arrastra
// módulos de servidor (lectura por streaming con unzipper) que la app no usa. Misma API y tipos.
declare module 'exceljs/dist/exceljs.bare.min.js' {
    export * from 'exceljs'
}
