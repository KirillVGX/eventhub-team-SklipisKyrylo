import type { Seat } from "@eventhub/contracts";
import { money } from "./format";

interface Props {
  seats: Seat[];
  selected: Set<string>;
  failed: Set<string>;
  onToggle: (seatId: string) => void;
}

export function SeatMap({ seats, selected, failed, onToggle }: Props) {
  const rows = [...new Set(seats.map((s) => s.rowLabel))];
  return (
    <div className="seat-map">
      {rows.map((row) => (
        <div key={row} className="seat-map__row">
          <span className="seat-map__label">{row}</span>
          {seats
            .filter((s) => s.rowLabel === row)
            .map((s) => (
              <button
                key={s.id}
                type="button"
                className={`seat${selected.has(s.id) ? " seat--selected" : ""}${failed.has(s.id) ? " seat--failed" : ""}`}
                disabled={!s.available}
                aria-pressed={selected.has(s.id)}
                aria-label={`Ряд ${s.rowLabel}, місце ${s.number}, ${money(s.price.amount)}`}
                title={money(s.price.amount)}
                onClick={() => onToggle(s.id)}
              >
                {s.number}
              </button>
            ))}
        </div>
      ))}
    </div>
  );
}
