import { useId, type ChangeEvent } from "react";
import { TextField } from "../../components/TextField";
import { CATEGORIES, CATEGORY_LABELS, CATEGORY_STOCK } from "../../lib/categories";
import type { FormState } from "../../lib/forms";
import type { EventFormValues } from "./eventSchemas";

interface EventFieldsProps {
  form: FormState<EventFormValues>;
  /** Whether to ask how many seats are on sale; left out when editing, where Add seats changes them. */
  withSeats?: boolean;
}

/** The fields of an event, laid out in the order the form checks them. */
export function EventFields({ form, withSeats = true }: EventFieldsProps) {
  const code = form.field("code");

  return (
    <div className="grid items-start gap-x-4 gap-y-5 sm:grid-cols-6">
      <TextField label="Name" autoComplete="off" className="sm:col-span-4" aria-required {...form.field("name")} />
      <TextField
        label="Event code"
        hint="Shown on tickets"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="sm:col-span-2"
        aria-required
        {...code}
        // Codes are stored in capitals, so they're shown that way as they're typed.
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          event.target.value = event.target.value.toUpperCase();
          code.onChange(event);
        }}
      />
      <CategoryField {...form.field("category")} />
      <TextField label="Venue" autoComplete="off" className="sm:col-span-6" aria-required {...form.field("venue")} />
      <TextField label="Date" type="date" className="sm:col-span-3" aria-required {...form.field("date")} />
      <TextField label="Start time" type="time" className="sm:col-span-3" aria-required {...form.field("time")} />
      <TextField
        label="Ticket price"
        inputMode="decimal"
        autoComplete="off"
        leading="₹"
        className="sm:col-span-3"
        aria-required
        {...form.field("price")}
      />
      {withSeats && (
        <TextField
          label="Seats"
          inputMode="numeric"
          autoComplete="off"
          hint="How many tickets can be booked"
          className="sm:col-span-3"
          aria-required
          {...form.field("seats")}
        />
      )}
    </div>
  );
}

interface CategoryFieldProps {
  name: string;
  value: string;
  error?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

/** The category as chips on their stock colours. Native radios underneath, so arrow keys move between them. */
function CategoryField({ name, value, error, onChange }: CategoryFieldProps) {
  const labelId = useId();
  const errorId = useId();

  return (
    <div className="flex flex-col gap-1.5 sm:col-span-6">
      <span id={labelId} className="text-sm font-semibold">
        Category
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={error ? errorId : undefined}
        aria-invalid={error ? true : undefined}
        aria-required
        className="flex flex-wrap gap-2"
      >
        {CATEGORIES.map((category) => {
          const checked = value === category;
          return (
            <label
              key={category}
              className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 font-semibold transition-colors select-none has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink ${
                checked
                  ? "border-ink bg-ink text-paper"
                  : `bg-paper text-ink hover:border-ink ${error ? "border-signal" : "border-edge"}`
              }`}
            >
              <input
                type="radio"
                name={name}
                value={category}
                checked={checked}
                onChange={onChange}
                className="sr-only"
              />
              <span aria-hidden="true" className={`size-2.5 rounded-full ${CATEGORY_STOCK[category]}`} />
              {CATEGORY_LABELS[category]}
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errorId} className="text-sm text-signal">
          {error}
        </p>
      )}
    </div>
  );
}
