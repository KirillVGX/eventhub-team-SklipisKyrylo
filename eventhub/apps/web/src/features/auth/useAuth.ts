import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AuthResponse, User } from "@eventhub/contracts";
import { api, setAccessToken } from "../../api/client";
import { authKeys, favoriteKeys, orderKeys } from "../../api/queryKeys";

// після F5 токена немає: запит дістане 401, а клієнт мовчки оновить його через cookie
async function fetchMe(): Promise<User | null> {
  const { data, error, response } = await api.GET("/auth/me");
  if (response.status === 401) return null;
  if (error) throw error;
  return data;
}

export function useAuth() {
  const queryClient = useQueryClient();
  const { data: user = null, isPending } = useQuery({ queryKey: authKeys.me, queryFn: fetchMe });

  function start(session: AuthResponse) {
    setAccessToken(session.accessToken);
    queryClient.removeQueries({ queryKey: favoriteKeys.all });
    queryClient.removeQueries({ queryKey: orderKeys.all });
    queryClient.setQueryData(authKeys.me, session.user);
  }

  function end() {
    setAccessToken(null);
    queryClient.setQueryData(authKeys.me, null);
    queryClient.removeQueries({ queryKey: favoriteKeys.all });
    queryClient.removeQueries({ queryKey: orderKeys.all });
  }

  return {
    user,
    isPending,
    async signIn(mode: "login" | "register", body: { email: string; password: string }) {
      const { data, error } = await api.POST(mode === "login" ? "/auth/login" : "/auth/register", { body });
      if (error) throw error;
      start(data);
    },
    async signOut(everywhere = false) {
      const { error } = await api.POST(everywhere ? "/auth/logout-all" : "/auth/logout");
      if (error) throw error;
      end();
    },
  };
}
