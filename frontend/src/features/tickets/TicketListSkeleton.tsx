/** A placeholder shaped like My tickets' tabs and tickets while the bookings load. */
export function TicketListSkeleton() {
  return (
    <div>
      <p role="status" className="sr-only">
        Loading your tickets…
      </p>
      <div aria-hidden="true" className="animate-pulse">
        <div className="flex h-12 items-center gap-7 border-b border-rule">
          {[0, 1, 2].map((tab) => (
            <div key={tab} className="h-4 w-20 rounded-[4px] bg-mist" />
          ))}
        </div>
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((ticket) => (
            <div key={ticket} className="h-84 rounded-panel bg-mist" />
          ))}
        </div>
      </div>
    </div>
  );
}
