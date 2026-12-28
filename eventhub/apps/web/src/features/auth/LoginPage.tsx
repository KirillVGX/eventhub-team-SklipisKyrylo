import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { titleOf } from "../catalog/states";
import { oauthMessage } from "./oauthErrors";
import { useAuth } from "./useAuth";

export function LoginPage() {
  const { user, signIn } = useAuth();
  const location = useLocation();
  const oauthError = useSearchParams()[0].get("oauthError");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={(location.state as { from?: string } | null)?.from ?? "/me"} replace />;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await signIn(mode, { email: String(form.get("email")), password: String(form.get("password")) });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card auth" onSubmit={(e) => void submit(e)}>
      <h2>{mode === "login" ? "Вхід" : "Реєстрація"}</h2>
      <input name="email" type="email" placeholder="Пошта" autoComplete="email" required />
      <input
        name="password"
        type="password"
        placeholder={mode === "login" ? "Пароль" : "Пароль (від 10 символів)"}
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        minLength={mode === "register" ? 10 : 1}
        maxLength={128}
        required
      />
      {oauthError && <p role="alert">{oauthMessage(oauthError)}</p>}
      {error != null && <p role="alert">{titleOf(error)}</p>}
      <button disabled={busy}>{mode === "login" ? "Увійти" : "Зареєструватися"}</button>
      <button type="button" className="link" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "Немає облікового запису?" : "Уже є обліковий запис?"}
      </button>
      {/* посилання, а не fetch: браузер має перейти на сторінку Google і повернутися */}
      <a className="google" href="/api/auth/google">
        Увійти через Google
      </a>
    </form>
  );
}
