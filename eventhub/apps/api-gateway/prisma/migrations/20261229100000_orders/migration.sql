-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "OrderStatus" ADD VALUE 'EXPIRED';
ALTER TYPE "OrderStatus" ADD VALUE 'REFUNDED';

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_eventId_fkey";

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_userId_fkey";

-- DropForeignKey
ALTER TABLE "OrderSeat" DROP CONSTRAINT "OrderSeat_orderId_fkey";

-- DropForeignKey
ALTER TABLE "OrderSeat" DROP CONSTRAINT "OrderSeat_seatId_fkey";

-- DropIndex
DROP INDEX "Order_userId_idx";

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "currency" CHAR(3) NOT NULL DEFAULT 'UAH',
ADD COLUMN     "holdExpiresAt" TIMESTAMPTZ(3),
ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "totalCents" INTEGER,
ADD COLUMN     "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "Seat" ADD COLUMN     "holdExpiresAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "OrderItem" (
    "id" UUID NOT NULL,
    "orderId" UUID NOT NULL,
    "seatId" UUID NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "releasedAt" TIMESTAMPTZ(3),

    CONSTRAINT "OrderItem_pkey" PRIMARY KEY ("id")
);

-- Перенесення даних зі старої таблиці
INSERT INTO "OrderItem" ("id","orderId","seatId","priceCents","releasedAt")
SELECT gen_random_uuid(), os."orderId", os."seatId", os."priceCents",
       CASE WHEN o."status" = 'CANCELLED' THEN CURRENT_TIMESTAMP END
FROM "OrderSeat" os JOIN "Order" o ON o."id" = os."orderId";

UPDATE "Order" o SET
  "totalCents" = COALESCE((SELECT sum(i."priceCents") FROM "OrderItem" i WHERE i."orderId" = o."id"), 0),
  "holdExpiresAt" = o."createdAt" + interval '15 minutes';

ALTER TABLE "Order" ALTER COLUMN "totalCents" SET NOT NULL,
ALTER COLUMN "holdExpiresAt" SET NOT NULL;

DROP TABLE "OrderSeat";

-- Одне місце — не більше одного дійсного замовлення (остання лінія оборони).
-- Частковий індекс: скасоване замовлення зберігає позиції, але місце можна продати знову.
CREATE UNIQUE INDEX "OrderItem_seatId_key" ON "OrderItem"("seatId") WHERE "releasedAt" IS NULL;

-- CreateIndex
CREATE INDEX "OrderItem_orderId_idx" ON "OrderItem"("orderId");

-- CreateIndex
CREATE INDEX "Order_status_holdExpiresAt_idx" ON "Order"("status", "holdExpiresAt");

-- CreateIndex
CREATE INDEX "Order_userId_createdAt_idx" ON "Order"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Order_userId_idempotencyKey_key" ON "Order"("userId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "Seat_status_holdExpiresAt_idx" ON "Seat"("status", "holdExpiresAt");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderItem" ADD CONSTRAINT "OrderItem_seatId_fkey" FOREIGN KEY ("seatId") REFERENCES "Seat"("id") ON DELETE CASCADE ON UPDATE CASCADE;

