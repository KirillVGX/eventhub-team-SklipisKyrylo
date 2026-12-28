import { EventList } from "./EventList";
import { SearchField } from "./SearchField";
import { useCatalogFilters } from "./useCatalogFilters";

const CITIES = ["Вінниця", "Дніпро", "Житомир", "Київ", "Львів", "Одеса", "Харків"];

export function CatalogPage() {
  const { filters, setFilter, reset, isEmpty } = useCatalogFilters();

  return (
    <>
      <form className="filters" onSubmit={(e) => e.preventDefault()}>
        <select aria-label="Місто" value={filters.city ?? ""} onChange={(e) => setFilter("city", e.target.value)}>
          <option value="">Усі міста</option>
          {CITIES.map((city) => (
            <option key={city}>{city}</option>
          ))}
        </select>
        <input type="date" aria-label="Від дати" value={filters.from ?? ""} onChange={(e) => setFilter("from", e.target.value)} />
        <SearchField value={filters.q ?? ""} onChange={(q) => setFilter("q", q, { replace: true })} />
        {!isEmpty && (
          <button type="button" onClick={reset}>
            Скинути
          </button>
        )}
      </form>
      <EventList filters={filters} onReset={isEmpty ? undefined : reset} />
    </>
  );
}
