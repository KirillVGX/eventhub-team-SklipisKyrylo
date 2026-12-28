import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { fetchEvent } from "../../api/queries";
import { eventKeys } from "../../api/queryKeys";
import { ErrorState, EventListSkeleton } from "../catalog/states";
import { FavoriteButton } from "../favorites/FavoriteButton";
import { BuySeats } from "../orders/BuySeats";

export function EventPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { search?: string } | null)?.search;

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: eventKeys.detail(eventId ?? ""),
    queryFn: () => fetchEvent(eventId!),
    enabled: Boolean(eventId),
  });

  return (
    <>
      <p>
        {from === undefined ? (
          <Link to="/">← До каталогу</Link>
        ) : (
          <button onClick={() => navigate(-1)}>← До каталогу</button>
        )}
      </p>
      {isPending ? (
        <EventListSkeleton />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <>
        <article className="card">
          <h2>
            {data.title} <FavoriteButton eventId={data.id} />
          </h2>
          <p>
            {data.venue.name}, {data.venue.city} · {new Date(data.startsAt).toLocaleString("uk-UA")}
          </p>
          {data.description && <p>{data.description}</p>}
          <p>
            Квитки від {(data.minPrice.amount / 100).toFixed(2)} грн · вільних місць: {data.availableSeats}
          </p>
        </article>
        <BuySeats key={data.id} eventId={data.id} />
        </>
      )}
    </>
  );
}
