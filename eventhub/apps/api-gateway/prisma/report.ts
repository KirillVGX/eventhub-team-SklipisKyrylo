// Звіт організатора одним запитом: продані місця та виручка за кожною подією.
import "dotenv/config";
import { Prisma, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const report = Prisma.sql`
  SELECT e."title",
         count(os."seatId")::int             AS sold,
         coalesce(sum(os."priceCents"), 0)::int AS revenue_cents
  FROM "Event" e
  LEFT JOIN "Order" o      ON o."eventId" = e."id" AND o."status" = 'PAID'
  LEFT JOIN "OrderSeat" os ON os."orderId" = o."id"
  GROUP BY e."id"
  ORDER BY revenue_cents DESC, e."title"`;

async function main(): Promise<void> {
  console.table(await prisma.$queryRaw(report));
  const plan = await prisma.$queryRaw<{ "QUERY PLAN": string }[]>(Prisma.sql`EXPLAIN ANALYZE ${report}`);
  console.log(plan.map((row) => row["QUERY PLAN"]).join("\n"));
}

main().finally(() => prisma.$disconnect());
