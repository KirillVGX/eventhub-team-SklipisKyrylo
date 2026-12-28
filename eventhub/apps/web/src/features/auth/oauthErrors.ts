const MESSAGES: Record<string, string> = {
  "oauth-not-configured": "Вхід через Google не налаштовано",
  "oauth-state-mismatch": "Вхід через Google скасовано або сеанс недійсний",
  "oauth-email-not-verified": "Google не підтвердив вашу пошту",
  "account-exists-with-password": "Ця пошта вже зареєстрована з паролем. Увійдіть паролем і прив'яжіть Google у кабінеті",
  "google-already-linked": "Цей Google-акаунт прив'язаний до іншого користувача",
};

export const oauthMessage = (code: string) => MESSAGES[code] ?? "Не вдалося увійти через Google";
