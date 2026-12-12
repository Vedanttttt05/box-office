import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  /** 1 when the empty state is the whole page, so the page still has a main heading. */
  level?: 1 | 2;
}

/** Nothing to show: says why, and what can be done. Framed like a blank, perforated ticket. */
export function EmptyState({ title, children, action, level = 2 }: EmptyStateProps) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className="flex flex-col items-start gap-3 rounded-panel border-2 border-dashed border-rule px-6 py-12 sm:px-10">
      <Heading className="type-poster text-2xl">{title}</Heading>
      <p className="max-w-md text-ink-soft">{children}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
