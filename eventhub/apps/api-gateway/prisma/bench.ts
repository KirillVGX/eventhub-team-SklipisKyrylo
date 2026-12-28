import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const VENUE_ID = "018f2c1e-bbbb-7c3d-9e1f-000000000000";
const TOTAL = 100_000;

async function clean(): Promise<void> {
  const { count } = await prisma.event.deleteMany({ where: { venueId: VENUE_ID } });
  await prisma.venue.deleteMany({ where: { id: VENUE_ID } });
  console.log(`Видалено тестових подій: ${count}`);
}

async function fill(): Promise<void> {
  const started = Date.now();
  const { id: organizerId } = await prisma.user.findFirstOrThrow({ where: { role: "ADMIN" } });
  const venue = { id: VENUE_ID, name: "Bench", city: "Bench" };
  await prisma.venue.upsert({ where: { id: VENUE_ID }, update: venue, create: venue });
  const base = Date.parse("2027-01-01T00:00:00Z");
  for (let done = 0; done < TOTAL; done += 5000) {
    await prisma.event.createMany({
      data: Array.from({ length: 5000 }, (_, i) => ({
        title: `bench-${done + i}`,
        startsAt: new Date(base + Math.floor(Math.random() * 365 * 86_400_000)),
        minPriceCents: 10000,
        venueId: VENUE_ID,
        organizerId,
      })),
    });
  }
  await prisma.$executeRawUnsafe('ANALYZE "Event"');
  console.log(`Створено ${TOTAL} з ${TOTAL}`);
  console.log(`Готово за ${((Date.now() - started) / 1000).toFixed(1)} с`);
}

(process.argv.includes("--clean") ? clean() : fill()).finally(() => prisma.$disconnect());
