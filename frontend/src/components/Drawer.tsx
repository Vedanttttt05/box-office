import { Dialog } from "radix-ui";
import { useRef, type ReactNode } from "react";

interface DrawerProps {
  title: string;
  description: string;
  /** While true the drawer can't be dismissed, because a request it started is still running. */
  busy?: boolean;
  /** Called as the drawer closes; preventing its default stops focus returning to the trigger. */
  onCloseAutoFocus?: (event: Event) => void;
  children: ReactNode;
}

/**
 * A panel that slides in from the right over the page, for a form. Put it inside
 * a <Dialog.Root>, which opens and closes it. Clicking outside leaves it open, so
 * a stray click can't throw away what's been typed; Escape, Cancel and the close
 * button shut it.
 */
export function Drawer({ title, description, busy = false, onCloseAutoFocus, children }: DrawerProps) {
  const content = useRef<HTMLDivElement>(null);

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40 data-[state=open]:animate-fade-in" />
      <Dialog.Content
        ref={content}
        onOpenAutoFocus={(event) => {
          // Straight into the first field, rather than the close button.
          const field = content.current?.querySelector<HTMLElement>("input, select, textarea");
          if (field) {
            event.preventDefault();
            field.focus();
          }
        }}
        onEscapeKeyDown={(event) => {
          if (busy) {
            event.preventDefault();
          }
        }}
        onInteractOutside={(event) => event.preventDefault()}
        onCloseAutoFocus={onCloseAutoFocus}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-xl flex-col bg-paper shadow-float outline-none data-[state=open]:animate-drawer-in"
      >
        <header className="flex items-start justify-between gap-4 border-b border-rule px-6 py-5 sm:px-8 sm:py-6">
          <div>
            <Dialog.Title className="type-poster text-3xl">{title}</Dialog.Title>
            <Dialog.Description className="mt-1 text-ink-soft">{description}</Dialog.Description>
          </div>
          <Dialog.Close
            aria-label="Close"
            disabled={busy}
            className="-mr-2 grid size-10 shrink-0 place-items-center rounded-control text-ink-soft transition-colors hover:bg-mist hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5">
              <path d="m5 5 10 10M15 5 5 15" strokeWidth="1.75" strokeLinecap="round" className="stroke-current" />
            </svg>
          </Dialog.Close>
        </header>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
