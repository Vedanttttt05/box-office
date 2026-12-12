import { FEW_SEATS, seatsLeftLabel } from "../lib/format";

/** How many seats are left, in signal red once only a few remain. */
export function SeatsLeft({ seats, className = "" }: { seats: number; className?: string }) {
  const urgent = seats <= FEW_SEATS;
  return (
    <span className={`text-sm tabular-nums ${urgent ? "font-semibold text-signal" : "text-ink-soft"} ${className}`}>
      {seatsLeftLabel(seats)}
    </span>
  );
}
