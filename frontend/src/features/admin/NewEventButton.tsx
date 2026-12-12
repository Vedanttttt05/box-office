import { Dialog } from "radix-ui";
import { useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { messageFor } from "../../api/errorMessages";
import { Button } from "../../components/Button";
import { Drawer } from "../../components/Drawer";
import { FormAlert } from "../../components/FormAlert";
import { Spinner } from "../../components/Spinner";
import { focusField, useFormState } from "../../lib/forms";
import { useToast } from "../../toast/ToastContext";
import { EventFields } from "./EventFields";
import { EMPTY_EVENT, newEventSchema } from "./eventForm";
import { useCreateEvent } from "./queries";

/** "New event", and the drawer it opens to put one on sale. */
export function NewEventButton() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button>
          <svg aria-hidden="true" viewBox="0 0 20 20" className="-ml-1 size-4.5">
            <path d="M10 4.5v11M4.5 10h11" strokeWidth="2" strokeLinecap="round" className="stroke-current" />
          </svg>
          New event
        </Button>
      </Dialog.Trigger>
      {/* Rendered only while open, so each opening starts with an empty form. */}
      {open && <NewEventDrawer onCreated={() => setOpen(false)} />}
    </Dialog.Root>
  );
}

function NewEventDrawer({ onCreated }: { onCreated: () => void }) {
  const form = useFormState(EMPTY_EVENT);
  const create = useCreateEvent();
  const toast = useToast();
  // A taken code is shown on the code field, so it needs no alert of its own.
  const codeTaken = create.error instanceof ApiError && create.error.code === "EVENT_CODE_TAKEN";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const newEvent = form.validate(newEventSchema, formElement);
    if (!newEvent) {
      return;
    }
    create.mutate(newEvent, {
      onSuccess: () => {
        toast("Event created");
        onCreated();
      },
      onError: (error) => {
        if (error instanceof ApiError && error.code === "EVENT_CODE_TAKEN") {
          form.setErrors({ code: "Another event already uses this code" });
          focusField(formElement, "code");
        }
      },
    });
  }

  return (
    <Drawer title="New event" description="It goes on sale as soon as it’s created." busy={create.isPending}>
      <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
          {create.isError && !codeTaken && (
            <div className="mb-6">
              <FormAlert>{messageFor(create.error)}</FormAlert>
            </div>
          )}
          <EventFields form={form} />
        </div>
        <footer className="flex justify-end gap-3 border-t border-rule px-6 py-4 sm:px-8">
          <Dialog.Close asChild>
            <Button variant="quiet" disabled={create.isPending}>
              Cancel
            </Button>
          </Dialog.Close>
          <Button type="submit" disabled={create.isPending}>
            {create.isPending ? (
              <>
                <Spinner /> Creating…
              </>
            ) : (
              "Create event"
            )}
          </Button>
        </footer>
      </form>
    </Drawer>
  );
}
