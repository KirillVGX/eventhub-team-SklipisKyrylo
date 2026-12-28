import { Route, Routes } from "react-router-dom";
import { CatalogPage } from "./features/catalog/CatalogPage";
import { EventPage } from "./features/event/EventPage";

export function App() {
  return (
    <main className="page">
      <header className="page__header">
        <h1>EventHub</h1>
        <p className="page__subtitle">Квитки на події</p>
      </header>

      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/events/:eventId" element={<EventPage />} />
      </Routes>
    </main>
  );
}
