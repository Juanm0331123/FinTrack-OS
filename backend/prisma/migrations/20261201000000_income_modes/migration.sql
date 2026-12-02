-- Fase 1: ingreso simple (neto) y pago quincenal.
-- Los meses existentes se calcularon con salario base, así que quedan en DETAILED; solo las
-- hojas creadas desde ahora nacen en NET (el servicio además hereda el modo del mes anterior).

-- CreateEnum
CREATE TYPE "IncomeMode" AS ENUM ('DETAILED', 'NET');

-- CreateEnum
CREATE TYPE "PayFrequency" AS ENUM ('MONTHLY', 'BIWEEKLY');

-- AlterTable
ALTER TABLE "month_sheets"
    ADD COLUMN "income_mode" "IncomeMode" NOT NULL DEFAULT 'DETAILED',
    ADD COLUMN "pay_frequency" "PayFrequency" NOT NULL DEFAULT 'MONTHLY',
    ADD COLUMN "net_pay_first" DECIMAL(14,2) NOT NULL DEFAULT 0,
    ADD COLUMN "net_pay_second" DECIMAL(14,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "month_sheets" ALTER COLUMN "income_mode" SET DEFAULT 'NET';
