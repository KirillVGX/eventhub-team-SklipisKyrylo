import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { EventListSkeleton } from "../catalog/states";
import { useAuth } from "./useAuth";

// Даних це не захищає — лише прибирає зайвий екран. Перевіряє доступ сервер.
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isPending } = useAuth();
  const location = useLocation();
  if (isPending) return <EventListSkeleton />;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return children;
}
