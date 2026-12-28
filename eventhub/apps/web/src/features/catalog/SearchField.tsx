import { useEffect, useRef, useState } from "react";

const DELAY = 400;

/**
 * Затримка стоїть перед оновленням ключа (URL), а не всередині queryFn:
 * інакше кожна літера створювала б новий ключ і новий запис кеша, а чекав би
 * вже сам запит.
 */
export function SearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<number | undefined>(undefined);

  // таймер має викликати найсвіжіший onChange, інакше затре щойно змінене місто
  const latest = useRef(onChange);
  latest.current = onChange;

  useEffect(() => {
    window.clearTimeout(timer.current);
    setDraft(value);
  }, [value]);

  return (
    <input
      type="search"
      aria-label="Пошук за назвою"
      placeholder="Пошук за назвою (від 2 літер)"
      value={draft}
      onChange={(e) => {
        const next = e.target.value;
        setDraft(next);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
          const trimmed = next.trim();
          latest.current(trimmed.length >= 2 ? trimmed : "");
        }, DELAY);
      }}
    />
  );
}
