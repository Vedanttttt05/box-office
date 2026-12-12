import type { ReactNode } from "react";

/** A list with nothing in it: says why, and what can be done. Framed like a blank, perforated ticket. */
export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-panel border-2 border-dashed border-rule px-6 py-12 sm:px-10">
      <h2 className="type-poster text-2xl">{title}</h2>
      <p className="max-w-md text-ink-soft">{children}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
