import type { ReactNode } from "react";

/** A problem with the whole form (rather than one field), announced as soon as it appears. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-control border border-signal/35 bg-signal/6 px-4 py-3 text-sm text-ink"
    >
      <svg aria-hidden="true" viewBox="0 0 20 20" className="mt-px size-4.5 shrink-0">
        <circle cx="10" cy="10" r="9" className="fill-signal" />
        <path d="M10 5.5v5.25" strokeWidth="2" strokeLinecap="round" className="stroke-paper" />
        <circle cx="10" cy="14.25" r="1.15" className="fill-paper" />
      </svg>
      <p>{children}</p>
    </div>
  );
}
