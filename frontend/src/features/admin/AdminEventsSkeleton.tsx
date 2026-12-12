/** Placeholder rows shaped like the events table while the events load. */
export function AdminEventsSkeleton() {
  return (
    <div>
      <p role="status" className="sr-only">
        Loading events…
      </p>
      <div aria-hidden="true" className="animate-pulse overflow-hidden rounded-panel border border-rule">
        <div className="h-11 border-b border-rule bg-mist/60" />
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="flex items-center gap-8 border-b border-rule px-5 py-4 last:border-b-0">
            <div className="flex w-56 flex-col gap-2">
              <div className="h-4 w-44 rounded-[4px] bg-mist" />
              <div className="h-3 w-20 rounded-[4px] bg-mist" />
            </div>
            <div className="h-6 w-20 rounded-full bg-mist" />
            <div className="hidden h-4 w-28 rounded-[4px] bg-mist sm:block" />
            <div className="hidden h-4 flex-1 rounded-[4px] bg-mist md:block" />
            <div className="ml-auto h-4 w-16 rounded-[4px] bg-mist" />
          </div>
        ))}
      </div>
    </div>
  );
}
