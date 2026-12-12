import { FEW_SEATS, seatsLeftLabel } from "../lib/format";

/** How many seats are left, in signal red once only a few remain. `className` sets the size (small by default). */
export function SeatsLeft({ seats, className = "text-sm" }: { seats: number; className?: string }) {
  const urgent = seats <= FEW_SEATS;
  return (
    <span className={`tabular-nums ${urgent ? "font-semibold text-signal" : "text-ink-soft"} ${className}`}>
      {seatsLeftLabel(seats)}
    </span>
  );
}
