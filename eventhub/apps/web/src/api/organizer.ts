import type { Event } from "@eventhub/contracts";
import { api } from "./client";

export async function fetchOwnEvents(): Promise<Event[]> {
  const { data, error } = await api.GET("/organizer/events");
  if (error) throw error;
  return data.items;
}

export async function fetchOwnEvent(eventId: string): Promise<Event> {
  const { data, error } = await api.GET("/organizer/events/{eventId}", { params: { path: { eventId } } });
  if (error) throw error;
  return data;
}

export async function updateEvent(eventId: string, body: { title: string; description: string }): Promise<Event> {
  const { data, error } = await api.PATCH("/organizer/events/{eventId}", { params: { path: { eventId } }, body });
  if (error) throw error;
  return data;
}
