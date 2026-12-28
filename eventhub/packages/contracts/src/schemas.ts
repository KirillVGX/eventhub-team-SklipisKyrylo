import { z } from "zod";

// UUID нашого домену — версії 7 (сортовані за часом).
// z.string().uuid() у Zod 3 їх відхиляє, тому перевіряємо форму, а не версію.
const uuidLike = z
  .string()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "Очікується ідентифікатор у форматі UUID",
  );

const email = z.string().trim().toLowerCase().email().max(254);

// верхня межа пароля — захист від відмови в обслуговуванні: Argon2 повільний
export const registerBody = z.object({ email, password: z.string().min(10).max(128) });
export type RegisterBody = z.infer<typeof registerBody>;

export const loginBody = z.object({ email, password: z.string().min(1).max(128) });
export type LoginBody = z.infer<typeof loginBody>;

export const createEventBody = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(2000).optional(),
  startsAt: z.string().datetime(),
  venueId: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i),
  minPriceCents: z.number().int().min(0),
  availableSeats: z.number().int().min(0),
});
export type CreateEventBody = z.infer<typeof createEventBody>;

// organizerId тут свідомо немає: зайве поле відкидається
export const updateEventBody = createEventBody
  .pick({ title: true, description: true, startsAt: true, minPriceCents: true })
  .partial();
export type UpdateEventBody = z.infer<typeof updateEventBody>;

export const changeRoleBody = z.object({ role: z.enum(["user", "organizer", "admin"]) });

export const listEventsQuery = z.object({
  city: z.string().trim().min(1).optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  q: z.string().trim().min(2).max(100).optional(),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type ListEventsQuery = z.infer<typeof listEventsQuery>;

export const userIdParam = z.object({
  userId: z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i),
});

export const eventIdParam = z.object({ eventId: uuidLike });
export type EventIdParam = z.infer<typeof eventIdParam>;

export const orderIdParam = z.object({ orderId: uuidLike });
export type OrderIdParam = z.infer<typeof orderIdParam>;

export const idempotencyKey = z.string().trim().min(8).max(200);

export const createOrderBody = z.object({
  eventId: uuidLike,
  seatIds: z
    .array(uuidLike)
    .min(1, "Оберіть хоча б одне місце")
    .max(10, "Не більше десяти місць за раз")
    .refine((ids) => new Set(ids).size === ids.length, { message: "Одне й те саме місце вказано двічі" }),
});
export type CreateOrderBody = z.infer<typeof createOrderBody>;
