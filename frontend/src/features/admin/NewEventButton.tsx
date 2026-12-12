import { Dialog } from "radix-ui";
import { useState, type FormEvent } from "react";
import { Button } from "../../components/Button";
import { Drawer } from "../../components/Drawer";
import { useFormState } from "../../lib/forms";
import { useToast } from "../../toast/ToastContext";
import { EventForm } from "./EventForm";
import { EMPTY_EVENT, newEventSchema, showCodeTaken } from "./eventSchemas";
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
      onError: (error) => showCodeTaken(error, form, formElement),
    });
  }

  return (
    <Drawer title="New event" description="It goes on sale as soon as it’s created." busy={create.isPending}>
      <EventForm
        form={form}
        submitLabel="Create event"
        pendingLabel="Creating…"
        pending={create.isPending}
        error={create.error}
        onSubmit={handleSubmit}
      />
    </Drawer>
  );
}
