export const ENTRY_CATEGORIES = [
    'SUBSCRIPTION',
    'FIXED',
    'POCKET',
    'SAVINGS',
    'DEBT',
    'OTHER',
] as const

export type EntryCategory = (typeof ENTRY_CATEGORIES)[number]

// Tipos con categorías propias (la persona las crea, renombra y archiva). Ahorro, Bolsillo y Deuda
// son fijos porque tienen reglas propias en los cálculos.
export const CATEGORY_KINDS = ['FIXED', 'SUBSCRIPTION', 'OTHER'] as const

export type CategoryKind = (typeof CATEGORY_KINDS)[number]

export const CATEGORY_COLORS = ['VIOLET', 'SKY', 'SLATE', 'TEAL', 'INDIGO'] as const

export type CategoryColor = (typeof CATEGORY_COLORS)[number]

export type ExpenseCategory = {
    archived: boolean
    color: CategoryColor
    id: string
    kind: CategoryKind
    name: string
    sortOrder: number
}

export type LeftoverDestination = 'AVAILABLE' | 'SAVINGS'

// DETAILED: salario base, prestaciones y descuentos (el libro de Excel). NET: solo lo que llega.
export type IncomeMode = 'DETAILED' | 'NET'

export type PayFrequency = 'MONTHLY' | 'BIWEEKLY'

export type DebtStatus = 'ACTIVE' | 'PAID'

export const DEBT_STRATEGIES = ['AVALANCHE', 'HIGHEST_PAYMENT', 'LOWEST_PAYMENT', 'RECOMMENDED'] as const

export type DebtStrategy = (typeof DEBT_STRATEGIES)[number]

export type FinanceSettings = {
    benefitsRate: number
    cushionAmount: number
    debtStrategy: DebtStrategy
    redirectDebtOverpayments: boolean
}

export type MoneyAccount = {
    archived: boolean
    id: string
    name: string
    sortOrder: number
}

export type PocketSpend = {
    amount: number
    id: string
    note: string | null
    spentOn: string
}

export type MonthEntry = {
    accountId: string | null
    amount: number | null
    category: EntryCategory
    // Categoría propia de los tipos editables; null en Ahorro, Bolsillo y Deuda.
    categoryId: string | null
    concept: string
    debtId: string | null
    dueDay: number | null
    id: string
    isPaid: boolean
    note: string | null
    sortOrder: number
    spends: PocketSpend[]
}

export type MonthSheetFields = {
    benefitsOverride: number | null
    disabilityIncome: number | null
    id: string
    incomeMode: IncomeMode
    leftoverDestination: LeftoverDestination
    // En NET: lo que llega al mes (mensual) o el pago del 15 (quincenal); netPaySecond, el de fin de mes.
    netPayFirst: number
    netPaySecond: number
    notes: string | null
    otherDeductions: number
    payFrequency: PayFrequency
    previousLeftover: number
    // Los campos detallados se guardan siempre mensuales, también cuando se pagan por quincena.
    salary: number
    transportAllowance: number
    yearMonth: string
}

export type MonthSheet = MonthSheetFields & {
    entries: MonthEntry[]
}

export type Debt = {
    datesNote: string | null
    dueDay: number | null
    id: string
    insuranceRate: number
    lender: string | null
    minimumPayment: number
    monthlyRate: number
    myMinimumOverride: number | null
    name: string
    notes: string | null
    partnerContribution: number
    paymentCap: number | null
    sharedAmount: number
    sharedPercent: number | null
    sharedWith: string | null
    sortOrder: number
    status: DebtStatus
    totalBalance: number
}

export type Workbook = {
    accounts: MoneyAccount[]
    categories: ExpenseCategory[]
    debts: Debt[]
    settings: FinanceSettings
    sheets: MonthSheet[]
}
