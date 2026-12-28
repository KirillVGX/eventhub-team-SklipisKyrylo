import { titleOf } from "../catalog/states";
import { useFavorite } from "./useFavorites";

export function FavoriteButton({ eventId }: { eventId: string }) {
  const { signedIn, isFavorite, toggle, error } = useFavorite(eventId);
  if (!signedIn) return null;

  return (
    <>
      <button className="star" aria-pressed={isFavorite} aria-label="В обране" onClick={toggle}>
        {isFavorite ? "★" : "☆"}
      </button>
      {error && (
        <span role="alert" className="star-error">
          {titleOf(error)}
        </span>
      )}
    </>
  );
}
