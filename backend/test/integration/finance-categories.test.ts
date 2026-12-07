import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { after, before, describe, it } from 'node:test'
import {
    createUser,
    deleteUsers,
    login,
    prisma,
    startApi,
    stopDatabase,
    type TestApi,
    type TestClient,
} from '../support/harness.ts'

// Categorías propias (Fase 3): Fijo, Suscripción y Otro son filas editables por usuario; Ahorro,
// Bolsillo y Deuda siguen fijas. Cada fila de gasto de un tipo editable apunta a una categoría del
// mismo tipo, así que los cálculos por tipo no cambian.

let api: TestApi
const createdUsers: string[] = []

before(async () => {
    api = await startApi()
})

after(async () => {
    await deleteUsers(...createdUsers)
    await api.close()
    await stopDatabase()
})

type Session = { client: TestClient; token: string; userId: string }
type Category = { archived: boolean; color: string; id: string; kind: string; name: string; sortOrder: number }
type Entry = { category: string; categoryId: string | null; id: string }

async function owner(): Promise<Session> {
    const user = await createUser()
    const client = api.client()

    createdUsers.push(user.id)

    return { client, token: await login(client, user), userId: user.id }
}

function as(session: Session) {
    return {
        delete: (path: string) => session.client.delete(`/api/finance${path}`, { token: session.token }),
        get: (path: string) => session.client.get(`/api/finance${path}`, { token: session.token }),
        patch: (path: string, body: unknown) => session.client.patch(`/api/finance${path}`, body, { token: session.token }),
        post: (path: string, body?: unknown) => session.client.post(`/api/finance${path}`, body, { token: session.token }),
    }
}

async function categories(session: Session): Promise<Category[]> {
    return (await as(session).get('/workbook')).body.data.categories
}

async function byName(session: Session, name: string) {
    const category = (await categories(session)).find((item) => item.name === name)

    assert.ok(category, `falta la categoría ${name}`)

    return category
}

async function sheetWith(session: Session, yearMonth = '2026-10') {
    assert.equal((await as(session).post('/sheets', { yearMonth })).status, 201)
}

async function entry(session: Session, body: Record<string, unknown>, yearMonth = '2026-10'): Promise<Entry> {
    const response = await as(session).post(`/sheets/${yearMonth}/entries`, { concept: 'Fila', ...body })

    assert.equal(response.status, 201, response.text)

    return response.body.data
}

describe('default categories', () => {
    it('gives every account Fijo, Suscripción and Otro once, even with concurrent first reads', async () => {
        const session = await owner()
        const responses = await Promise.all(Array.from({ length: 6 }, () => as(session).get('/workbook')))

        assert.deepEqual(responses.map((response) => response.status), Array(6).fill(200))
        assert.deepEqual(
            (await categories(session)).map(({ archived, color, kind, name, sortOrder }) => ({ archived, color, kind, name, sortOrder })),
            [
                { archived: false, color: 'SKY', kind: 'FIXED', name: 'Fijo', sortOrder: 0 },
                { archived: false, color: 'VIOLET', kind: 'SUBSCRIPTION', name: 'Suscripción', sortOrder: 1 },
                { archived: false, color: 'SLATE', kind: 'OTHER', name: 'Otro', sortOrder: 2 },
            ],
        )
        assert.equal(await prisma.expenseCategory.count({ where: { userId: session.userId } }), 3)
    })
})

describe('creating and editing categories', () => {
    it('creates a category idempotently and rejects a repeated name, ignoring case', async () => {
        const session = await owner()
        const id = randomUUID()

        await categories(session)

        const created = await as(session).post('/categories', { color: 'TEAL', id, kind: 'FIXED', name: 'Mascotas' })

        assert.equal(created.status, 201, created.text)
        assert.deepEqual(created.body.data, { archived: false, color: 'TEAL', id, kind: 'FIXED', name: 'Mascotas', sortOrder: 3 })

        const replay = await as(session).post('/categories', { color: 'TEAL', id, kind: 'FIXED', name: 'Mascotas' })

        assert.equal(replay.status, 200)
        assert.equal(replay.headers.get('idempotent-replayed'), 'true')

        const duplicate = await as(session).post('/categories', { color: 'SKY', kind: 'SUBSCRIPTION', name: '  mascotas ' })

        assert.equal(duplicate.status, 409)
        assert.equal(duplicate.body.code, 'CATEGORY_NAME_TAKEN')
    })

    it('only accepts editable kinds and the palette colors', async () => {
        const session = await owner()

        for (const body of [
            { color: 'SKY', kind: 'POCKET', name: 'Mercado' },
            { color: 'SKY', kind: 'SAVINGS', name: 'Ahorro 2' },
            { color: 'GREEN', kind: 'FIXED', name: 'Hogar' },
            { color: 'SKY', kind: 'FIXED', name: '   ' },
            { color: 'SKY', kind: 'FIXED', name: 'x'.repeat(41) },
        ]) {
            assert.equal((await as(session).post('/categories', body)).status, 422, JSON.stringify(body))
        }
    })

    it('renames and recolors a category; changing its type moves its rows with it', async () => {
        const session = await owner()

        await sheetWith(session)

        const other = await byName(session, 'Otro')
        const row = await entry(session, { amount: 30_000, categoryId: other.id })

        assert.equal(row.category, 'OTHER')

        const updated = await as(session).patch(`/categories/${other.id}`, { color: 'INDIGO', kind: 'SUBSCRIPTION', name: 'Apps' })

        assert.equal(updated.status, 200, updated.text)
        assert.deepEqual(
            { color: updated.body.data.color, kind: updated.body.data.kind, name: updated.body.data.name },
            { color: 'INDIGO', kind: 'SUBSCRIPTION', name: 'Apps' },
        )

        const entries = (await as(session).get('/workbook')).body.data.sheets[0].entries

        assert.deepEqual(
            entries.map((item: Entry) => ({ category: item.category, categoryId: item.categoryId })),
            [{ category: 'SUBSCRIPTION', categoryId: other.id }],
            'the row follows its category, so the year summary counts it as a subscription',
        )
    })

    it('rejects renaming to a name already in use', async () => {
        const session = await owner()
        const fixed = await byName(session, 'Fijo')
        const response = await as(session).patch(`/categories/${fixed.id}`, { name: 'OTRO' })

        assert.equal(response.status, 409)
        assert.equal(response.body.code, 'CATEGORY_NAME_TAKEN')
    })
})

describe('rows and their category', () => {
    it('takes the type from the chosen category and keeps fixed types without one', async () => {
        const session = await owner()

        await sheetWith(session)

        const subscription = await byName(session, 'Suscripción')
        const fromCategory = await entry(session, { categoryId: subscription.id, concept: 'Música' })
        const pocket = await entry(session, { category: 'POCKET', concept: 'Mercado' })

        assert.deepEqual({ category: fromCategory.category, categoryId: fromCategory.categoryId }, { category: 'SUBSCRIPTION', categoryId: subscription.id })
        assert.deepEqual({ category: pocket.category, categoryId: pocket.categoryId }, { category: 'POCKET', categoryId: null })
    })

    it('links rows from clients that only send the type to the first category of that type', async () => {
        const session = await owner()

        await sheetWith(session)

        const fixed = await byName(session, 'Fijo')
        const legacy = await entry(session, { category: 'FIXED', concept: 'Arriendo' })

        assert.equal(legacy.categoryId, fixed.id)
    })

    it('rejects a category together with a fixed type, a mismatched type or a missing category', async () => {
        const session = await owner()

        await sheetWith(session)

        const fixed = await byName(session, 'Fijo')

        for (const body of [
            { category: 'POCKET', categoryId: fixed.id },
            { category: 'SUBSCRIPTION', categoryId: fixed.id },
            { categoryId: randomUUID() },
        ]) {
            const response = await as(session).post('/sheets/2026-10/entries', { concept: 'Fila', ...body })

            assert.equal(response.status, 422, JSON.stringify(body))
            assert.equal(response.body.errors[0].field, 'categoryId')
        }
    })

    it('moves a row between categories and fixed types, clearing or restoring its category', async () => {
        const session = await owner()

        await sheetWith(session)

        const fixed = await byName(session, 'Fijo')
        const other = await byName(session, 'Otro')
        const row = await entry(session, { categoryId: fixed.id })

        const toPocket = await as(session).patch(`/entries/${row.id}`, { category: 'POCKET' })

        assert.deepEqual({ category: toPocket.body.data.category, categoryId: toPocket.body.data.categoryId }, { category: 'POCKET', categoryId: null })

        const toOther = await as(session).patch(`/entries/${row.id}`, { categoryId: other.id })

        assert.deepEqual({ category: toOther.body.data.category, categoryId: toOther.body.data.categoryId }, { category: 'OTHER', categoryId: other.id })

        const legacyToFixed = await as(session).patch(`/entries/${row.id}`, { category: 'FIXED' })

        assert.deepEqual(
            { category: legacyToFixed.body.data.category, categoryId: legacyToFixed.body.data.categoryId },
            { category: 'FIXED', categoryId: fixed.id },
        )

        const unlinked = await as(session).patch(`/entries/${row.id}`, { categoryId: null })

        assert.equal(unlinked.status, 422, 'an expense row always keeps a category')
    })

    it('keeps the category when the previous month is copied', async () => {
        const session = await owner()

        await sheetWith(session, '2026-09')

        const created = await as(session).post('/categories', { color: 'TEAL', kind: 'FIXED', name: 'Colegio' })

        await entry(session, { amount: 500_000, categoryId: created.body.data.id }, '2026-09')

        const copied = await as(session).post('/sheets', { copyFrom: 'PREVIOUS', yearMonth: '2026-10' })

        assert.equal(copied.status, 201, copied.text)
        assert.equal(copied.body.data.entries[0].categoryId, created.body.data.id)
    })
})

describe('archiving and deleting', () => {
    it('deletes an unused category and archives a used one, which rows keep but new rows cannot take', async () => {
        const session = await owner()

        await sheetWith(session)

        const unused = (await as(session).post('/categories', { color: 'SKY', kind: 'FIXED', name: 'Sin uso' })).body.data
        const used = (await as(session).post('/categories', { color: 'TEAL', kind: 'FIXED', name: 'Viajes' })).body.data
        const row = await entry(session, { categoryId: used.id })

        assert.deepEqual((await as(session).delete(`/categories/${unused.id}`)).body.data, { id: unused.id, result: 'deleted' })

        const archived = await as(session).delete(`/categories/${used.id}`)

        assert.equal(archived.body.data.result, 'archived')
        assert.equal(archived.body.data.category.archived, true)

        const kept = (await as(session).get('/workbook')).body.data.sheets[0].entries.find((item: Entry) => item.id === row.id)

        assert.equal(kept.categoryId, used.id)

        const blocked = await as(session).post('/sheets/2026-10/entries', { categoryId: used.id, concept: 'Nueva' })

        assert.equal(blocked.status, 422)

        const restored = await as(session).patch(`/categories/${used.id}`, { archived: false })

        assert.equal(restored.body.data.archived, false)
    })

    it('never leaves the account without an active category', async () => {
        const session = await owner()
        const [first, second, third] = await categories(session)

        await as(session).patch(`/categories/${first!.id}`, { archived: true })
        await as(session).patch(`/categories/${second!.id}`, { archived: true })

        const lastArchive = await as(session).patch(`/categories/${third!.id}`, { archived: true })
        const lastDelete = await as(session).delete(`/categories/${third!.id}`)

        assert.equal(lastArchive.status, 409)
        assert.equal(lastArchive.body.code, 'LAST_CATEGORY')
        assert.equal(lastDelete.status, 409)
        assert.equal(lastDelete.body.code, 'LAST_CATEGORY')
    })
})

describe('isolation between people', () => {
    it('does not let anyone read, change, delete or use another person’s category', async () => {
        const alice = await owner()
        const bob = await owner()
        const aliceFixed = await byName(alice, 'Fijo')

        await sheetWith(bob)

        assert.equal((await as(bob).patch(`/categories/${aliceFixed.id}`, { name: 'Robada' })).status, 404)
        assert.equal((await as(bob).delete(`/categories/${aliceFixed.id}`)).status, 404)
        assert.equal((await as(bob).post('/sheets/2026-10/entries', { categoryId: aliceFixed.id, concept: 'Fila' })).status, 422)
        assert.equal((await as(bob).post('/categories', { color: 'SKY', id: aliceFixed.id, kind: 'FIXED', name: 'Fijo' })).status, 409)
        assert.equal((await byName(alice, 'Fijo')).name, 'Fijo')
        assert.ok((await categories(bob)).every((category) => category.id !== aliceFixed.id))
    })
})
