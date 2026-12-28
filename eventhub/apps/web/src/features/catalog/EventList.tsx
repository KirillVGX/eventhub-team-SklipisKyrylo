import { useInfiniteQuery } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import { fetchEvents } from "../../api/queries";
import { eventKeys, type CatalogFilters } from "../../api/queryKeys";
import { FavoriteButton } from "../favorites/FavoriteButton";
import { EmptyState, ErrorState, EventListSkeleton } from "./states";

export function EventList({ filters, onReset }: { filters: CatalogFilters; onReset?: () => void }) {
  const { search } = useLocation();
  const { data, isPending, isError, error, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: eventKeys.list(filters),
      queryFn: ({ pageParam }) => fetchEvents(filters, pageParam),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    });

  // чотири стани: завантаження, помилка, порожньо, дані
  if (isPending) return <EventListSkeleton />;
  if (isError && !data) return <ErrorState error={error} onRetry={() => void refetch()} />;

  const events = data.pages.flatMap((page) => page.items);
  if (events.length === 0) return <EmptyState onReset={onReset} />;

  return (
    <>
      <ul className="event-list">
        {events.map((e) => (
          <li key={e.id}>
            <Link to={`/events/${e.id}`} state={{ search }}>
              <strong>{e.title}</strong>
            </Link>{" "}
            — {e.venue.city}, {new Date(e.startsAt).toLocaleString("uk-UA")}
            {" · від "}
            {(e.minPrice.amount / 100).toFixed(2)} грн
            <FavoriteButton eventId={e.id} />
          </li>
        ))}
      </ul>
      {hasNextPage && (
        <button className="more" disabled={isFetchingNextPage} onClick={() => void fetchNextPage()}>
          {isFetchingNextPage ? "Завантаження…" : "Показати ще"}
        </button>
      )}
    </>
  );
}
