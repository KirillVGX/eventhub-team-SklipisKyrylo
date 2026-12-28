// П'ятдесят покупців одночасно купують одне й те саме місце.
// Запуск: db:seed, бекенд на :3000, потім race:test.
import "dotenv/config";
import { JwtService } from "@nestjs/jwt";
import { PrismaClient } from "@prisma/client";

const API = process.env.API_URL ?? "http://127.0.0.1:3000";
const CONCURRENCY = 50;
const EVENT = "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8e9f";
const SEAT = "018f2c1e-5ea7-7c3d-9e1f-000000000000"; // A-1

const prisma = new PrismaClient();
const jwt = new JwtService();

async function main(): Promise<void> {
  // кожен потік — окремий покупець, інакше блокування рядка покупця вишикувало б їх у чергу
  const tokens: string[] = [];
  for (let i = 0; i < CONCURRENCY; i++) {
    const email = `race${i}@example.com`;
    const user = await prisma.user.upsert({ where: { email }, update: {}, create: { email } });
    tokens.push(await jwt.signAsync({ sub: user.id, role: user.role }, { secret: process.env.JWT_ACCESS_SECRET, expiresIn: 300 }));
  }

  const seat = await prisma.seat.findUniqueOrThrow({ where: { id: SEAT } });
  if (seat.status !== "FREE") throw new Error("Місце вже зайняте: спершу виконайте db:seed");
  console.log(`Подія: ${EVENT}\nМісце: ${seat.rowLabel}-${seat.number} (${SEAT})\nПотоків: ${CONCURRENCY}`);

  const body = JSON.stringify({ eventId: EVENT, seatIds: [SEAT] });
  const started = Date.now();
  // спершу всі обіцянки, потім очікування: інакше запити йшли б по черзі
  const statuses = await Promise.all(
    tokens.map((token) =>
      fetch(`${API}/orders`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body,
      })
        .then((r) => r.status)
        .catch(() => 0),
    ),
  );
  const elapsed = Date.now() - started;

  const byStatus = statuses.reduce((m, s) => m.set(s, (m.get(s) ?? 0) + 1), new Map<number, number>());
  console.log("Розподіл кодів відповіді:");
  for (const [status, count] of [...byStatus].sort()) console.log(`  ${status}: ${count}`);
  console.log(`Час: ${elapsed} мс`);

  const after = await prisma.seat.findUniqueOrThrow({ where: { id: SEAT } });
  const items = await prisma.orderItem.count({ where: { seatId: SEAT, releasedAt: null } });
  const event = await prisma.event.findUniqueOrThrow({ where: { id: EVENT } });
  const actualFree = await prisma.seat.count({ where: { eventId: EVENT, status: "FREE" } });
  console.log(`У базі: статус ${after.status}, позицій на місце ${items}, availableSeats ${event.availableSeats}, вільних місць ${actualFree}`);

  const checks: [string, boolean][] = [
    ["рівно одне 201 Created", byStatus.get(201) === 1],
    ["решта – 409 Conflict", byStatus.get(409) === CONCURRENCY - 1],
    ["жодної помилки 5xx", !statuses.some((s) => s >= 500 || s === 0)],
    ["місце у стані HELD", after.status === "HELD"],
    ["місце в одному замовленні", items === 1],
    ["лічильник збігається з фактом", event.availableSeats === actualFree],
  ];
  for (const [name, ok] of checks) console.log(`${ok ? "✔" : "✘"} ${name}`);
  if (checks.some(([, ok]) => !ok)) process.exitCode = 1;
}

main().finally(() => prisma.$disconnect());
