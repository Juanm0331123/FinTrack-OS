import { roundMoney } from './money'
import { splitInHalves } from './pay-periods'
import type { IncomeMode, MonthSheetFields, PayFrequency } from './types'

type IncomeChoice = { incomeMode: IncomeMode; payFrequency: PayFrequency }

type IncomeChoicePatch = IncomeChoice & Partial<Pick<MonthSheetFields, 'netPayFirst' | 'netPaySecond'>>

// Al cambiar el modo o la frecuencia, el ingreso del mes no se pierde: el modo simple arranca con el
// neto que ya daba el salario base, y al pasar entre mensual y quincenal el pago se parte en dos
// mitades (centavo impar a la 2.ª) o las dos quincenas se suman en un solo pago. El salario detallado
// siempre se guarda mensual, así que hacia DETAILED solo cambian el modo y la frecuencia.
export function incomeChoicePatch(
    sheet: Pick<MonthSheetFields, 'netPayFirst' | 'netPaySecond'> & IncomeChoice,
    baseNet: number,
    next: IncomeChoice,
): IncomeChoicePatch {
    const patch: IncomeChoicePatch = { ...next }
    const wasNet = sheet.incomeMode === 'NET'
    const hasNetPays = sheet.netPayFirst !== 0 || sheet.netPaySecond !== 0

    if (next.incomeMode !== 'NET' || (!wasNet && hasNetPays) || (wasNet && sheet.payFrequency === next.payFrequency)) {
        return patch
    }

    const monthlyNet = !wasNet
        ? baseNet
        : sheet.payFrequency === 'BIWEEKLY'
          ? roundMoney(sheet.netPayFirst + sheet.netPaySecond)
          : sheet.netPayFirst

    if (next.payFrequency === 'BIWEEKLY') {
        const [netPayFirst, netPaySecond] = splitInHalves(monthlyNet)

        return { ...patch, netPayFirst, netPaySecond }
    }

    return { ...patch, netPayFirst: monthlyNet, netPaySecond: 0 }
}
