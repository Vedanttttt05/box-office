import { Dialog } from "radix-ui";
import type { FormEvent } from "react";
import { messageFor } from "../../api/errorMessages";
import type { Event } from "../../api/types";
import { Button } from "../../components/Button";
import { FormAlert } from "../../components/FormAlert";
import { Modal } from "../../components/Modal";
import { Spinner } from "../../components/Spinner";
import { TextField } from "../../components/TextField";
import { useFormState } from "../../lib/forms";
import { useToast } from "../../toast/ToastContext";
import { addSeatsSchema } from "./eventSchemas";
import { useAddSeats } from "./queries";

/** "6 seats", "1 seat", in Indian digit grouping. */
const seatsCount = (seats: number) => `${seats.toLocaleString("en-IN")} ${seats === 1 ? "seat" : "seats"}`;

interface AddSeatsDialogProps {
  event: Event;
  onDone: () => void;
  onCloseAutoFocus: (event: globalThis.Event) => void;
}

/** Puts more of an event's seats on sale, showing what the count becomes as the number is typed. */
export function AddSeatsDialog({ event, onDone, onCloseAutoFocus }: AddSeatsDialogProps) {
  const form = useFormState({ seats: "" });
  const addSeats = useAddSeats(event.id);
  const toast = useToast();

  const typed = addSeatsSchema.safeParse(form.values);
  const hint = typed.success
    ? `That makes ${seatsCount(event.seatsAvailable + typed.data.seats)} left.`
    : undefined;
  const now =
    event.seatsAvailable === 0
      ? `${event.name} is sold out.`
      : `${event.name} has ${seatsCount(event.seatsAvailable)} left.`;

  function handleSubmit(submit: FormEvent<HTMLFormElement>) {
    submit.preventDefault();
    const request = form.validate(addSeatsSchema, submit.currentTarget);
    if (!request) {
      return;
    }
    addSeats.mutate(request.seats, {
      onSuccess: () => {
        toast("Seats added");
        onDone();
      },
    });
  }

  return (
    <Modal title="Add seats" description={now} busy={addSeats.isPending} onCloseAutoFocus={onCloseAutoFocus}>
      <form noValidate onSubmit={handleSubmit} className="mt-6">
        {addSeats.isError && (
          <div className="mb-5">
            <FormAlert>{messageFor(addSeats.error)}</FormAlert>
          </div>
        )}
        <TextField label="Seats to add" inputMode="numeric" autoComplete="off" hint={hint} {...form.field("seats")} />
        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Dialog.Close asChild>
            <Button variant="secondary" disabled={addSeats.isPending}>
              Cancel
            </Button>
          </Dialog.Close>
          <Button type="submit" disabled={addSeats.isPending}>
            {addSeats.isPending ? (
              <>
                <Spinner /> Adding…
              </>
            ) : (
              "Add seats"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
