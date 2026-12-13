import { Dialog, DropdownMenu } from "radix-ui";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import type { Event } from "../../api/types";
import { Drawer } from "../../components/Drawer";
import { useFormState } from "../../lib/forms";
import { useToast } from "../../toast/ToastContext";
import { AddSeatsDialog } from "./AddSeatsDialog";
import { DeleteEventDialog } from "./DeleteEventDialog";
import { EventForm } from "./EventForm";
import { editEventSchema, formValuesOf, showCodeTaken } from "./eventSchemas";
import { useUpdateEvent } from "./queries";

/** One event's actions, in a menu at the end of its row, and the drawers and dialogs they open. */
export function EventActions({ event }: { event: Event }) {
  const [editing, setEditing] = useState(false);
  const [addingSeats, setAddingSeats] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  // Set when an item opens a dialog, so the closing menu doesn't pull focus back to its button.
  const openingDialog = useRef(false);

  const open = (show: (open: boolean) => void) => () => {
    openingDialog.current = true;
    show(true);
  };

  // Once a dialog closes, back to the button that opened the menu.
  const returnFocus = (focusEvent: globalThis.Event) => {
    focusEvent.preventDefault();
    trigger.current?.focus();
  };

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <button
            ref={trigger}
            type="button"
            aria-label={`Actions for ${event.name}`}
            className="grid size-9 place-items-center rounded-control text-ink-soft transition-colors hover:bg-mist hover:text-ink data-[state=open]:bg-mist data-[state=open]:text-ink"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 fill-current">
              <circle cx="4.5" cy="10" r="1.5" />
              <circle cx="10" cy="10" r="1.5" />
              <circle cx="15.5" cy="10" r="1.5" />
            </svg>
          </button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={6}
            onCloseAutoFocus={(focusEvent) => {
              if (openingDialog.current) {
                openingDialog.current = false;
                focusEvent.preventDefault();
              }
            }}
            className="z-50 min-w-52 origin-(--radix-dropdown-menu-content-transform-origin) rounded-panel border border-rule bg-paper p-1.5 shadow-float data-[state=open]:animate-pop-in"
          >
            <MenuItem onSelect={open(setEditing)} icon={<path d="M12.5 4.5 15.5 7.5 7.5 15.5H4.5v-3Z" />}>
              Edit event
            </MenuItem>
            <MenuItem
              onSelect={open(setAddingSeats)}
              icon={<path d="M5.5 10V5.5a1.5 1.5 0 0 1 1.5-1.5h6a1.5 1.5 0 0 1 1.5 1.5V10M3.5 10h13v3.5h-13ZM5.5 13.5V16M14.5 13.5V16" />}
            >
              Add seats
            </MenuItem>
            <DropdownMenu.Separator className="mx-1.5 my-1.5 h-px bg-rule" />
            <MenuItem
              danger
              onSelect={open(setDeleting)}
              icon={<path d="M4 6h12M8.5 6V4.5h3V6M5.75 6l.75 9.5h7l.75-9.5M8.75 9v4M11.25 9v4" />}
            >
              Delete event
            </MenuItem>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>

      <Dialog.Root open={editing} onOpenChange={setEditing}>
        {/* Rendered only while open, so each opening starts from the event as it is now. */}
        {editing && <EditEventDrawer event={event} onDone={() => setEditing(false)} onCloseAutoFocus={returnFocus} />}
      </Dialog.Root>

      <Dialog.Root open={addingSeats} onOpenChange={setAddingSeats}>
        {addingSeats && (
          <AddSeatsDialog event={event} onDone={() => setAddingSeats(false)} onCloseAutoFocus={returnFocus} />
        )}
      </Dialog.Root>

      {deleting && (
        <DeleteEventDialog event={event} onClose={() => setDeleting(false)} onCloseAutoFocus={returnFocus} />
      )}
    </>
  );
}

interface MenuItemProps {
  onSelect: () => void;
  /** For an action that destroys something: printed in signal red. */
  danger?: boolean;
  /** The paths of a 20 × 20 line icon. */
  icon: ReactNode;
  children: ReactNode;
}

function MenuItem({ onSelect, danger = false, icon, children }: MenuItemProps) {
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      className={`flex cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-sm font-semibold outline-none select-none ${
        danger ? "text-signal data-highlighted:bg-signal/8" : "data-highlighted:bg-mist"
      }`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className={`size-4.5 fill-none stroke-current ${danger ? "" : "text-ink-soft"}`}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon}
      </svg>
      {children}
    </DropdownMenu.Item>
  );
}

interface EditEventDrawerProps {
  event: Event;
  onDone: () => void;
  onCloseAutoFocus: (event: globalThis.Event) => void;
}

function EditEventDrawer({ event, onDone, onCloseAutoFocus }: EditEventDrawerProps) {
  const form = useFormState(formValuesOf(event));
  const update = useUpdateEvent(event.id);
  const toast = useToast();

  function handleSubmit(submit: FormEvent<HTMLFormElement>) {
    submit.preventDefault();
    const formElement = submit.currentTarget;
    const changes = form.validate(editEventSchema(event), formElement);
    if (!changes) {
      return;
    }
    // Nothing to send: the event is already as the form says.
    if (Object.keys(changes).length === 0) {
      onDone();
      return;
    }
    update.mutate(changes, {
      onSuccess: () => {
        toast("Changes saved");
        onDone();
      },
      onError: (error) => showCodeTaken(error, form, formElement),
    });
  }

  return (
    <Drawer
      title="Edit event"
      description="Changes apply straight away, including to tickets already booked."
      busy={update.isPending}
      onCloseAutoFocus={onCloseAutoFocus}
    >
      <EventForm
        form={form}
        withSeats={false}
        submitLabel="Save changes"
        pendingLabel="Saving…"
        pending={update.isPending}
        error={update.error}
        onSubmit={handleSubmit}
      />
    </Drawer>
  );
}
