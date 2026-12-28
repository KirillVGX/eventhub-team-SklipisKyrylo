import { InvalidCursor } from "../common/problem/domain-errors";

export interface CursorPosition {
  startsAt: string;
  id: string;
}

export function encodeCursor({ startsAt, id }: CursorPosition): string {
  return Buffer.from(`${startsAt}|${id}`, "utf8").toString("base64url");
}

export function decodeCursor(raw: string): CursorPosition {
  const parts = Buffer.from(raw, "base64url").toString("utf8").split("|");
  const [startsAt, id] = parts;
  if (parts.length !== 2 || !startsAt || !id || Number.isNaN(Date.parse(startsAt))) {
    throw new InvalidCursor(raw);
  }
  return { startsAt, id };
}
