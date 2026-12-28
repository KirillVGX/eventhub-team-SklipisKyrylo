// Публічне обличчя пакета. Усі інші пакети імпортують типи й схеми звідси.
export type { paths, components } from "./generated/schema";

import type { components } from "./generated/schema";

export type Event = components["schemas"]["Event"];
export type EventPage = components["schemas"]["EventPage"];
export type VenueSummary = components["schemas"]["VenueSummary"];
export type Money = components["schemas"]["Money"];
export type Problem = components["schemas"]["Problem"];
export type Order = components["schemas"]["Order"];
export type OrderItem = components["schemas"]["OrderItem"];
export type OrderStatus = components["schemas"]["OrderStatus"];
export type CreateOrderRequest = components["schemas"]["CreateOrderRequest"];
export type Seat = components["schemas"]["Seat"];
export type SeatMap = components["schemas"]["SeatMap"];

export type User = components["schemas"]["User"];
export type AuthResponse = components["schemas"]["AuthResponse"];

export * from "./schemas";
