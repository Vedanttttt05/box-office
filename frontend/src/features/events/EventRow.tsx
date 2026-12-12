import { Link, useLocation } from "react-router";
import type { Event } from "../../api/types";
import { CategoryTag } from "../../components/CategoryTag";
import { SeatsLeft } from "../../components/SeatsLeft";
import { dateParts, formatPrice } from "../../lib/format";
import { eventPath, type EventPageState } from "./navigation";

/**
 * One event in a "What's on" listing. The whole row opens the event: its name
 * is the link, stretched over the row, so the row has exactly one link.
 */
export function EventRow({ event }: { event: Event }) {
  const location = useLocation();
  const when = dateParts(event.startsAt);
  const soldOut = event.seatsAvailable === 0;

  return (
    <li className="group relative grid grid-cols-[4.25rem_minmax(0,1fr)] items-start gap-x-4 gap-y-3 border-b border-rule py-6 sm:grid-cols-[5rem_minmax(0,1fr)] sm:gap-x-6 lg:grid-cols-[5.5rem_minmax(0,1fr)_8rem_9.5rem_5.5rem] lg:items-center lg:gap-x-8">
      <div className="row-span-2 lg:row-span-1">
        <p className="type-poster text-3xl leading-none tabular-nums">{when.day}</p>
        <p className="mt-1.5 text-sm font-semibold whitespace-nowrap">
          {when.month} {when.year}
        </p>
        <p className="flex flex-col text-sm whitespace-nowrap text-ink-soft">
          <span>{when.weekday}</span>
          <span>{when.time}</span>
        </p>
      </div>

      <div className="min-w-0">
        <h2 className="type-poster text-xl sm:text-2xl">
          <Link
            to={eventPath(event.id)}
            state={{ listSearch: location.search } satisfies EventPageState}
            className="outline-none after:absolute after:inset-0 after:rounded-[4px] focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ink"
          >
            {event.name}
          </Link>
        </h2>
        <p className="mt-1 text-ink-soft lg:truncate">{event.venue}</p>
      </div>

      <div className="col-start-2 flex flex-wrap items-center gap-x-4 gap-y-2 lg:contents">
        <div>
          <CategoryTag category={event.category} />
        </div>
        <div className="flex items-baseline gap-3 lg:flex-col lg:items-end lg:gap-0.5">
          <p className="font-semibold tabular-nums">{formatPrice(event.price)}</p>
          <SeatsLeft seats={event.seatsAvailable} />
        </div>
      </div>

      <div aria-hidden="true" className="hidden justify-end lg:flex">
        {!soldOut && (
          <span className="inline-flex h-10 items-center rounded-control border border-edge px-4 font-semibold transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-paper">
            Book
          </span>
        )}
      </div>
    </li>
  );
}
