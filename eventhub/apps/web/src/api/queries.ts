import type { Event, EventPage } from "@eventhub/contracts";
import { api } from "./client";
import type { CatalogFilters } from "./queryKeys";

export const PAGE_SIZE = 6;

export async function fetchEvents(filters: CatalogFilters, cursor?: string): Promise<EventPage> {
  const { data, error } = await api.GET("/events", {
    params: {
      query: {
        ...(filters.city ? { city: filters.city } : {}),
        ...(filters.from ? { from: filters.from } : {}),
        ...(filters.q ? { q: filters.q } : {}),
        ...(cursor ? { cursor } : {}),
        limit: PAGE_SIZE,
      },
    },
  });
  if (error) throw error; // openapi-fetch повертає помилку значенням
  return data;
}

export async function fetchEvent(eventId: string): Promise<Event> {
  const { data, error } = await api.GET("/events/{eventId}", { params: { path: { eventId } } });
  if (error) throw error;
  return data;
}

// Автентифікація поки заглушка: усі відвідувачі — один демонстраційний покупець.
const auth = { Authorization: "Bearer demo-user" };

export async function fetchFavorites(): Promise<string[]> {
  const { data, error } = await api.GET("/favorites", { headers: auth });
  if (error) throw error;
  return data.eventIds;
}

export async function setFavorite(eventId: string, favorite: boolean): Promise<void> {
  const options = { params: { path: { eventId } }, headers: auth };
  const { error } = favorite
    ? await api.PUT("/favorites/{eventId}", options)
    : await api.DELETE("/favorites/{eventId}", options);
  if (error) throw error;
}
