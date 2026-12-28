import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import argon2 from "argon2";

const prisma = new PrismaClient();

const ev = (n: string) => `018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8${n}`;
const vn = (n: string) => `018f2c1e-0000-7c3d-9e1f-2a5b6c7d8${n}`;
// детерміновані ідентифікатори місць: номер події та номер місця
const seatId = (event: number, seat: number) =>
  `018f2c1e-5ea7-7c3d-9e1f-${event.toString(16).padStart(2, "0")}${seat.toString(16).padStart(10, "0")}`;

const VENUES = [
  { id: vn("e00"), name: "Філармонія", city: "Вінниця" },
  { id: vn("e01"), name: "Клуб «Підвал»", city: "Вінниця" },
  { id: vn("e02"), name: "Оперний театр", city: "Львів" },
  { id: vn("e03"), name: "Морський вокзал", city: "Одеса" },
  { id: vn("e04"), name: "Палац «Україна»", city: "Київ" },
  { id: vn("e05"), name: "Театр імені Франка", city: "Київ" },
  { id: vn("e06"), name: "Зелений театр", city: "Одеса" },
  { id: vn("e07"), name: "Арт-завод", city: "Харків" },
  { id: vn("e08"), name: "Будинок культури", city: "Дніпро" },
];

// [id, назва, початок, майданчик, ціна в копійках]
const EVENTS: [string, string, string, string, number][] = [
  [ev("e9f"), "Симфонічний вечір", "2026-10-12T19:00:00Z", vn("e00"), 25000],
  [ev("ea0"), "Джазовий квартет", "2026-10-19T20:00:00Z", vn("e01"), 18000],
  [ev("ea1"), "Оперна прем'єра", "2026-10-19T20:00:00Z", vn("e02"), 42000],
  [ev("ea2"), "Фестиваль біля моря", "2026-10-25T17:00:00Z", vn("e03"), 35000],
  [ev("ea3"), "Рок-концерт", "2026-11-02T18:30:00Z", vn("e04"), 60000],
  [ev("ea4"), "Камерний хор", "2026-11-09T18:00:00Z", vn("e02"), 20000],
  [ev("ea5"), "Стендап-вечір", "2026-11-15T19:00:00Z", vn("e01"), 30000],
  [ev("ea6"), "Вистава «Тіні забутих предків»", "2026-11-21T18:00:00Z", vn("e05"), 28000],
  [ev("ea7"), "Ніч електронної музики", "2026-11-28T21:00:00Z", vn("e07"), 32000],
  [ev("ea8"), "Різдвяний концерт", "2026-12-25T17:00:00Z", vn("e08"), 22000],
];

const FESTIVAL = ev("ea2"); // без нумерованих місць
const CANCELLED = ev("ea5");
const SEATS_PER_EVENT = 89;

// демонстраційні облікові записи лише для локальної бази
const DEMO_PASSWORD = "eventhub-demo-2026";
const uid = (n: number) => `018f2c1e-0e00-7c3d-9e1f-00000000000${n}`;
const DEMO_USERS = [
  { id: uid(1), email: "student@example.com", role: "USER" as const },
  { id: uid(3), email: "organizer@example.com", role: "ORGANIZER" as const },
  { id: uid(4), email: "organizer2@example.com", role: "ORGANIZER" as const },
  { id: uid(5), email: "admin@example.com", role: "ADMIN" as const },
];

async function main(): Promise<void> {
  for (const u of DEMO_USERS) {
    // сіль випадкова: однаковий пароль дає різні хеші
    const passwordHash = await argon2.hash(DEMO_PASSWORD, { type: argon2.argon2id, memoryCost: 65536, timeCost: 3 });
    await prisma.user.upsert({ where: { email: u.email }, update: { passwordHash, role: u.role }, create: { ...u, passwordHash } });
  }

  // користувачі створюються раніше за події: події посилаються на організатора
  const byEmail = async (email: string) => (await prisma.user.findUniqueOrThrow({ where: { email } })).id;
  const organizers = [await byEmail("organizer@example.com"), await byEmail("organizer2@example.com")];
  const buyer = await byEmail("admin@example.com"); // студент лишається без квитків: діє ліміт

  for (const v of VENUES) {
    await prisma.venue.upsert({ where: { id: v.id }, update: v, create: v });
  }

  // спершу замовлення, потім місця
  const removedOrders = await prisma.order.deleteMany({});
  await prisma.seat.deleteMany();

  for (const [index, [id, title, startsAt, venueId, price]] of EVENTS.entries()) {
    const data = {
      id,
      title,
      startsAt: new Date(startsAt),
      venueId,
      organizerId: organizers[index < 5 ? 0 : 1]!,
      minPriceCents: price,
      availableSeats: id === FESTIVAL ? 500 : SEATS_PER_EVENT,
      cancelledAt: id === CANCELLED ? new Date("2026-10-01T00:00:00Z") : null,
      description: index === 0 ? "Програма з творів Лисенка та Дворжака" : null,
    };
    await prisma.event.upsert({ where: { id }, update: data, create: data });

    if (id === FESTIVAL) continue;
    await prisma.seat.createMany({
      data: Array.from({ length: SEATS_PER_EVENT }, (_, i) => ({
        id: seatId(index, i),
        eventId: id,
        rowLabel: String.fromCharCode(65 + Math.floor(i / 10)),
        number: (i % 10) + 1,
        priceCents: i < 20 ? price + 10000 : price,
      })),
    });
  }

  // кілька оплачених замовлень, щоб звіт організатора мав дані
  for (const [index, count] of [[0, 5], [1, 3], [4, 8]] as const) {
    const [eventId, , , , price] = EVENTS[index]!;
    const ids = Array.from({ length: count }, (_, i) => seatId(index, 80 + i));
    await prisma.order.create({
      data: {
        userId: buyer,
        eventId,
        status: "PAID",
        totalCents: price * ids.length,
        holdExpiresAt: new Date(),
        items: { create: ids.map((id) => ({ seatId: id, priceCents: price })) },
      },
    });
    await prisma.seat.updateMany({ where: { id: { in: ids } }, data: { status: "SOLD" } });
    await prisma.event.update({ where: { id: eventId }, data: { availableSeats: { decrement: count } } });
  }

  console.log(
    `Створено ${await prisma.venue.count()} майданчиків, ${await prisma.event.count()} подій, ${await prisma.seat.count()} місць, ${await prisma.user.count()} користувачі, видалено замовлень: ${removedOrders.count}`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
