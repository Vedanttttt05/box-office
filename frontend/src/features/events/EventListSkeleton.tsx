/** Placeholder rows shaped like EventRow while the events load. */
export function EventListSkeleton() {
  return (
    <div>
      <p role="status" className="sr-only">
        Loading events…
      </p>
      <ul aria-hidden="true" className="border-t border-rule">
        {[0, 1, 2, 3].map((row) => (
          <li key={row} className="flex animate-pulse items-center gap-5 border-b border-rule py-6 sm:gap-8">
            <div className="flex w-14 flex-col gap-2 sm:w-20">
              <div className="h-8 w-10 rounded-[6px] bg-mist" />
              <div className="h-3 w-16 rounded-[4px] bg-mist" />
            </div>
            <div className="flex flex-1 flex-col gap-2.5">
              <div className="h-6 w-2/3 max-w-sm rounded-[6px] bg-mist" />
              <div className="h-4 w-1/3 max-w-48 rounded-[4px] bg-mist" />
            </div>
            <div className="hidden h-10 w-24 rounded-control bg-mist lg:block" />
          </li>
        ))}
      </ul>
    </div>
  );
}
