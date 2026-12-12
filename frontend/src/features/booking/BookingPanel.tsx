import { useEffect, useId, useRef, useState } from "react";
import { messageFor } from "../../api/errorMessages";
import type { Booking, Event } from "../../api/types";
import { Button } from "../../components/Button";
import { ButtonLink } from "../../components/ButtonLink";
import { FormAlert } from "../../components/FormAlert";
import { QuantityStepper } from "../../components/QuantityStepper";
import { Spinner } from "../../components/Spinner";
import { Ticket } from "../../components/Ticket";
import { bookingReference, formatPrice } from "../../lib/format";
import { totalFor } from "../../lib/money";
import { useBookTickets } from "./queries";

/** Beside an event's details: how many tickets, what they cost, and booking them. */
export function BookingPanel({ event }: { event: Event }) {
  const book = useBookTickets(event.id);

  // Booking the last seats sells the event out; the confirmation stays all the same.
  if (book.isSuccess) {
    return <Confirmation event={event} booking={book.data} onBookMore={() => book.reset()} />;
  }
  if (event.seatsAvailable === 0) {
    return <SoldOut event={event} />;
  }
  return (
    <BookingForm
      event={event}
      onBook={(tickets) => book.mutate(tickets)}
      booking={book.isPending}
      error={book.error}
      onChange={() => book.isError && book.reset()}
    />
  );
}

interface BookingFormProps {
  event: Event;
  onBook: (tickets: number) => void;
  /** Whether a booking is on its way. */
  booking: boolean;
  /** Why the last booking was turned down, if it was. */
  error: unknown;
  onChange: () => void;
}

function BookingForm({ event, onBook, booking, error, onChange }: BookingFormProps) {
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

      <form
        aria-label="Book tickets"
        className="mt-7"
        onSubmit={(submit) => {
          submit.preventDefault();
          if (!booking) {
            onBook(tickets);
          }
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <label htmlFor={stepperId} className="font-semibold">
            Tickets
          </label>
          <QuantityStepper
            id={stepperId}
            value={tickets}
            min={1}
            max={max}
            onChange={(value) => {
              setCount(value);
              onChange();
            }}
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

        {error !== null && (
          <div className="mt-5">
            <FormAlert>{messageFor(error)}</FormAlert>
          </div>
        )}

        <Button type="submit" size="lg" disabled={booking} className="mt-5 w-full">
          {booking ? (
            <>
              <Spinner /> Booking…
            </>
          ) : (
            "Book tickets"
          )}
        </Button>
      </form>
    </div>
  );
}

interface ConfirmationProps {
  event: Event;
  booking: Booking;
  onBookMore: () => void;
}

/** The booked ticket, fed out of the printer, and where to find it again. */
function Confirmation({ event, booking, onBookMore }: ConfirmationProps) {
  const heading = useRef<HTMLHeadingElement>(null);

  // Take keyboard and screen reader users straight to the news.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <div>
      <div aria-hidden="true" className="relative z-10 h-3 rounded-full bg-ink" />
      <div className="-mt-1.5 overflow-hidden px-2.5">
        <Ticket
          event={event}
          tickets={booking.tickets}
          total={booking.totalPrice}
          reference={bookingReference(booking.id)}
          className="animate-print"
        />
      </div>

      <h2 ref={heading} tabIndex={-1} className="type-poster mt-8 text-2xl outline-none">
        Tickets booked
      </h2>
      <p className="mt-1.5 text-ink-soft">
        {booking.tickets === 1
          ? "Your ticket is saved in My tickets."
          : `Your ${booking.tickets} tickets are saved in My tickets.`}
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <ButtonLink to="/tickets">View my tickets</ButtonLink>
        <Button variant="quiet" onClick={onBookMore}>
          Book more tickets
        </Button>
      </div>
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
