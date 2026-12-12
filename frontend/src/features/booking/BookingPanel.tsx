import { useId, useState } from "react";
import type { Event } from "../../api/types";
import { ButtonLink } from "../../components/ButtonLink";
import { QuantityStepper } from "../../components/QuantityStepper";
import { Ticket } from "../../components/Ticket";
import { formatPrice } from "../../lib/format";
import { totalFor } from "../../lib/money";

/** Beside an event's details: how many tickets, what they cost, on a ticket that follows along. */
export function BookingPanel({ event }: { event: Event }) {
  return event.seatsAvailable === 0 ? <SoldOut event={event} /> : <BookingForm event={event} />;
}

function BookingForm({ event }: { event: Event }) {
  const stepperId = useId();
  const limitId = useId();
  const totalLabelId = useId();
  const [count, setCount] = useState(1);

  // Seats can run out while the page is open; never offer more than are left.
  const max = event.seatsAvailable;
  const tickets = Math.min(count, max);
  const total = totalFor(event.price, tickets);
  const atLimit = tickets === max;

  return (
    <div>
      {/* A preview of the choices below, so assistive technology skips it. */}
      <div aria-hidden="true">
        <Ticket event={event} tickets={tickets} total={total} live />
      </div>

      <form aria-label="Book tickets" className="mt-7" onSubmit={(submit) => submit.preventDefault()}>
        <div className="flex items-center justify-between gap-4">
          <label htmlFor={stepperId} className="font-semibold">
            Tickets
          </label>
          <QuantityStepper
            id={stepperId}
            value={tickets}
            min={1}
            max={max}
            onChange={setCount}
            decreaseLabel="Remove a ticket"
            increaseLabel="Add a ticket"
            describedBy={atLimit ? limitId : undefined}
          />
        </div>
        {atLimit && (
          <p id={limitId} className="mt-2 text-right text-sm text-ink-soft">
            {max === 1 ? "That’s the last seat left." : `That’s all ${max} seats left.`}
          </p>
        )}

        <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-rule pt-5">
          <span id={totalLabelId} className="font-semibold">
            Total
          </span>
          <output aria-labelledby={totalLabelId} className="type-poster text-3xl tabular-nums">
            {formatPrice(total)}
          </output>
        </div>
      </form>
    </div>
  );
}

function SoldOut({ event }: { event: Event }) {
  return (
    <div>
      <div aria-hidden="true">
        <Ticket event={event} tickets={1} total={event.price} stamp="Sold out" />
      </div>
      <div className="mt-7">
        <h2 className="type-poster text-2xl">Sold out</h2>
        <p className="mt-1.5 text-ink-soft">Every seat has been booked.</p>
        <ButtonLink to="/events" variant="secondary" className="mt-5">
          See what else is on
        </ButtonLink>
      </div>
    </div>
  );
}
