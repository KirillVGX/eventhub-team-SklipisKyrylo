import type { Event, VenueSummary } from "@eventhub/contracts";

const id = (n: string) => `018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8${n}`;
const venue = (n: string, name: string, city: string): VenueSummary => ({
  id: `018f2c1e-0000-7c3d-9e1f-2a5b6c7d8${n}`,
  name,
  city,
});

const philharmonic = venue("e00", "Філармонія", "Вінниця");
const basement = venue("e01", "Клуб «Підвал»", "Вінниця");
const opera = venue("e02", "Оперний театр", "Львів");
const terminal = venue("e03", "Морський вокзал", "Одеса");
const palace = venue("e04", "Палац «Україна»", "Київ");

const uah = (amount: number) => ({ amount, currency: "UAH" as const });

export const EVENTS: Event[] = [
  { id: id("e9f"), title: "Симфонічний вечір", description: "Програма з творів Лисенка та Дворжака", startsAt: "2026-10-12T19:00:00Z", venue: philharmonic, minPrice: uah(25000), availableSeats: 143 },
  { id: id("ea0"), title: "Джазовий квартет", startsAt: "2026-10-19T20:00:00Z", venue: basement, minPrice: uah(18000), availableSeats: 12 },
  { id: id("ea1"), title: "Оперна прем'єра", startsAt: "2026-10-19T20:00:00Z", venue: opera, minPrice: uah(42000), availableSeats: 57 },
  { id: id("ea2"), title: "Фестиваль біля моря", startsAt: "2026-10-25T17:00:00Z", venue: terminal, minPrice: uah(35000), availableSeats: 500 },
  { id: id("ea3"), title: "Рок-концерт", startsAt: "2026-11-02T18:30:00Z", venue: palace, minPrice: uah(60000), availableSeats: 820 },
  { id: id("ea4"), title: "Камерний хор", startsAt: "2026-11-09T18:00:00Z", venue: opera, minPrice: uah(20000), availableSeats: 96 },
  { id: id("ea5"), title: "Стендап-вечір", startsAt: "2026-11-15T19:00:00Z", venue: basement, minPrice: uah(30000), availableSeats: 0 },
];

/** Події, скасовані організатором: замовити квитки на них не можна. */
export const CANCELLED_EVENT_IDS = new Set<string>([id("ea5")]);
