import { roundMoney } from './money'
import {
    CATEGORY_KINDS,
    type CategoryColor,
    type CategoryKind,
    type EntryCategory,
    type ExpenseCategory,
    type MonthEntry,
} from './types'

// Nombres por defecto de cada tipo: los de Ahorro, Bolsillo y Deuda son fijos; los de Fijo,
// Suscripción y Otro son los que la cuenta recibe al empezar y la persona puede cambiar.
export const CATEGORY_LABELS: Record<EntryCategory, string> = {
    DEBT: 'Deuda',
    FIXED: 'Fijo',
    OTHER: 'Otro',
    POCKET: 'Bolsillo',
    SAVINGS: 'Ahorro',
    SUBSCRIPTION: 'Suscripción',
}

export const FIXED_CATEGORIES = ['POCKET', 'SAVINGS', 'DEBT'] as const

export type FixedCategory = (typeof FIXED_CATEGORIES)[number]

export const FIXED_CATEGORY_DESCRIPTIONS: Record<FixedCategory, string> = {
    DEBT: 'Cuotas de créditos y tarjetas. Vincúlalas a una deuda para que el plan de deudas lea tu pago.',
    POCKET: 'Presupuesto que gastas poco a poco: mercado, gasolina, salidas. Registra cada gasto y mira cuánto te queda.',
    SAVINGS: 'Lo que apartas para ahorrar este mes. Suma al ahorro del mes.',
}

// Tono visual: el color elegido para las categorías propias o el reservado de los tipos fijos.
export type CategoryTone = CategoryColor | FixedCategory

export type CategoryView = { key: string; label: string; tone: CategoryTone }

export type CategoryTotal = CategoryView & { total: number }

const DEFAULT_KIND_COLORS: Record<CategoryKind, CategoryColor> = { FIXED: 'SKY', OTHER: 'SLATE', SUBSCRIPTION: 'VIOLET' }

export function isCategoryKind(category: EntryCategory): category is CategoryKind {
    return (CATEGORY_KINDS as readonly string[]).includes(category)
}

export function fixedCategoryView(category: FixedCategory): CategoryView {
    return { key: category, label: CATEGORY_LABELS[category], tone: category }
}

export function categoryView(category: ExpenseCategory): CategoryView {
    return { key: category.id, label: category.name, tone: category.color }
}

// Nombre y color con que se muestra una fila. Una fila editable sin categoría conocida (cliente
// anterior o categoría ya borrada) se muestra con el nombre por defecto de su tipo.
export function entryCategoryView(
    entry: Pick<MonthEntry, 'category' | 'categoryId'>,
    byId: ReadonlyMap<string, ExpenseCategory>,
): CategoryView {
    if (!isCategoryKind(entry.category)) {
        return fixedCategoryView(entry.category)
    }

    const own = entry.categoryId ? byId.get(entry.categoryId) : undefined

    return own
        ? categoryView(own)
        : { key: entry.category, label: CATEGORY_LABELS[entry.category], tone: DEFAULT_KIND_COLORS[entry.category] }
}

function bySortOrder(left: ExpenseCategory, right: ExpenseCategory) {
    return left.sortOrder - right.sortOrder
}

// Categorías que se pueden elegir: las activas y, si la fila ya tiene una archivada, esa también.
export function categoryChoices(categories: readonly ExpenseCategory[], currentId?: string | null) {
    return categories.filter((category) => !category.archived || category.id === currentId).sort(bySortOrder)
}

// La misma regla del servidor para una fila que solo trae el tipo: la primera activa de ese tipo
// y, si todas están archivadas, la primera archivada.
export function defaultCategoryIdFor(categories: readonly ExpenseCategory[], kind: CategoryKind) {
    const ofKind = categories.filter((category) => category.kind === kind).sort(bySortOrder)

    return (ofKind.find((category) => !category.archived) ?? ofKind[0])?.id ?? null
}

// Total del mes por categoría propia y por tipo fijo. Las categorías activas aparecen siempre
// (aunque estén en cero); una archivada solo mientras tenga valor en el mes.
export function categoryBreakdown(
    entries: readonly Pick<MonthEntry, 'amount' | 'category' | 'categoryId'>[],
    categories: readonly ExpenseCategory[],
): CategoryTotal[] {
    const byId = new Map(categories.map((category) => [category.id, category]))
    const totals = new Map<string, CategoryTotal>()

    for (const entry of entries) {
        const view = entryCategoryView(entry, byId)
        const current = totals.get(view.key)

        totals.set(view.key, { ...view, total: (current?.total ?? 0) + (entry.amount ?? 0) })
    }

    const own = [...categories]
        .sort(bySortOrder)
        .filter((category) => !category.archived || (totals.get(category.id)?.total ?? 0) !== 0)
        .map((category) => ({ ...categoryView(category), total: roundMoney(totals.get(category.id)?.total ?? 0) }))
    const fallback = CATEGORY_KINDS.flatMap((kind) => {
        const total = totals.get(kind)

        return total && total.total !== 0 ? [{ ...total, total: roundMoney(total.total) }] : []
    })
    const fixed = FIXED_CATEGORIES.map((category) => ({
        ...fixedCategoryView(category),
        total: roundMoney(totals.get(category)?.total ?? 0),
    }))

    return [...own, ...fallback, ...fixed]
}
