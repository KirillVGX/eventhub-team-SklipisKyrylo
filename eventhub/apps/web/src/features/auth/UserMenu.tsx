import { Link } from "react-router-dom";
import { useAuth } from "./useAuth";

export function UserMenu() {
  const { user, isPending, signOut } = useAuth();
  if (isPending) return null;

  return (
    <nav className="user-menu">
      {user ? (
        <>
          {user.role !== "user" && <Link to="/organizer">Кабінет організатора</Link>}
          <Link to="/orders">Мої замовлення</Link>
          <Link to="/me">{user.email}</Link>
          <button onClick={() => void signOut()}>Вийти</button>
        </>
      ) : (
        <Link to="/login">Увійти</Link>
      )}
    </nav>
  );
}
