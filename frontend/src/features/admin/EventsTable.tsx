import type { Event } from "../../api/types";
import { CategoryTag } from "../../components/CategoryTag";
import { dateParts, FEW_SEATS, formatPrice } from "../../lib/format";
import { EventActions } from "./EventActions";

const HEADER = "px-5 py-3 text-sm font-semibold text-ink-soft whitespace-nowrap";
const CELL = "px-5 py-4 align-middle";

/** Every event on sale, a row each, with what an admin checks at a glance. */
export function EventsTable({ events }: { events: Event[] }) {
  return (
    <div className="overflow-x-auto rounded-panel border border-rule">
      <table className="w-full min-w-232 border-collapse text-left">
        <caption className="sr-only">Events on sale</caption>
        <thead className="border-b border-rule bg-mist/60">
          <tr>
            <th scope="col" className={HEADER}>
              Event
            </th>
            <th scope="col" className={HEADER}>
              Category
            </th>
            <th scope="col" className={HEADER}>
              Date
            </th>
            <th scope="col" className={HEADER}>
              Venue
            </th>
            <th scope="col" className={`${HEADER} text-right`}>
              Price
            </th>
            <th scope="col" className={`${HEADER} text-right`}>
              Seats left
            </th>
            <th scope="col" className="w-px px-3 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {events.map((event) => (
            <EventTableRow key={event.id} event={event} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EventTableRow({ event }: { event: Event }) {
  const when = dateParts(event.startsAt);
  const fewSeats = event.seatsAvailable <= FEW_SEATS;

  return (
    <tr className="transition-colors hover:bg-mist/40">
      <th scope="row" className={`${CELL} font-normal`}>
        <span className="block font-semibold text-pretty">{event.name}</span>
        <span className="mt-0.5 block text-sm text-ink-soft">{event.code}</span>
      </th>
      <td className={CELL}>
        <CategoryTag category={event.category} />
      </td>
      <td className={`${CELL} whitespace-nowrap tabular-nums`}>
        <span className="block">
          {when.weekday} {when.day} {when.month} {when.year}
        </span>
        <span className="mt-0.5 block text-sm text-ink-soft">{when.time}</span>
      </td>
      <td className={`${CELL} text-pretty`}>{event.venue}</td>
      <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>{formatPrice(event.price)}</td>
      <td className={`${CELL} text-right whitespace-nowrap tabular-nums`}>
        {event.seatsAvailable === 0 ? (
          <span className="font-semibold text-signal">Sold out</span>
        ) : (
          <span className={fewSeats ? "font-semibold text-signal" : undefined}>
            {event.seatsAvailable.toLocaleString("en-IN")}
          </span>
        )}
      </td>
      <td className="px-3 py-4 text-right">
        <EventActions event={event} />
      </td>
    </tr>
  );
}
