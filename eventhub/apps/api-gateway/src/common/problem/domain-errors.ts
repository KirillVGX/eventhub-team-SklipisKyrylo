export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export interface ValidationIssue {
  field: string;
  code: string;
  message: string;
}

export class RequestValidationFailed extends DomainError {
  constructor(readonly issues: ValidationIssue[]) {
    super("Запит не пройшов перевірку");
  }
}

export class InvalidCursor extends DomainError {
  constructor(readonly cursor: string) {
    super("Курсор пошкоджений або виданий не цим API");
  }
}

export class EventNotFound extends DomainError {
  constructor(readonly eventId: string) {
    super(`Подію ${eventId} не знайдено`);
  }
}

export class AuthenticationRequired extends DomainError {
  constructor() {
    super("Не вказано, хто робить запит");
  }
}

export class OrderNotFound extends DomainError {
  constructor(readonly orderId: string) {
    super(`Замовлення ${orderId} не знайдено`);
  }
}

export class EventCancelled extends DomainError {
  constructor(readonly eventId: string) {
    super(`Подію ${eventId} скасовано організатором`);
  }
}

export class EmailTaken extends DomainError {
  constructor() {
    super("Користувач із такою поштою вже є");
  }
}

// одна помилка і для невідомої пошти, і для невірного пароля
export class InvalidCredentials extends DomainError {
  constructor() {
    super("Перевірте пошту та пароль");
  }
}

export class InvalidRefreshToken extends DomainError {
  constructor() {
    super("Увійдіть знову");
  }
}

export class Forbidden extends DomainError {
  constructor() {
    super("Недостатньо прав");
  }
}

export class VenueNotFound extends DomainError {
  constructor(readonly venueId: string) {
    super("Майданчик з таким ідентифікатором не існує");
  }
}

export class UserNotFound extends DomainError {
  constructor(readonly userId: string) {
    super("Користувача не знайдено");
  }
}

export class OAuthNotConfigured extends DomainError {
  constructor() {
    super("Вхід через Google не налаштовано");
  }
}

export class OAuthStateMismatch extends DomainError {
  constructor() {
    super("Сеанс входу недійсний");
  }
}

export class OAuthEmailNotVerified extends DomainError {
  constructor() {
    super("Google не підтвердив пошту");
  }
}

export class AccountExistsWithPassword extends DomainError {
  constructor() {
    super("Ця пошта вже зареєстрована з паролем");
  }
}

export class GoogleAlreadyLinked extends DomainError {
  constructor() {
    super("Цей Google-акаунт прив'язаний до іншого користувача");
  }
}

export class SeatsUnavailable extends DomainError {
  constructor(readonly seatIds: string[]) {
    super("Хтось випередив вас: ці місця вже зайняті");
  }
}

export class OrderStateConflict extends DomainError {
  constructor(readonly current: string) {
    super(`Замовлення вже не очікує оплати (стан ${current})`);
  }
}

export class IdempotencyKeyReused extends DomainError {
  constructor() {
    super("Цей ключ ідемпотентності вже використано з іншим запитом");
  }
}

export class TicketLimitExceeded extends DomainError {
  constructor(readonly limit: number) {
    super(`Не більше ${limit} квитків на одну подію для одного покупця`);
  }
}
