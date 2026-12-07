import { useMemo } from 'react'

import { cn } from '@/shared/lib/utils'
import { categoryBreakdown } from '../domain/categories'
import type { AccountTotal } from '../domain/month-sheet'
import type { MonthEntry } from '../domain/types'
import { useCategories } from '../hooks/use-workbook-data'
import { formatMoney } from '../lib/format'
import { TONE_STYLES } from '../ui/category-pill'
import { Panel, PanelHeader } from '../ui/panel'

export function CategoryBreakdown({ entries }: { entries: readonly MonthEntry[] }) {
    const categories = useCategories()
    const totals = useMemo(() => categoryBreakdown(entries, categories), [categories, entries])
    const max = Math.max(1, ...totals.map((item) => item.total))

    return (
        <Panel aria-labelledby="by-category-title">
            <PanelHeader id="by-category-title" title="Por categoría" />
            <ul className="flex flex-col gap-3 px-4 pb-[18px] sm:px-[18px]">
                {totals.map((item) => (
                    <li key={item.key}>
                        <div className="flex items-baseline justify-between gap-3 text-[13.5px]">
                            <span className="min-w-0 truncate text-ft-ink-2">{item.label}</span>
                            <span className="font-semibold text-ft-ink tabular">{formatMoney(item.total)}</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ft-muted" aria-hidden="true">
                            <span
                                className={cn('block h-full rounded-full', TONE_STYLES[item.tone].fill)}
                                style={{ width: `${(Math.max(0, item.total) / max) * 100}%` }}
                            />
                        </div>
                    </li>
                ))}
            </ul>
        </Panel>
    )
}

export function AccountBreakdown({ totals }: { totals: AccountTotal[] }) {
    return (
        <Panel aria-labelledby="by-account-title">
            <PanelHeader id="by-account-title" title="Por cuenta" />
            <ul className="px-4 pb-3 sm:px-[18px]">
                {totals.map((account) => (
                    <li
                        key={account.id ?? 'unassigned'}
                        className="flex min-h-[42px] items-center justify-between gap-3 border-b border-ft-line-soft text-sm last:border-b-0"
                    >
                        <span className={account.total === 0 ? 'text-ft-ink-3' : 'text-ft-ink'}>
                            {account.name}
                            {account.archived ? <span className="text-ft-ink-3"> · archivada</span> : null}
                        </span>
                        <span className="font-semibold text-ft-ink tabular">{formatMoney(account.total)}</span>
                    </li>
                ))}
            </ul>
        </Panel>
    )
}
