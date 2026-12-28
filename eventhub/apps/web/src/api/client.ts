import createClient from "openapi-fetch";
import type { paths, User } from "@eventhub/contracts";

const BASE_URL = import.meta.env.VITE_API_URL;

// Access-токен живе лише в пам'яті модуля (див. ADR-005).
let accessToken: string | null = null;
export function setAccessToken(token: string | null) {
  accessToken = token;
}

let refreshInFlight: Promise<boolean> | null = null;

/** Одне оновлення на всіх: паралельні 401 не повинні обміняти той самий токен двічі. */
export function refreshAccessToken(): Promise<boolean> {
  refreshInFlight ??= (async () => {
    try {
      // lock серіалізує оновлення між вкладками: друга вкладка піде вже з новим cookie
      return await navigator.locks.request("auth-refresh", async () => {
        const res = await fetch(`${BASE_URL}/auth/refresh`, { method: "POST", credentials: "include" });
        if (!res.ok) {
          setAccessToken(null);
          return false;
        }
        setAccessToken(((await res.json()) as { accessToken: string; user: User }).accessToken);
        return true;
      });
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

function withToken(request: Request): Request {
  if (accessToken) request.headers.set("Authorization", `Bearer ${accessToken}`);
  return request;
}

// 401 на цих маршрутах означає не протермінований access-токен, тому їх не повторюємо
const NO_RETRY = /\/auth\/(login|register|refresh|logout)$/;

async function authFetch(input: Request): Promise<Response> {
  const retry = input.clone(); // тіло можна прочитати лише раз
  const response = await fetch(withToken(input));
  if (response.status !== 401 || NO_RETRY.test(new URL(input.url).pathname)) return response;
  if (!(await refreshAccessToken())) return response;
  return fetch(withToken(retry));
}

export const api = createClient<paths>({ baseUrl: BASE_URL, fetch: authFetch });
