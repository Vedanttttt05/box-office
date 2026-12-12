import type { ReactNode } from "react";

/** Information about what just happened, announced politely; not an error. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-control border border-edge/60 bg-paper px-4 py-3 text-sm">
      <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-px size-4.5 shrink-0">
        <circle cx="10" cy="10" r="9" className="fill-ink" />
        <circle cx="10" cy="6" r="1.15" className="fill-paper" />
        <path d="M10 9.25v5.25" strokeWidth="2" strokeLinecap="round" className="stroke-paper" />
      </svg>
      <p>{children}</p>
    </div>
  );
}
