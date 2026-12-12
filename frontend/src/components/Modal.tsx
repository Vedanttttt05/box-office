import { Dialog } from "radix-ui";
import type { ReactNode } from "react";

interface ModalProps {
  title: string;
  description: ReactNode;
  /** While true the dialog can't be dismissed, because a request it started is still running. */
  busy?: boolean;
  /** Called as the dialog closes; preventing its default stops focus returning to the trigger. */
  onCloseAutoFocus?: (event: Event) => void;
  children: ReactNode;
}

/**
 * A small dialog in the middle of the screen, for a short form. Put it inside a
 * <Dialog.Root>. A click outside leaves it open; Escape and Cancel close it.
 */
export function Modal({ title, description, busy = false, onCloseAutoFocus, children }: ModalProps) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-ink/40 p-4 data-[state=open]:animate-fade-in">
        <Dialog.Content
          onEscapeKeyDown={(event) => {
            if (busy) {
              event.preventDefault();
            }
          }}
          onInteractOutside={(event) => event.preventDefault()}
          onCloseAutoFocus={onCloseAutoFocus}
          className="w-full max-w-md rounded-panel bg-paper p-6 shadow-float outline-none data-[state=open]:animate-dialog-in sm:p-8"
        >
          <Dialog.Title className="type-poster text-3xl">{title}</Dialog.Title>
          <Dialog.Description className="mt-3 text-pretty text-ink-soft">{description}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Overlay>
    </Dialog.Portal>
  );
}
