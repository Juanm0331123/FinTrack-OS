import { describe, expect, it } from 'vitest'

import {
    categoryBreakdown,
    categoryChoices,
    defaultCategoryIdFor,
    entryCategoryView,
} from './categories'
import { entry } from './test-fixtures'
import type { ExpenseCategory } from './types'

function category(overrides: Partial<ExpenseCategory> & Pick<ExpenseCategory, 'id' | 'name'>): ExpenseCategory {
    return { archived: false, color: 'SKY', kind: 'FIXED', sortOrder: 0, ...overrides }
}

const fixed = category({ id: 'fixed', name: 'Hogar', sortOrder: 0 })
const subscription = category({ color: 'VIOLET', id: 'subs', kind: 'SUBSCRIPTION', name: 'Apps', sortOrder: 1 })
const other = category({ color: 'SLATE', id: 'other', kind: 'OTHER', name: 'Otro', sortOrder: 2 })
const pets = category({ color: 'TEAL', id: 'pets', name: 'Mascotas', sortOrder: 3 })
const travel = category({ archived: true, color: 'INDIGO', id: 'travel', name: 'Viajes', sortOrder: 4 })
const categories = [pets, travel, other, subscription, fixed]
const byId = new Map(categories.map((item) => [item.id, item]))

describe('entry category view', () => {
    it('shows the person’s own name and color for editable rows', () => {
        expect(entryCategoryView(entry('Concentrado', 80_000, 'FIXED', { categoryId: 'pets' }), byId)).toEqual({
            key: 'pets',
            label: 'Mascotas',
            tone: 'TEAL',
        })
    })

    it('keeps Ahorro, Bolsillo and Deuda with their fixed name and color', () => {
        expect(entryCategoryView(entry('Mercado', 400_000, 'POCKET'), byId)).toEqual({ key: 'POCKET', label: 'Bolsillo', tone: 'POCKET' })
        expect(entryCategoryView(entry('CDT', 100_000, 'SAVINGS'), byId)).toEqual({ key: 'SAVINGS', label: 'Ahorro', tone: 'SAVINGS' })
        expect(entryCategoryView(entry('Tarjeta', 90_000, 'DEBT'), byId)).toEqual({ key: 'DEBT', label: 'Deuda', tone: 'DEBT' })
    })

    it('falls back to the default name of its type when the row has no known category', () => {
        expect(entryCategoryView(entry('Música', 17_000, 'SUBSCRIPTION'), byId)).toEqual({
            key: 'SUBSCRIPTION',
            label: 'Suscripción',
            tone: 'VIOLET',
        })
        expect(entryCategoryView(entry('Otro', 1, 'OTHER', { categoryId: 'deleted' }), byId).label).toBe('Otro')
    })
})

describe('choosing a category', () => {
    it('offers active categories in their order, plus the archived one a row already has', () => {
        expect(categoryChoices(categories).map((item) => item.id)).toEqual(['fixed', 'subs', 'other', 'pets'])
        expect(categoryChoices(categories, 'travel').map((item) => item.id)).toEqual(['fixed', 'subs', 'other', 'pets', 'travel'])
    })

    it('picks the first active category of a type for rows that only know their type', () => {
        expect(defaultCategoryIdFor(categories, 'FIXED')).toBe('fixed')
        expect(defaultCategoryIdFor(categories, 'SUBSCRIPTION')).toBe('subs')
        expect(defaultCategoryIdFor([{ ...fixed, archived: true }], 'FIXED')).toBe('fixed')
        expect(defaultCategoryIdFor([fixed], 'OTHER')).toBeNull()
    })
})

describe('category breakdown', () => {
    it('adds each row to its own category and lists active categories before the fixed types', () => {
        const rows = [
            entry('Arriendo', 900_000, 'FIXED', { categoryId: 'fixed' }),
            entry('Concentrado', 80_000.5, 'FIXED', { categoryId: 'pets' }),
            entry('Veterinario', 40_000.25, 'FIXED', { categoryId: 'pets' }),
            entry('Mercado', 400_000, 'POCKET'),
            entry('Tarjeta', 90_000, 'DEBT'),
            entry('Sin valor', null, 'FIXED', { categoryId: 'fixed' }),
        ]

        expect(categoryBreakdown(rows, categories).map(({ key, label, total }) => ({ key, label, total }))).toEqual([
            { key: 'fixed', label: 'Hogar', total: 900_000 },
            { key: 'subs', label: 'Apps', total: 0 },
            { key: 'other', label: 'Otro', total: 0 },
            { key: 'pets', label: 'Mascotas', total: 120_000.75 },
            { key: 'POCKET', label: 'Bolsillo', total: 400_000 },
            { key: 'SAVINGS', label: 'Ahorro', total: 0 },
            { key: 'DEBT', label: 'Deuda', total: 90_000 },
        ])
    })

    it('shows an archived category only while it still has money this month', () => {
        const withTravel = categoryBreakdown([entry('Tiquetes', 300_000, 'FIXED', { categoryId: 'travel' })], categories)
        const withoutTravel = categoryBreakdown([], categories)

        expect(withTravel.find((item) => item.key === 'travel')?.total).toBe(300_000)
        expect(withoutTravel.some((item) => item.key === 'travel')).toBe(false)
    })
})
