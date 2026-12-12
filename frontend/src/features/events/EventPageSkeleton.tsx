/** A placeholder shaped like an event's page while the event loads. */
export function EventPageSkeleton() {
  return (
    <div>
      <p role="status" className="sr-only">
        Loading event…
      </p>
      <div aria-hidden="true" className="grid animate-pulse gap-12 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <div className="h-6 w-20 rounded-full bg-mist" />
          <div className="mt-5 h-14 w-4/5 rounded-[8px] bg-mist sm:h-20" />
          <div className="mt-10 border-t border-rule sm:mt-12">
            {[0, 1, 2, 3, 4].map((row) => (
              <div key={row} className="flex gap-4 border-b border-rule py-5">
                <div className="h-4 w-20 rounded-[4px] bg-mist sm:w-32" />
                <div className="h-4 w-1/2 max-w-64 rounded-[4px] bg-mist" />
              </div>
            ))}
          </div>
        </div>
        <div className="h-96 rounded-panel bg-mist lg:col-span-5" />
      </div>
    </div>
  );
}
