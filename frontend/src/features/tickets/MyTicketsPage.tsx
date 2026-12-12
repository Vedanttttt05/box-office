import { Tabs } from "radix-ui";
import { useSearchParams } from "react-router";
import type { MyBooking } from "../../api/types";
import { ButtonLink } from "../../components/ButtonLink";
import { EmptyState } from "../../components/EmptyState";
import { LoadError } from "../../components/LoadError";
import { Ticket } from "../../components/Ticket";
import { bookingReference, formatDate } from "../../lib/format";
import { groupBookings, TICKET_TABS, tabFrom, type TicketTab } from "./groups";
import { useMyBookings } from "./queries";
import { TicketListSkeleton } from "./TicketListSkeleton";

const EMPTY: Record<TicketTab, { title: string; text: string }> = {
  upcoming: { title: "No upcoming tickets", text: "Tickets you book show up here until their event starts." },
  past: { title: "No past tickets", text: "Tickets move here once their event has started." },
  cancelled: { title: "No cancelled bookings", text: "Bookings you cancel are kept here for your records." },
};

/** My tickets: the user's bookings as tickets, upcoming, past and cancelled. */
export function MyTicketsPage() {
  const bookings = useMyBookings();
  const [params, setParams] = useSearchParams();
  const tab = tabFrom(params.get("tab"));

  return (
    <div className="mx-auto max-w-300 px-6 py-10 sm:py-14">
      <h1 className="type-poster text-4xl">My tickets</h1>

      <div className="mt-8 sm:mt-10">
        {bookings.isPending ? (
          <TicketListSkeleton />
        ) : bookings.isError ? (
          <LoadError
            title="Your tickets couldn’t be loaded."
            error={bookings.error}
            onRetry={() => bookings.refetch()}
            retrying={bookings.isFetching}
          />
        ) : (
          <TicketTabs
            // As of when the bookings were fetched, so a refetch also moves started events to Past.
            groups={groupBookings(bookings.data, bookings.dataUpdatedAt)}
            tab={tab}
            // Arrow keys move between tabs, so each change replaces the last rather than piling up history.
            onTabChange={(next) => setParams(next === "upcoming" ? {} : { tab: next }, { replace: true })}
          />
        )}
      </div>
    </div>
  );
}

interface TicketTabsProps {
  groups: Record<TicketTab, MyBooking[]>;
  tab: TicketTab;
  onTabChange: (tab: TicketTab) => void;
}

function TicketTabs({ groups, tab, onTabChange }: TicketTabsProps) {
  return (
    <Tabs.Root value={tab} onValueChange={(value) => onTabChange(tabFrom(value))}>
      <Tabs.List aria-label="Bookings" className="flex gap-7 overflow-x-auto border-b border-rule sm:gap-8">
        {TICKET_TABS.map(({ value, label }) => {
          const count = groups[value].length;
          return (
            <Tabs.Trigger
              key={value}
              value={value}
              className="relative inline-flex h-12 shrink-0 items-center gap-2 rounded-t-[6px] font-semibold text-ink-soft transition-colors hover:text-ink data-[state=active]:text-ink data-[state=active]:after:absolute data-[state=active]:after:inset-x-0 data-[state=active]:after:bottom-0 data-[state=active]:after:h-0.5 data-[state=active]:after:rounded-full data-[state=active]:after:bg-ink"
            >
              {label}
              {count > 0 && (
                <>
                  {" "}
                  <span className="inline-grid h-5.5 min-w-5.5 place-items-center rounded-full bg-mist px-1.5 text-sm tabular-nums">
                    {count}
                  </span>
                </>
              )}
            </Tabs.Trigger>
          );
        })}
      </Tabs.List>

      {TICKET_TABS.map(({ value }) => (
        <Tabs.Content key={value} value={value} className="pt-8 outline-none">
          {groups[value].length === 0 ? (
            <EmptyState
              title={EMPTY[value].title}
              action={value === "upcoming" && <ButtonLink to="/events">See what’s on</ButtonLink>}
            >
              {EMPTY[value].text}
            </EmptyState>
          ) : (
            <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {groups[value].map((booking) => (
                <BookedTicket key={booking.id} booking={booking} />
              ))}
            </ul>
          )}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}

function BookedTicket({ booking }: { booking: MyBooking }) {
  return (
    <li>
      <Ticket
        event={booking.event}
        tickets={booking.tickets}
        total={booking.totalPrice}
        reference={bookingReference(booking.id)}
        stamp={booking.status === "CANCELLED" ? "Cancelled" : undefined}
        headingLevel={2}
      />
      <p className="mt-3 px-1 text-sm text-ink-soft tabular-nums">{`Booked ${formatDate(booking.bookedAt)}`}</p>
    </li>
  );
}
