// Публічне обличчя пакета. Усі інші пакети імпортують типи й схеми звідси.
export type { paths, components } from "./generated/schema";

import type { components } from "./generated/schema";

export type Event = components["schemas"]["Event"];
export type EventPage = components["schemas"]["EventPage"];
export type VenueSummary = components["schemas"]["VenueSummary"];
export type Money = components["schemas"]["Money"];
export type Problem = components["schemas"]["Problem"];
export type Order = components["schemas"]["Order"];
export type OrderCreate = components["schemas"]["OrderCreate"];

export type User = components["schemas"]["User"];
export type AuthResponse = components["schemas"]["AuthResponse"];

export * from "./schemas";
