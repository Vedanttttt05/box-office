import type { ReactNode } from "react";
import { Link, useLocation, useParams } from "react-router";
import type { Event } from "../../api/types";
import { ButtonLink } from "../../components/ButtonLink";
import { CategoryTag } from "../../components/CategoryTag";
import { EmptyState } from "../../components/EmptyState";
import { LoadError } from "../../components/LoadError";
import { SeatsLeft } from "../../components/SeatsLeft";
import { Ticket } from "../../components/Ticket";
import { dateParts, formatLongDate, formatPrice } from "../../lib/format";
import { EventPageSkeleton } from "./EventPageSkeleton";
import { listSearchFrom } from "./navigation";
import { useEvent } from "./queries";

/** An event's page: everything about it, beside a ticket for it. */
export function EventPage() {
  const { eventId = "" } = useParams();
  const location = useLocation();
  const event = useEvent(eventId);

  return (
    <div className="mx-auto max-w-300 px-6 pt-6 pb-16 sm:pt-8 sm:pb-24">
      <Link
        to={{ pathname: "/events", search: listSearchFrom(location.state) }}
        className="-ml-1.5 inline-flex h-9 items-center gap-1 rounded-control px-1.5 text-sm font-semibold text-ink-soft transition-colors hover:text-ink"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-none stroke-current">
          <path d="M10 3.5 5.5 8l4.5 4.5" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>
          <span className="sr-only">Back to</span> What’s on
        </span>
      </Link>

      <div className="mt-6 sm:mt-8">
        {event.isPending ? (
          <EventPageSkeleton />
        ) : event.isError ? (
          <LoadError
            title="The event couldn’t be loaded."
            error={event.error}
            onRetry={() => event.refetch()}
            retrying={event.isFetching}
          />
        ) : event.data === null ? (
          <EmptyState
            level={1}
            title="This event is no longer on sale"
            action={
              <ButtonLink to="/events" variant="secondary">
                See what’s on
              </ButtonLink>
            }
          >
            It may have started already, or been taken off sale.
          </EmptyState>
        ) : (
          <EventDetails event={event.data} />
        )}
      </div>
    </div>
  );
}

function EventDetails({ event }: { event: Event }) {
  return (
    <article className="grid gap-12 lg:grid-cols-12 lg:gap-8">
      <div className="lg:col-span-7">
        <CategoryTag category={event.category} />
        <h1 className="type-poster mt-4 text-4xl text-balance break-words sm:text-5xl">{event.name}</h1>

        <section aria-label="Event details" className="mt-10 sm:mt-12">
          <dl className="border-t border-rule">
            <Detail term="When">
              <span className="block font-semibold">{formatLongDate(event.startsAt)}</span>
              <span className="block text-ink-soft tabular-nums">{dateParts(event.startsAt).time}</span>
            </Detail>
            <Detail term="Where">
              <span className="font-semibold">{event.venue}</span>
            </Detail>
            <Detail term="Price">
              <span className="font-semibold tabular-nums">{formatPrice(event.price)}</span>{" "}
              <span className="text-ink-soft">per ticket</span>
            </Detail>
            <Detail term="Seats">
              <SeatsLeft seats={event.seatsAvailable} className="text-base" />
            </Detail>
            <Detail term="Event code">
              <span className="tabular-nums">{event.code}</span>
            </Detail>
          </dl>
        </section>
      </div>

      {/* A preview of what's listed beside it, so assistive technology skips it. */}
      <aside aria-hidden="true" className="lg:col-span-5">
        <Ticket event={event} tickets={1} total={event.price} className="mx-auto max-w-md lg:sticky lg:top-24" />
      </aside>
    </article>
  );
}

function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 border-b border-rule py-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
      <dt className="text-ink-soft">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}
