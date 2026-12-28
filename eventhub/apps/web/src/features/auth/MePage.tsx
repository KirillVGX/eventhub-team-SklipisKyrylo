import { useAuth } from "./useAuth";

export function MePage() {
  const { user, signOut } = useAuth();
  if (!user) return null;

  return (
    <article className="card">
      <h2>Кабінет</h2>
      <p>Пошта: {user.email}</p>
      <p>Роль: {user.role}</p>
      <button onClick={() => void signOut(true)}>Вийти з усіх пристроїв</button>
    </article>
  );
}
