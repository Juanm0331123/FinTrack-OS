import { toNullableNumber, toNumber } from './finance.mappers.ts'
import type { DecimalLike, EntryCategory, IncomeMode, PayFrequency } from './finance.types.ts'

export type CopyableEntry = {
    accountId: string | null
    amount: DecimalLike | null
    category: EntryCategory
    categoryId: string | null
    concept: string
    debtId: string | null
    dueDay: number | null
    note: string | null
    sortOrder: number
}

export type IncomeProfile = {
    incomeMode: IncomeMode
    payFrequency: PayFrequency
}

export type CopyableIncome = IncomeProfile & {
    benefitsOverride: DecimalLike | null
    netPayFirst: DecimalLike
    netPaySecond: DecimalLike
    otherDeductions: DecimalLike
    salary: DecimalLike
    transportAllowance: DecimalLike
}

export type CopiedEntry = {
    accountId: string | null
    amount: number | null
    category: EntryCategory
    categoryId: string | null
    concept: string
    debtId: string | null
    dueDay: number | null
    isPaid: false
    note: string | null
    sheetId: string
    sortOrder: number
    userId: string
}

export function buildCopiedEntries(
    source: CopyableEntry[],
    target: { sheetId: string; startSortOrder: number; userId: string },
): CopiedEntry[] {
    return source
        .toSorted((left, right) => left.sortOrder - right.sortOrder)
        .map((entry, index) => ({
            accountId: entry.accountId,
            amount: toNullableNumber(entry.amount),
            category: entry.category,
            categoryId: entry.categoryId,
            concept: entry.concept,
            debtId: entry.debtId,
            dueDay: entry.dueDay,
            isPaid: false,
            note: entry.note,
            sheetId: target.sheetId,
            sortOrder: target.startSortOrder + index,
            userId: target.userId,
        }))
}

export type CopiedIncome = IncomeProfile & {
    benefitsOverride: number | null
    netPayFirst: number
    netPaySecond: number
    otherDeductions: number
    salary: number
    transportAllowance: number
}

export function buildCopiedIncome(source: CopyableIncome): CopiedIncome {
    return {
        benefitsOverride: toNullableNumber(source.benefitsOverride),
        incomeMode: source.incomeMode,
        netPayFirst: toNumber(source.netPayFirst),
        netPaySecond: toNumber(source.netPaySecond),
        otherDeductions: toNumber(source.otherDeductions),
        payFrequency: source.payFrequency,
        salary: toNumber(source.salary),
        transportAllowance: toNumber(source.transportAllowance),
    }
}

// Un mes vacío conserva cómo se le paga a la persona (modo y frecuencia del mes anterior más
// reciente), sin montos. Sin mes anterior quedan los valores por defecto de la base: NET y MONTHLY.
export function buildInheritedIncome(previous: IncomeProfile | null): IncomeProfile | Record<string, never> {
    return previous ? { incomeMode: previous.incomeMode, payFrequency: previous.payFrequency } : {}
}
