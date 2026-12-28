import { config as loadDotenv } from "dotenv";
import { z } from "zod";

// Виконується під час імпорту, тобто раніше, ніж Nest піднімає модулі.
loadDotenv();

const envSchema = z.object({
  DATABASE_URL: z.string().url(), // без значення за замовчуванням
  PRISMA_LOG: z.enum(["query", "off"]).default("off"),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  WEB_ORIGIN: z.string().url().default("http://localhost:5173"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error"]).default("info"),
});

export const env = envSchema.parse(process.env);
