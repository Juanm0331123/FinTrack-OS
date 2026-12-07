export const ENTRY_CATEGORIES = [
    'SUBSCRIPTION',
    'FIXED',
    'POCKET',
    'SAVINGS',
    'DEBT',
    'OTHER',
] as const

// Tipos que pueden tener categorías propias. Ahorro, Bolsillo y Deuda son fijos.
export const CATEGORY_KINDS = ['FIXED', 'SUBSCRIPTION', 'OTHER'] as const

export const CATEGORY_COLORS = ['VIOLET', 'SKY', 'SLATE', 'TEAL', 'INDIGO'] as const

export const LEFTOVER_DESTINATIONS = ['AVAILABLE', 'SAVINGS'] as const

export const INCOME_MODES = ['DETAILED', 'NET'] as const

export const PAY_FREQUENCIES = ['MONTHLY', 'BIWEEKLY'] as const

export const DEBT_STATUSES = ['ACTIVE', 'PAID'] as const

export const DEBT_STRATEGIES = ['AVALANCHE', 'HIGHEST_PAYMENT', 'LOWEST_PAYMENT', 'RECOMMENDED'] as const

export type EntryCategory = (typeof ENTRY_CATEGORIES)[number]

export type CategoryKind = (typeof CATEGORY_KINDS)[number]

export type CategoryColor = (typeof CATEGORY_COLORS)[number]

export type LeftoverDestination = (typeof LEFTOVER_DESTINATIONS)[number]

export type IncomeMode = (typeof INCOME_MODES)[number]

export type PayFrequency = (typeof PAY_FREQUENCIES)[number]

export type DebtStatus = (typeof DEBT_STATUSES)[number]

export type DebtStrategy = (typeof DEBT_STRATEGIES)[number]

export type DecimalLike = number | string | { toNumber(): number }

export type FinanceSettingsDto = {
    benefitsRate: number
    cushionAmount: number
    debtStrategy: DebtStrategy
    redirectDebtOverpayments: boolean
}

export type MoneyAccountDto = {
    archived: boolean
    id: string
    name: string
    sortOrder: number
}

export type ExpenseCategoryDto = {
    archived: boolean
    color: CategoryColor
    id: string
    kind: CategoryKind
    name: string
    sortOrder: number
}

export type PocketSpendDto = {
    amount: number
    id: string
    note: string | null
    spentOn: string
}

export type MonthEntryDto = {
    accountId: string | null
    amount: number | null
    category: EntryCategory
    categoryId: string | null
    concept: string
    debtId: string | null
    dueDay: number | null
    id: string
    isPaid: boolean
    note: string | null
    sortOrder: number
    spends: PocketSpendDto[]
}

export type MonthSheetFieldsDto = {
    benefitsOverride: number | null
    disabilityIncome: number | null
    id: string
    incomeMode: IncomeMode
    leftoverDestination: LeftoverDestination
    netPayFirst: number
    netPaySecond: number
    notes: string | null
    otherDeductions: number
    payFrequency: PayFrequency
    previousLeftover: number
    salary: number
    transportAllowance: number
    yearMonth: string
}

export type MonthSheetDto = MonthSheetFieldsDto & {
    entries: MonthEntryDto[]
}

export type DebtDto = {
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

export type WorkbookDto = {
    accounts: MoneyAccountDto[]
    categories: ExpenseCategoryDto[]
    debts: DebtDto[]
    settings: FinanceSettingsDto
    sheets: MonthSheetDto[]
}

export type SettingsRecord = {
    benefitsRate: DecimalLike
    cushionAmount: DecimalLike
    debtStrategy: DebtStrategy
    redirectDebtOverpayments: boolean
}

export type AccountRecord = {
    archivedAt: Date | null
    id: string
    name: string
    sortOrder: number
}

export type CategoryRecord = {
    archivedAt: Date | null
    color: CategoryColor
    id: string
    kind: EntryCategory
    name: string
    sortOrder: number
}

export type SpendRecord = {
    amount: DecimalLike
    id: string
    note: string | null
    spentOn: Date
}

export type EntryRecord = {
    accountId: string | null
    amount: DecimalLike | null
    category: EntryCategory
    categoryId: string | null
    concept: string
    debtId: string | null
    dueDay: number | null
    id: string
    isPaid: boolean
    note: string | null
    sortOrder: number
    spends?: SpendRecord[]
}

export type SheetRecord = {
    benefitsOverride: DecimalLike | null
    disabilityIncome: DecimalLike | null
    id: string
    incomeMode: IncomeMode
    leftoverDestination: LeftoverDestination
    netPayFirst: DecimalLike
    netPaySecond: DecimalLike
    notes: string | null
    otherDeductions: DecimalLike
    payFrequency: PayFrequency
    previousLeftover: DecimalLike
    salary: DecimalLike
    transportAllowance: DecimalLike
    yearMonth: string
}

export type DebtRecord = {
    datesNote: string | null
    dueDay: number | null
    id: string
    insuranceRate: DecimalLike
    lender: string | null
    minimumPayment: DecimalLike
    monthlyRate: DecimalLike
    myMinimumOverride: DecimalLike | null
    name: string
    notes: string | null
    partnerContribution: DecimalLike
    paymentCap: DecimalLike | null
    sharedAmount: DecimalLike
    sharedPercent: DecimalLike | null
    sharedWith: string | null
    sortOrder: number
    status: DebtStatus
    totalBalance: DecimalLike
}
