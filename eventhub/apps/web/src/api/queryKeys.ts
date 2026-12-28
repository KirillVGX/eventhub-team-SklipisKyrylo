export interface CatalogFilters {
  city?: string;
  from?: string;
  q?: string;
}

export const eventKeys = {
  all: ["events"] as const,
  list: (filters: CatalogFilters) => ["events", "list", filters] as const,
  detail: (eventId: string) => ["events", "detail", eventId] as const,
};

export const authKeys = {
  me: ["me"] as const,
};

export const organizerKeys = {
  all: ["organizer", "events"] as const,
  detail: (eventId: string) => ["organizer", "events", eventId] as const,
};

export const favoriteKeys = {
  all: ["favorites"] as const,
};

export const seatKeys = {
  map: (eventId: string) => ["events", "seats", eventId] as const,
};

export const orderKeys = {
  all: ["orders"] as const,
  detail: (orderId: string) => ["orders", orderId] as const,
};
