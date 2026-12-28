import { HttpException } from "@nestjs/common";
import type { Problem } from "@eventhub/contracts";
import {
  AuthenticationRequired,
  Forbidden,
  VenueNotFound,
  UserNotFound,
  OAuthNotConfigured,
  OAuthStateMismatch,
  OAuthEmailNotVerified,
  AccountExistsWithPassword,
  GoogleAlreadyLinked,
  EmailTaken,
  EventCancelled,
  EventNotFound,
  IdempotencyKeyReused,
  OrderStateConflict,
  SeatsUnavailable,
  TicketLimitExceeded,
  InvalidCredentials,
  InvalidCursor,
  InvalidRefreshToken,
  OrderNotFound,
  RequestValidationFailed,
  ValidationIssue,
} from "./domain-errors";

export type ProblemBody = Problem & { errors?: ValidationIssue[]; seatIds?: string[] };

/** Чиста функція: переклад помилки на мову HTTP. Тестується без сервера. */
export function toProblem(err: unknown): ProblemBody {
  if (err instanceof RequestValidationFailed) {
    return {
      type: "/errors/invalid-query",
      title: "Некоректний параметр запиту",
      status: 400,
      detail: err.issues.map((i) => `${i.field}: ${i.message}`).join("; "),
      errors: err.issues,
    };
  }
  if (err instanceof InvalidCursor) {
    return { type: "/errors/invalid-cursor", title: "Некоректний курсор", status: 400, detail: err.message };
  }
  if (err instanceof AuthenticationRequired) {
    return { type: "/errors/unauthorized", title: "Потрібна автентифікація", status: 401, detail: err.message };
  }
  if (err instanceof EmailTaken) {
    return { type: "/errors/email-taken", title: "Пошта вже зареєстрована", status: 409, detail: err.message };
  }
  if (err instanceof InvalidCredentials) {
    return { type: "/errors/invalid-credentials", title: "Невірна пошта або пароль", status: 401, detail: err.message };
  }
  if (err instanceof InvalidRefreshToken) {
    return { type: "/errors/invalid-refresh-token", title: "Сесію завершено", status: 401, detail: err.message };
  }
  if (err instanceof Forbidden) {
    return { type: "/errors/forbidden", title: "Доступ заборонено", status: 403, detail: err.message };
  }
  if (err instanceof VenueNotFound) {
    return { type: "/errors/venue-not-found", title: "Майданчик не знайдено", status: 422, detail: err.message };
  }
  if (err instanceof UserNotFound) {
    return { type: "/errors/not-found", title: "Користувача не знайдено", status: 404, detail: err.message };
  }
  if (err instanceof OAuthNotConfigured) {
    return { type: "/errors/oauth-not-configured", title: "Вхід через Google не налаштовано", status: 503, detail: err.message };
  }
  if (err instanceof OAuthStateMismatch) {
    return { type: "/errors/oauth-state-mismatch", title: "Сеанс входу недійсний", status: 400, detail: err.message };
  }
  if (err instanceof OAuthEmailNotVerified) {
    return { type: "/errors/oauth-email-not-verified", title: "Пошту не підтверджено", status: 403, detail: err.message };
  }
  if (err instanceof AccountExistsWithPassword) {
    return { type: "/errors/account-exists-with-password", title: "Пошта вже зареєстрована з паролем", status: 409, detail: err.message };
  }
  if (err instanceof GoogleAlreadyLinked) {
    return { type: "/errors/google-already-linked", title: "Google-акаунт уже зайнятий", status: 409, detail: err.message };
  }
  if (err instanceof SeatsUnavailable) {
    return { type: "/errors/seats-unavailable", title: "Місця вже зайняті", status: 409, detail: err.message, seatIds: err.seatIds };
  }
  if (err instanceof OrderStateConflict) {
    return { type: "/errors/order-state", title: "Замовлення вже не можна змінити", status: 409, detail: err.message };
  }
  if (err instanceof IdempotencyKeyReused) {
    return { type: "/errors/idempotency-key-reused", title: "Ключ ідемпотентності вже використано", status: 422, detail: err.message };
  }
  if (err instanceof TicketLimitExceeded) {
    return { type: "/errors/ticket-limit", title: "Перевищено ліміт квитків", status: 422, detail: err.message };
  }
  if (err instanceof EventNotFound) {
    return { type: "/errors/not-found", title: "Подію не знайдено", status: 404, detail: err.message };
  }
  if (err instanceof OrderNotFound) {
    return { type: "/errors/not-found", title: "Замовлення не знайдено", status: 404, detail: err.message };
  }
  if (err instanceof EventCancelled) {
    return { type: "/errors/event-cancelled", title: "Подію скасовано", status: 422, detail: err.message };
  }
  if (err instanceof HttpException) {
    const status = err.getStatus();
    return {
      type: status === 404 ? "/errors/not-found" : "about:blank",
      title: status === 404 ? "Ресурс не знайдено" : "Помилка запиту",
      status,
      detail: err.message,
    };
  }
  return { type: "about:blank", title: "Внутрішня помилка сервера", status: 500 };
}
