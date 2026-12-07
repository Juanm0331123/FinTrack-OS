-- Fase 3: categorías propias de gasto.
-- Ahorro, Bolsillo y Deuda siguen siendo valores fijos de month_entries.category. Fijo,
-- Suscripción y Otro pasan a ser filas editables por usuario (renombrar, color, archivar) y cada
-- fila de gasto de esos tipos apunta a una. La llave compuesta (id, user_id, kind) obliga a que la
-- fila tenga el mismo tipo que su categoría y, con ON UPDATE CASCADE, cambiar el tipo de una
-- categoría actualiza sus filas, así que los cálculos por tipo (resumen anual) siguen exactos.

-- CreateEnum
CREATE TYPE "CategoryColor" AS ENUM ('VIOLET', 'SKY', 'SLATE', 'TEAL', 'INDIGO');

-- AlterTable
ALTER TABLE "month_entries" ADD COLUMN     "category_id" UUID;

-- CreateTable
CREATE TABLE "expense_categories" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "name_key" VARCHAR(40) NOT NULL,
    "kind" "EntryCategory" NOT NULL,
    "color" "CategoryColor" NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "archived_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "expense_categories_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "expense_categories_user_id_idx" ON "expense_categories"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "expense_categories_id_user_id_key" ON "expense_categories"("id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "expense_categories_id_user_id_kind_key" ON "expense_categories"("id", "user_id", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "expense_categories_user_id_name_key_key" ON "expense_categories"("user_id", "name_key");

-- CreateIndex
CREATE INDEX "month_entries_category_id_idx" ON "month_entries"("category_id");

-- AddForeignKey
ALTER TABLE "expense_categories" ADD CONSTRAINT "expense_categories_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "month_entries" ADD CONSTRAINT "month_entries_category_id_user_id_category_fkey" FOREIGN KEY ("category_id", "user_id", "category") REFERENCES "expense_categories"("id", "user_id", "kind") ON DELETE NO ACTION ON UPDATE CASCADE;


-- Solo los tipos editables pueden ser categorías propias.
ALTER TABLE "expense_categories" ADD CONSTRAINT "expense_categories_kind_check"
    CHECK ("kind" IN ('FIXED', 'SUBSCRIPTION', 'OTHER'));

-- Las tres categorías de siempre para cada usuario existente (los nuevos las reciben en su
-- primera lectura del libro).
INSERT INTO "expense_categories" ("id", "user_id", "name", "name_key", "kind", "color", "sort_order", "updated_at")
SELECT gen_random_uuid(), "users"."id", defaults."name", defaults."name_key", defaults."kind"::"EntryCategory",
       defaults."color"::"CategoryColor", defaults."sort_order", CURRENT_TIMESTAMP
FROM "users"
CROSS JOIN (VALUES
    ('Fijo', 'fijo', 'FIXED', 'SKY', 0),
    ('Suscripción', 'suscripción', 'SUBSCRIPTION', 'VIOLET', 1),
    ('Otro', 'otro', 'OTHER', 'SLATE', 2)
) AS defaults ("name", "name_key", "kind", "color", "sort_order");

-- Cada fila existente de esos tipos queda en la categoría de su mismo tipo: los números no cambian.
UPDATE "month_entries" AS entry
SET "category_id" = category."id"
FROM "expense_categories" AS category
WHERE category."user_id" = entry."user_id"
  AND category."kind" = entry."category";
