import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchFavorites, setFavorite } from "../../api/queries";
import { favoriteKeys } from "../../api/queryKeys";
import { useAuth } from "../auth/useAuth";

export function useFavorite(eventId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  // обране є лише в того, хто увійшов
  const { data = [] } = useQuery({ queryKey: favoriteKeys.all, queryFn: fetchFavorites, enabled: !!user });
  const isFavorite = data.includes(eventId);

  const mutation = useMutation({
    mutationFn: (next: boolean) => setFavorite(eventId, next),
    // оптимістично: зірочка змінюється до відповіді сервера
    onMutate: async (next) => {
      await queryClient.cancelQueries({ queryKey: favoriteKeys.all });
      const previous = queryClient.getQueryData<string[]>(favoriteKeys.all) ?? [];
      queryClient.setQueryData<string[]>(favoriteKeys.all, (ids = []) =>
        next ? [...ids, eventId] : ids.filter((id) => id !== eventId),
      );
      return { previous };
    },
    // відкат до знімка, якщо сервер відповів помилкою
    onError: (_error, _next, context) => {
      if (context) queryClient.setQueryData(favoriteKeys.all, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: favoriteKeys.all }),
  });

  return { signedIn: !!user, isFavorite, toggle: () => mutation.mutate(!isFavorite), error: mutation.error };
}
