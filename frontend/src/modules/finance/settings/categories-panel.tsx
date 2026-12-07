'use client'

import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react'
import { useId, useMemo, useState } from 'react'

import { cn } from '@/shared/lib/utils'
import {
    categoryView,
    FIXED_CATEGORIES,
    FIXED_CATEGORY_DESCRIPTIONS,
    fixedCategoryView,
} from '../domain/categories'
import { CATEGORY_COLORS, type CategoryColor, type CategoryKind, type ExpenseCategory } from '../domain/types'
import { useCategories } from '../hooks/use-workbook-data'
import { useWorkbookActions } from '../store/workbook-context'
import { FtButton } from '../ui/button'
import { CategoryPill, COLOR_NAMES, TONE_STYLES } from '../ui/category-pill'
import { Drawer } from '../ui/drawer'
import { Field, FieldError, inputClassName, Segmented } from '../ui/fields'
import { HelpTip } from '../ui/help-tip'
import { Panel, PanelHeader } from '../ui/panel'

const MAX_CATEGORIES = 30

type KindChoice = 'EXPENSE' | 'SUBSCRIPTION'

const KIND_OPTIONS = [
    { label: 'Gasto', value: 'EXPENSE' },
    { label: 'Suscripción', value: 'SUBSCRIPTION' },
] as const satisfies ReadonlyArray<{ label: string; value: KindChoice }>

// Fijo y Otro calculan igual: para la persona ambos son «Gasto». Un gasto que ya era Otro lo sigue siendo.
function kindFor(choice: KindChoice, current?: CategoryKind): CategoryKind {
    if (choice === 'SUBSCRIPTION') {
        return 'SUBSCRIPTION'
    }

    return current === 'OTHER' ? 'OTHER' : 'FIXED'
}

function nameKey(name: string) {
    return name.trim().normalize('NFC').toLocaleLowerCase('es-CO')
}

function messageOf(error: unknown) {
    return error instanceof Error ? error.message : 'No pudimos guardar el cambio.'
}

type EditorTarget = { category: ExpenseCategory } | { category: null }

// El panel queda montado al cerrar para que Radix anime la salida y devuelva el foco a quien lo abrió;
// cada apertura usa una clave nueva para empezar con el formulario limpio.
type EditorState = EditorTarget & { key: number; open: boolean }

function CategoryEditor({
    categories,
    onClose,
    open,
    target,
}: {
    categories: readonly ExpenseCategory[]
    onClose: (message?: string) => void
    open: boolean
    target: EditorTarget
}) {
    const actions = useWorkbookActions()
    const current = target.category
    const usedColors = new Set(categories.filter((item) => !item.archived).map((item) => item.color))
    const [name, setName] = useState(current?.name ?? '')
    const [kind, setKind] = useState<KindChoice>(current?.kind === 'SUBSCRIPTION' ? 'SUBSCRIPTION' : 'EXPENSE')
    const [color, setColor] = useState<CategoryColor>(
        current?.color ?? CATEGORY_COLORS.find((item) => !usedColors.has(item)) ?? 'TEAL',
    )
    const [error, setError] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)
    const formId = useId()
    const errorId = `${formId}-name-error`

    const save = async () => {
        const trimmed = name.trim()

        if (!trimmed) {
            setError('Escribe un nombre para la categoría.')
            return
        }

        const taken = categories.some(
            (other) => other.id !== current?.id && !other.archived && nameKey(other.name) === nameKey(trimmed),
        )

        if (taken) {
            setError('Ya tienes una categoría con ese nombre.')
            return
        }

        const nextKind = kindFor(kind, current?.kind)

        if (current) {
            const patch = {
                ...(trimmed !== current.name ? { name: trimmed } : {}),
                ...(nextKind !== current.kind ? { kind: nextKind } : {}),
                ...(color !== current.color ? { color } : {}),
            }

            if (Object.keys(patch).length > 0) {
                actions.updateCategory(current.id, patch)
            }

            onClose()
            return
        }

        setBusy(true)
        setError(null)

        try {
            const created = await actions.createCategory({ color, kind: nextKind, name: trimmed })

            onClose(`${created.name} quedó lista para tus gastos.`)
        } catch (createError) {
            setError(messageOf(createError))
            setBusy(false)
        }
    }

    return (
        <Drawer
            open={open}
            onOpenChange={(open) => {
                if (!open) {
                    onClose()
                }
            }}
            title={current ? 'Editar categoría' : 'Nueva categoría'}
            description="Agrupa tus gastos con tus propias palabras. Los cambios se ven en todos los meses."
            footer={
                <>
                    <FtButton type="button" variant="ghost" onClick={() => onClose()}>
                        Cancelar
                    </FtButton>
                    <FtButton type="submit" form={formId} variant="primary" loading={busy} loadingLabel="Guardando">
                        {current ? 'Guardar cambios' : 'Crear categoría'}
                    </FtButton>
                </>
            }
        >
            <form
                id={formId}
                noValidate
                className="flex flex-col gap-5"
                onSubmit={(event) => {
                    event.preventDefault()
                    void save()
                }}
            >
                <Field label="Nombre" htmlFor={`${formId}-name`}>
                    <input
                        id={`${formId}-name`}
                        className={inputClassName}
                        value={name}
                        maxLength={40}
                        autoComplete="off"
                        placeholder="Ej.: Mascotas, Transporte, Streaming"
                        aria-invalid={error ? true : undefined}
                        aria-describedby={errorId}
                        onChange={(event) => {
                            setName(event.target.value)
                            setError(null)
                        }}
                    />
                    <FieldError id={errorId} message={error} />
                </Field>

                <div className="flex flex-col gap-1.5">
                    <span className="flex items-center gap-1.5 text-[13px] font-medium text-ft-ink-2">
                        ¿Qué tipo de gasto es?
                        <HelpTip topic="categoryKind" />
                    </span>
                    <Segmented label="Tipo de gasto" options={KIND_OPTIONS} value={kind} onChange={setKind} className="self-start" />
                    <p className="text-[12.5px] leading-5 text-ft-ink-3">
                        {kind === 'SUBSCRIPTION'
                            ? 'Suma en la columna Suscripciones del resumen anual.'
                            : 'Cuenta en el total de gastos del mes, como cualquier pago.'}
                    </p>
                </div>

                <fieldset className="flex flex-col gap-1.5">
                    <legend className="mb-1.5 text-[13px] font-medium text-ft-ink-2">Color</legend>
                    <div className="flex flex-wrap gap-1">
                        {CATEGORY_COLORS.map((option) => (
                            <label
                                key={option}
                                className="relative flex size-11 cursor-pointer items-center justify-center rounded-full"
                            >
                                <input
                                    type="radio"
                                    name={`${formId}-color`}
                                    value={option}
                                    checked={color === option}
                                    onChange={() => setColor(option)}
                                    className="peer sr-only"
                                />
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        'size-7 rounded-full ring-offset-2 ring-offset-white transition-shadow duration-150 peer-checked:ring-2 peer-checked:ring-ft-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ft-primary',
                                        TONE_STYLES[option].swatch,
                                    )}
                                />
                                <span className="sr-only">{COLOR_NAMES[option]}</span>
                            </label>
                        ))}
                    </div>
                    <p className="text-[12.5px] leading-5 text-ft-ink-3">
                        Verde, ámbar y magenta son de Ahorro, Bolsillo y Deuda.
                    </p>
                </fieldset>

                <div className="flex flex-col gap-1.5 rounded-lg border border-ft-line-soft bg-ft-muted/50 px-3.5 py-3">
                    <span className="text-[12.5px] text-ft-ink-3">Así se verá en tus filas</span>
                    <CategoryPill view={{ label: name.trim() || 'Nueva categoría', tone: color }} className="self-start" />
                </div>
            </form>
        </Drawer>
    )
}

export function CategoriesPanel() {
    const categories = useCategories()
    const actions = useWorkbookActions()
    const [editor, setEditor] = useState<EditorState | null>(null)
    const [message, setMessage] = useState<string | null>(null)

    const active = useMemo(
        () => categories.filter((category) => !category.archived).sort((left, right) => left.sortOrder - right.sortOrder),
        [categories],
    )
    const archived = useMemo(() => categories.filter((category) => category.archived), [categories])
    const atLimit = categories.length >= MAX_CATEGORIES

    const archive = async (category: ExpenseCategory) => {
        setMessage(null)

        if (active.length === 1) {
            setMessage('Necesitas al menos una categoría activa para tus gastos. Crea otra antes de archivar esta.')
            return
        }

        try {
            const result = await actions.removeCategory(category.id)

            setMessage(
                result === 'archived'
                    ? `${category.name} tiene gastos, así que la archivamos. Esas filas la conservan.`
                    : `${category.name} se eliminó.`,
            )
        } catch (removeError) {
            setMessage(messageOf(removeError))
        }
    }

    return (
        <Panel aria-labelledby="category-settings">
            <PanelHeader id="category-settings" title="Categorías" aside="Iguales en todos los meses" />

            <div className="px-4 sm:px-[18px]">
                <h3 className="text-[12.5px] font-semibold text-ft-ink-3">Tus categorías</h3>
                <ul>
                    {active.map((category) => (
                        <li
                            key={category.id}
                            className="flex min-h-[52px] items-center gap-3 border-b border-ft-line-soft py-1.5 last:border-b-0"
                        >
                            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1">
                                <CategoryPill view={categoryView(category)} />
                                <span className="text-[12.5px] text-ft-ink-3">
                                    {category.kind === 'SUBSCRIPTION' ? 'Suscripción' : 'Gasto'}
                                </span>
                            </div>
                            <div className="flex flex-none items-center gap-1">
                                <FtButton
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Editar ${category.name}`}
                                    onClick={() => {
                                        setMessage(null)
                                        setEditor({ category, key: Date.now(), open: true })
                                    }}
                                >
                                    <Pencil aria-hidden="true" />
                                </FtButton>
                                <FtButton
                                    variant="ghost"
                                    size="icon"
                                    aria-label={`Quitar ${category.name}`}
                                    onClick={() => void archive(category)}
                                >
                                    <Archive aria-hidden="true" />
                                </FtButton>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-ft-line-soft px-4 py-4 sm:px-[18px]">
                <FtButton
                    variant="secondary"
                    disabled={atLimit}
                    onClick={() => {
                        setMessage(null)
                        setEditor({ category: null, key: Date.now(), open: true })
                    }}
                >
                    <Plus data-icon="inline-start" aria-hidden="true" />
                    Nueva categoría
                </FtButton>
                {atLimit ? (
                    <p className="text-[12.5px] text-ft-ink-3">Llegaste al máximo de {MAX_CATEGORIES} categorías.</p>
                ) : null}
            </div>

            {message ? (
                <p role="status" className="px-4 pb-4 text-[13px] text-ft-ink-2 sm:px-[18px]">
                    {message}
                </p>
            ) : null}

            {archived.length > 0 ? (
                <div className="border-t border-ft-line px-4 py-3 sm:px-[18px]">
                    <h3 className="text-[12.5px] font-semibold text-ft-ink-3">Archivadas</h3>
                    <ul>
                        {archived.map((category) => (
                            <li key={category.id} className="flex min-h-11 items-center justify-between gap-3">
                                <CategoryPill view={categoryView(category)} />
                                <FtButton
                                    size="sm"
                                    variant="ghost"
                                    aria-label={`Restaurar ${category.name}`}
                                    onClick={() => actions.updateCategory(category.id, { archived: false })}
                                >
                                    <ArchiveRestore aria-hidden="true" />
                                    Restaurar
                                </FtButton>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}

            <div className="border-t border-ft-line px-4 py-3 sm:px-[18px]">
                <h3 className="text-[12.5px] font-semibold text-ft-ink-3">Fijas</h3>
                <p className="mt-0.5 text-[12.5px] leading-5 text-ft-ink-3">
                    Tienen reglas propias en tus cálculos, por eso no se pueden cambiar.
                </p>
                <ul>
                    {FIXED_CATEGORIES.map((category) => (
                        <li
                            key={category}
                            className="grid grid-cols-1 gap-1.5 border-b border-ft-line-soft py-3 last:border-b-0 sm:grid-cols-[112px_minmax(0,1fr)] sm:items-start sm:gap-4"
                        >
                            <CategoryPill view={fixedCategoryView(category)} className="justify-self-start" />
                            <p className="text-[13px] leading-5 text-ft-ink-2">{FIXED_CATEGORY_DESCRIPTIONS[category]}</p>
                        </li>
                    ))}
                </ul>
            </div>

            {editor ? (
                <CategoryEditor
                    key={editor.key}
                    categories={categories}
                    open={editor.open}
                    target={editor}
                    onClose={(closeMessage) => {
                        setEditor((state) => (state ? { ...state, open: false } : state))

                        if (closeMessage) {
                            setMessage(closeMessage)
                        }
                    }}
                />
            ) : null}
        </Panel>
    )
}
