import type { OrderStatus } from "@eventhub/contracts";

export const money = (amount: number) => `${(amount / 100).toFixed(2)} грн`;

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "очікує оплати",
  PAID: "оплачено",
  CANCELLED: "скасовано",
  EXPIRED: "час вийшов",
  REFUNDED: "повернено",
};
