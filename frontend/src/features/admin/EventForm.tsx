import { Dialog } from "radix-ui";
import type { FormEvent } from "react";
import { messageFor } from "../../api/errorMessages";
import { Button } from "../../components/Button";
import { FormAlert } from "../../components/FormAlert";
import { Spinner } from "../../components/Spinner";
import type { FormState } from "../../lib/forms";
import { EventFields } from "./EventFields";
import { isCodeTaken, type EventFormValues } from "./eventSchemas";

interface EventFormProps {
  form: FormState<EventFormValues>;
  withSeats?: boolean;
  /** The submit button's label: "Create event". */
  submitLabel: string;
  /** What it says while the request runs: "Creating…". */
  pendingLabel: string;
  pending: boolean;
  /** Why the last request failed, if it did. */
  error: Error | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

/** The event fields as a drawer's body, with Cancel and the submit button at its foot. */
export function EventForm({ form, withSeats, submitLabel, pendingLabel, pending, error, onSubmit }: EventFormProps) {
  return (
    <form noValidate onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8">
        {/* A taken code is shown on the code field, so it needs no alert of its own. */}
        {error && !isCodeTaken(error) && (
          <div className="mb-6">
            <FormAlert>{messageFor(error)}</FormAlert>
          </div>
        )}
        <EventFields form={form} withSeats={withSeats} />
      </div>
      <footer className="flex justify-end gap-3 border-t border-rule px-6 py-4 sm:px-8">
        <Dialog.Close asChild>
          <Button variant="quiet" disabled={pending}>
            Cancel
          </Button>
        </Dialog.Close>
        <Button type="submit" disabled={pending}>
          {pending ? (
            <>
              <Spinner /> {pendingLabel}
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </footer>
    </form>
  );
}
