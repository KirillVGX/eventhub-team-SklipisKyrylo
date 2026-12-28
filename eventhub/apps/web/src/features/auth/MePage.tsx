import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../api/client";
import { titleOf } from "../catalog/states";
import { oauthMessage } from "./oauthErrors";
import { useAuth } from "./useAuth";

export function MePage() {
  const { user, signOut } = useAuth();
  const [params] = useSearchParams();
  const [error, setError] = useState<unknown>(null);
  if (!user) return null;
  const oauthError = params.get("oauthError");

  async function linkGoogle() {
    const { data, error } = await api.POST("/auth/google/link");
    if (error) setError(error);
    else window.location.assign(data.url);
  }

  return (
    <article className="card">
      <h2>Кабінет</h2>
      <p>Пошта: {user.email}</p>
      <p>Роль: {user.role}</p>
      {params.get("linked") && <p>Google-акаунт прив'язано</p>}
      {oauthError && <p role="alert">{oauthMessage(oauthError)}</p>}
      {error != null && <p role="alert">{titleOf(error)}</p>}
      <button onClick={() => void linkGoogle()}>Прив'язати Google</button>{" "}
      <button onClick={() => void signOut(true)}>Вийти з усіх пристроїв</button>
    </article>
  );
}
