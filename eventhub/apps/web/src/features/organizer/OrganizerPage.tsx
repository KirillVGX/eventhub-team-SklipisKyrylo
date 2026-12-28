import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { fetchOwnEvents } from "../../api/organizer";
import { organizerKeys } from "../../api/queryKeys";
import { ErrorState, EventListSkeleton } from "../catalog/states";

export function OrganizerPage() {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: organizerKeys.all,
    queryFn: fetchOwnEvents,
  });
  if (isPending) return <EventListSkeleton />;
  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;

  return (
    <>
      <h2>Мої події ({data.length})</h2>
      <ul className="event-list">
        {data.map((e) => (
          <li key={e.id}>
            <strong>{e.title}</strong> — {e.venue.city}, {new Date(e.startsAt).toLocaleString("uk-UA")} ·{" "}
            <Link to={`/organizer/events/${e.id}`}>Редагувати</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
