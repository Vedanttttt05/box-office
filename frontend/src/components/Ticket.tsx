import type { Category } from "../api/types";
import { CATEGORY_STOCK } from "../lib/categories";
import { dateParts, formatPrice } from "../lib/format";
import { TicketGlyph } from "./Wordmark";

interface TicketProps {
  event: { code: string; name: string; venue: string; category: Category; startsAt: string };
  /** How many people it admits. */
  tickets: number;
  total: number;
  /** The booking it was printed for, shown where the event's code goes. */
  reference?: string;
  /** Stamped across the ticket, e.g. "Sold out"; its printing fades behind. */
  stamp?: string;
  /** Makes the event's name a heading of this level, where tickets are what the page lists. */
  headingLevel?: 2 | 3;
  /** Set while the numbers follow someone's choices, so each change lands visibly. */
  live?: boolean;
  className?: string;
}

/**
 * The app's signature: a ticket printed on its category's stock, with a stub
 * that tears off along a perforation, showing who it admits and what it cost.
 */
export function Ticket({
  event,
  tickets,
  total,
  reference,
  stamp,
  headingLevel,
  live = false,
  className = "",
}: TicketProps) {
  const when = dateParts(event.startsAt);
  const Name = headingLevel === undefined ? "p" : (`h${headingLevel}` as const);
  const changing = live ? "animate-pop-in" : "";

  return (
    <div className={`ticket-notches relative rounded-panel text-ink ${CATEGORY_STOCK[event.category]} ${className}`}>
      <div className={`flex h-full flex-col ${stamp ? "opacity-35" : ""}`}>
        <div className="flex-1 px-6 pt-5 pb-6 sm:px-7">
          <div className="flex items-center justify-between gap-4 text-sm font-semibold">
            <span className="inline-flex items-center gap-2">
              <TicketGlyph className="h-3.5 w-auto" perforation="stroke-paper" />
              Box Office
            </span>
            {reference ? (
              <span className="tabular-nums">
                <span className="font-normal text-ink/75">Booking</span> {reference}
              </span>
            ) : (
              <span className="tabular-nums">{event.code}</span>
            )}
          </div>
          <Name className="type-poster mt-8 text-3xl text-balance break-words">{event.name}</Name>
          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-ink/75">Date</dt>
              <dd className="font-semibold whitespace-nowrap tabular-nums">
                {when.weekday} {when.day} {when.month} {when.year}
              </dd>
            </div>
            <div>
              <dt className="text-ink/75">Time</dt>
              <dd className="font-semibold tabular-nums">{when.time}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-ink/75">Venue</dt>
              <dd className="font-semibold">{event.venue}</dd>
            </div>
          </dl>
        </div>
        <dl className="grid h-(--ticket-stub) grid-cols-2 content-center gap-4 border-t-2 border-dashed border-ink/25 px-6 sm:px-7">
          <div>
            <dt className="text-sm text-ink/75">Admits</dt>
            <dd key={live ? tickets : undefined} className={`type-poster text-2xl tabular-nums ${changing}`}>
              {tickets}
            </dd>
          </div>
          <div className="text-right">
            <dt className="text-sm text-ink/75">Total</dt>
            <dd key={live ? total : undefined} className={`type-poster origin-right text-2xl tabular-nums ${changing}`}>
              {formatPrice(total)}
            </dd>
          </div>
        </dl>
      </div>
      {stamp && (
        <span className="type-poster pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-8 rounded-[10px] border-[3px] border-signal px-5 pt-1.5 pb-1 text-4xl whitespace-nowrap text-signal">
          {stamp}
        </span>
      )}
    </div>
  );
}
