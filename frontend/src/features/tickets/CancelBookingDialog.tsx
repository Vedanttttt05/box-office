import { AlertDialog } from "radix-ui";
import { useEffect, useRef } from "react";
import { ApiError } from "../../api/client";
import { messageFor } from "../../api/errorMessages";
import type { MyBooking } from "../../api/types";
import { Button } from "../../components/Button";
import { FormAlert } from "../../components/FormAlert";
import { Spinner } from "../../components/Spinner";
import { formatLongDate } from "../../lib/format";
import { useToast } from "../../toast/ToastContext";
import { useCancelBooking } from "./queries";

/** Why the server refuses to cancel, worded for this dialog. Trying again changes none of them. */
const REFUSALS: Record<string, string> = {
  EVENT_ALREADY_STARTED: "This event has already started, so the booking can’t be cancelled.",
  BOOKING_ALREADY_CANCELLED: "This booking has already been cancelled.",
  BOOKING_NOT_FOUND: "This booking no longer exists.",
};

interface CancelBookingDialogProps {
  booking: MyBooking;
  /** Called once the dialog is done with, whether the booking was cancelled or kept. */
  onClose: () => void;
  /** Called as the dialog closes; preventing its default stops focus returning to where it was. */
  onCloseAutoFocus: (event: Event) => void;
}

/**
 * Asks before cancelling a booking, saying what will happen, then cancels it or
 * explains why it can't be. Rendered only while open, so each opening starts afresh.
 */
export function CancelBookingDialog({ booking, onClose, onCloseAutoFocus }: CancelBookingDialogProps) {
  const cancel = useCancelBooking();
  const toast = useToast();
  const refused = cancel.error instanceof ApiError && cancel.error.code in REFUSALS;
  const closeButton = useRef<HTMLButtonElement>(null);

  // Once cancelling is refused, closing is all that's left to do.
  useEffect(() => {
    if (refused) {
      closeButton.current?.focus();
    }
  }, [refused]);

  const confirm = () =>
    cancel.mutate(booking.id, {
      onSuccess: () => {
        toast("Booking cancelled");
        onClose();
      },
    });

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
            onEscapeKeyDown={(event) => {
              if (cancel.isPending) {
                event.preventDefault();
              }
            }}
            onCloseAutoFocus={onCloseAutoFocus}
            className="w-full max-w-md rounded-panel bg-paper p-6 shadow-float outline-none data-[state=open]:animate-dialog-in sm:p-8"
          >
            <AlertDialog.Title className="type-poster text-3xl">Cancel this booking?</AlertDialog.Title>
            <AlertDialog.Description className="mt-3 text-pretty text-ink-soft">
              {consequencesOf(booking)}
            </AlertDialog.Description>

            {cancel.isError && (
              <div className="mt-5">
                <FormAlert>{messageFor(cancel.error, REFUSALS)}</FormAlert>
              </div>
            )}

            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <AlertDialog.Cancel asChild>
                <Button ref={closeButton} variant="secondary" disabled={cancel.isPending}>
                  {refused ? "Close" : "Keep tickets"}
                </Button>
              </AlertDialog.Cancel>
              {!refused && (
                <Button variant="danger" onClick={confirm} disabled={cancel.isPending}>
                  {cancel.isPending ? (
                    <>
                      <Spinner /> Cancelling…
                    </>
                  ) : (
                    "Cancel booking"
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

/** "Your 2 tickets for Neon Harbour Live on Sunday 14 March 2027 will be cancelled, …" */
function consequencesOf(booking: MyBooking): string {
  const one = booking.tickets === 1;
  const tickets = one ? "Your ticket" : `Your ${booking.tickets} tickets`;
  const seats = one ? "the seat" : "the seats";
  // Non-breaking spaces keep the date on one line.
  const date = formatLongDate(booking.event.startsAt).replaceAll(" ", "\u00A0");
  return `${tickets} for ${booking.event.name} on ${date} will be cancelled, and ${seats} offered to others. This can’t be undone.`;
}
