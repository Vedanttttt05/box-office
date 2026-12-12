import { Popover } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "../../components/Button";

interface FilterPopoverProps {
  /** What the filter is, e.g. "Dates"; the button shows it until a value is set. */
  label: string;
  /** The value in effect, e.g. "1 Mar – 31 Mar 2027"; shown on the button instead of the label. */
  summary?: string;
  icon: ReactNode;
  /** Whether there is anything to clear, applied or still being typed. */
  canClear: boolean;
  onClear: () => void;
  children: ReactNode;
}

/** A filter chip that opens a small panel of inputs and shows the value in effect once set. */
export function FilterPopover({ label, summary, icon, canClear, onClear, children }: FilterPopoverProps) {
  const active = summary !== undefined;

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button
          type="button"
          className={`group inline-flex h-10 items-center gap-2 rounded-full border px-4 font-semibold whitespace-nowrap tabular-nums transition-colors data-[state=open]:border-ink ${
            active ? "border-ink bg-ink text-paper" : "border-edge bg-paper text-ink hover:border-ink"
          }`}
        >
          <span aria-hidden="true" className="contents">
            {icon}
          </span>
          {summary ?? label}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4 fill-none stroke-current opacity-70 transition-transform group-data-[state=open]:rotate-180"
          >
            <path d="m4 6 4 4 4-4" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          aria-label={label}
          align="start"
          sideOffset={8}
          collisionPadding={16}
          className="z-40 w-[min(22rem,calc(100vw_-_2rem))] origin-(--radix-popover-content-transform-origin) rounded-panel border border-rule bg-paper p-5 shadow-float data-[state=open]:animate-pop-in"
        >
          <p className="font-semibold">{label}</p>
          <div className="mt-4">{children}</div>
          <div className="mt-5 flex items-center justify-between">
            <Button variant="quiet" onClick={onClear} disabled={!canClear} className="-ml-3">
              Clear
            </Button>
            <Popover.Close asChild>
              <Button>Done</Button>
            </Popover.Close>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
