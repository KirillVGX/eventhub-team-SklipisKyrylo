import type { Problem } from "@eventhub/contracts";

export function titleOf(error: unknown): string {
  if (typeof error === "object" && error !== null && "title" in error) {
    return String((error as Problem).title);
  }
  return "Не вдалося завантажити дані";
}

export function EventListSkeleton() {
  return (
    <ul className="event-list" aria-busy="true" aria-label="Завантаження">
      {[1, 2, 3].map((i) => (
        <li key={i} className="skeleton">
          <span />
          <span />
        </li>
      ))}
    </ul>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="state state--error" role="alert">
      <p>{titleOf(error)}</p>
      <button onClick={onRetry}>Спробувати ще</button>
    </div>
  );
}

export function EmptyState({ onReset }: { onReset?: () => void }) {
  return (
    <div className="state">
      <p>{onReset ? "За цими фільтрами подій немає." : "Подій поки немає."}</p>
      {onReset && <button onClick={onReset}>Скинути фільтри</button>}
    </div>
  );
}
