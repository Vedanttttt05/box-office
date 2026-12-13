import { AlertDialog } from "radix-ui";
import { useEffect, useRef } from "react";
import { ApiError } from "../../api/client";
import { messageFor } from "../../api/errorMessages";
import type { Event } from "../../api/types";
import { Button } from "../../components/Button";
import { FormAlert } from "../../components/FormAlert";
import { Spinner } from "../../components/Spinner";
import { formatLongDate } from "../../lib/format";
import { useToast } from "../../toast/ToastContext";
import { useDeleteEvent } from "./queries";

/** Why the server refuses to delete, worded for this dialog. Trying again changes none of them. */
const REFUSALS: Record<string, string> = {
  EVENT_HAS_CONFIRMED_BOOKINGS: "People have booked tickets for this event, so it can’t be deleted.",
  EVENT_NOT_FOUND: "This event has already been deleted.",
};

interface DeleteEventDialogProps {
  event: Event;
  /** Called once the dialog is done with, whether the event was deleted or kept. */
  onClose: () => void;
  onCloseAutoFocus: (event: globalThis.Event) => void;
}

/**
 * Asks before deleting an event, then deletes it or explains why it can't be.
 * Rendered only while open, so each opening starts afresh.
 */
export function DeleteEventDialog({ event, onClose, onCloseAutoFocus }: DeleteEventDialogProps) {
  const remove = useDeleteEvent(event.id);
  const toast = useToast();
  const refused = remove.error instanceof ApiError && remove.error.code in REFUSALS;
  const closeButton = useRef<HTMLButtonElement>(null);

  // Once deleting is refused, closing is all that's left to do.
  useEffect(() => {
    if (refused) {
      closeButton.current?.focus();
    }
  }, [refused]);

  const confirm = () =>
    remove.mutate(undefined, {
      onSuccess: () => {
        toast("Event deleted");
        onClose();
      },
    });

  // Non-breaking spaces keep the date on one line.
  const date = formatLongDate(event.startsAt).replaceAll(" ", " ");

  return (
    <AlertDialog.Root
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-ink/40 p-4 data-[state=open]:animate-fade-in">
          <AlertDialog.Content
            onEscapeKeyDown={(keyEvent) => {
              if (remove.isPending) {
                keyEvent.preventDefault();
              }
            }}
            onCloseAutoFocus={onCloseAutoFocus}
            className="w-full max-w-md rounded-panel bg-paper p-6 shadow-float outline-none data-[state=open]:animate-dialog-in sm:p-8"
          >
            <AlertDialog.Title className="type-poster text-3xl">Delete this event?</AlertDialog.Title>
            <AlertDialog.Description className="mt-3 text-pretty text-ink-soft">
              {`${event.name} on ${date} will be taken off sale and removed. This can’t be undone.`}
            </AlertDialog.Description>

            {remove.isError && (
              <div className="mt-5">
                <FormAlert>{messageFor(remove.error, REFUSALS)}</FormAlert>
              </div>
            )}

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <AlertDialog.Cancel asChild>
                <Button ref={closeButton} variant="secondary" disabled={remove.isPending}>
                  {refused ? "Close" : "Keep event"}
                </Button>
              </AlertDialog.Cancel>
              {!refused && (
                <Button variant="danger" onClick={confirm} disabled={remove.isPending}>
                  {remove.isPending ? (
                    <>
                      <Spinner /> Deleting…
                    </>
                  ) : (
                    "Delete event"
                  )}
                </Button>
              )}
            </div>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
