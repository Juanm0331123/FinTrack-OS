import { cn } from '@/shared/lib/utils'
import type { CategoryTone, CategoryView } from '../domain/categories'
import type { CategoryColor } from '../domain/types'

type ToneStyles = { dot: string; fill: string; pill: string; swatch: string; text: string }

// Tríos validados de DESIGN.md: tinta para el texto de la píldora, lavado para su fondo y relleno
// para puntos y barras. Verde, ámbar y magenta quedan reservados para Ahorro, Bolsillo y Deuda.
export const TONE_STYLES: Record<CategoryTone, ToneStyles> = {
    DEBT: {
        dot: 'bg-cat-debt-fill',
        fill: 'bg-cat-debt-fill',
        pill: 'bg-cat-debt-soft text-cat-debt',
        swatch: 'bg-cat-debt-fill',
        text: 'text-cat-debt',
    },
    INDIGO: {
        dot: 'bg-cat-indigo-fill',
        fill: 'bg-cat-indigo-fill',
        pill: 'bg-cat-indigo-soft text-cat-indigo',
        swatch: 'bg-cat-indigo-fill',
        text: 'text-cat-indigo',
    },
    POCKET: {
        dot: 'bg-cat-pocket-fill',
        fill: 'bg-cat-pocket-fill',
        pill: 'bg-cat-pocket-soft text-cat-pocket',
        swatch: 'bg-cat-pocket-fill',
        text: 'text-cat-pocket',
    },
    SAVINGS: {
        dot: 'bg-cat-savings-fill',
        fill: 'bg-cat-savings-fill',
        pill: 'bg-cat-savings-soft text-cat-savings',
        swatch: 'bg-cat-savings-fill',
        text: 'text-cat-savings',
    },
    SKY: {
        dot: 'bg-cat-fixed-fill',
        fill: 'bg-cat-fixed-fill',
        pill: 'bg-cat-fixed-soft text-cat-fixed',
        swatch: 'bg-cat-fixed-fill',
        text: 'text-cat-fixed',
    },
    SLATE: {
        dot: 'bg-cat-other-fill',
        fill: 'bg-cat-other-fill',
        pill: 'bg-cat-other-soft text-cat-other',
        swatch: 'bg-cat-other-fill',
        text: 'text-cat-other',
    },
    TEAL: {
        dot: 'bg-cat-teal-fill',
        fill: 'bg-cat-teal-fill',
        pill: 'bg-cat-teal-soft text-cat-teal',
        swatch: 'bg-cat-teal-fill',
        text: 'text-cat-teal',
    },
    VIOLET: {
        dot: 'bg-cat-subscription-fill',
        fill: 'bg-cat-subscription-fill',
        pill: 'bg-cat-subscription-soft text-cat-subscription',
        swatch: 'bg-cat-subscription-fill',
        text: 'text-cat-subscription',
    },
}

export const COLOR_NAMES: Record<CategoryColor, string> = {
    INDIGO: 'Índigo',
    SKY: 'Azul cielo',
    SLATE: 'Gris',
    TEAL: 'Verde azulado',
    VIOLET: 'Violeta',
}

export function CategoryPill({ className, view }: { className?: string; view: Pick<CategoryView, 'label' | 'tone'> }) {
    const styles = TONE_STYLES[view.tone]

    return (
        <span
            className={cn(
                'inline-flex h-6 max-w-full items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium whitespace-nowrap',
                styles.pill,
                className,
            )}
        >
            <span aria-hidden="true" className={cn('size-1.5 flex-none rounded-full', styles.dot)} />
            <span className="truncate">{view.label}</span>
        </span>
    )
}
