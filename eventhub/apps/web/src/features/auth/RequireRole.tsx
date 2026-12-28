import type { ReactNode } from "react";
import type { User } from "@eventhub/contracts";
import { RequireAuth } from "./RequireAuth";
import { useAuth } from "./useAuth";

// Як і RequireAuth, даних не захищає: прибирає екран, яким однаково не скористатися.
export function RequireRole({ roles, children }: { roles: User["role"][]; children: ReactNode }) {
  return (
    <RequireAuth>
      <Allowed roles={roles}>{children}</Allowed>
    </RequireAuth>
  );
}

function Allowed({ roles, children }: { roles: User["role"][]; children: ReactNode }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) {
    return (
      <div className="state state--error" role="alert">
        <p>Доступ заборонено</p>
      </div>
    );
  }
  return children;
}
