import { z } from "zod";
import { ApiError } from "../../api/client";
import type { Event, EventUpdate, NewEvent } from "../../api/types";
import { CATEGORIES } from "../../lib/categories";
import { formatPrice } from "../../lib/format";
import { focusField, type FormState } from "../../lib/forms";

/** What the event form holds while it's filled in: text, as typed. */
export interface EventFormValues extends Record<string, string> {
  name: string;
  code: string;
  /** A Category, or "" until one is chosen. */
  category: string;
  venue: string;
  /** YYYY-MM-DD, from a date input. */
  date: string;
  /** HH:MM, from a time input. */
  time: string;
  price: string;
  seats: string;
}

export const EMPTY_EVENT: EventFormValues = {
  name: "",
  code: "",
  category: "",
  venue: "",
  date: "",
  time: "",
  price: "",
  seats: "",
};

/** The largest price the API takes (backend/src/validation/eventSchemas.ts: DECIMAL(10, 2)). */
const MAX_PRICE = 99_999_999.99;
/** The most seats the API takes (an Int column). */
const MAX_SEATS = 2_147_483_647;

const BAD_PRICE = "Enter an amount like 1200 or 1499.50";
const BAD_SEATS = "Enter a whole number of seats, at least 1";

/** The start the date and time inputs describe, in the viewer's time zone. */
function startOf(date: string, time: string): Date {
  return new Date(`${date}T${time}`);
}

const twoDigits = (value: number) => String(value).padStart(2, "0");

/** The form's values for an event as it is: its start as a local date and time, its price as typed money. */
export function formValuesOf(event: Event): EventFormValues {
  const start = new Date(event.startsAt);
  return {
    name: event.name,
    code: event.code,
    category: event.category,
    venue: event.venue,
    date: `${start.getFullYear()}-${twoDigits(start.getMonth() + 1)}-${twoDigits(start.getDate())}`,
    time: `${twoDigits(start.getHours())}:${twoDigits(start.getMinutes())}`,
    price: Number.isInteger(event.price) ? String(event.price) : event.price.toFixed(2),
    seats: String(event.seatsAvailable),
  };
}

/** A whole number of seats from 1 up to what the API takes; `empty` says what to enter when blank. */
const seatCount = (empty: string) =>
  z
    .string()
    .trim()
    .min(1, empty)
    .regex(/^\d+$/, BAD_SEATS)
    .transform(Number)
    .refine((seats) => seats >= 1 && seats <= MAX_SEATS, BAD_SEATS);

/**
 * The backend's rules for an event, field by field in the form's order, with
 * messages that say how to fix each.
 */
const eventFields = {
  name: z.string().trim().min(1, "Enter the event’s name"),
  code: z
    .string()
    .trim()
    .min(1, "Enter a code for the event")
    .transform((code) => code.toUpperCase()),
  category: z.enum(CATEGORIES, { error: "Choose a category" }),
  venue: z.string().trim().min(1, "Enter the venue"),
  date: z.string().min(1, "Choose the date"),
  time: z.string().min(1, "Choose the start time"),
  price: z
    .string()
    .trim()
    .min(1, "Enter a ticket price, or 0 if it’s free")
    .regex(/^\d+(\.\d{1,2})?$/, BAD_PRICE)
    .transform(Number)
    .refine((price) => price <= MAX_PRICE, `Enter a price up to ${formatPrice(MAX_PRICE)}`),
  seats: seatCount("Enter how many seats are on sale"),
};

/** The body of POST /api/events/:id/add-seats, from the Add seats form. */
export const addSeatsSchema = z.object({ seats: seatCount("Enter how many seats to add") });

const eventSchema = z.object(eventFields);

const IN_THE_FUTURE = { message: "Choose a date and time in the future", path: ["date"] };

/** A new event's form values, checked and turned into the body of POST /api/events. */
export const newEventSchema = eventSchema
  .refine(({ date, time }) => startOf(date, time).getTime() > Date.now(), IN_THE_FUTURE)
  .transform(
    ({ date, time, seats, ...event }): NewEvent => ({
      ...event,
      startsAt: startOf(date, time).toISOString(),
      seatsAvailable: seats,
    }),
  );

/**
 * An edited event's form values, checked and turned into the body of
 * PUT /api/events/:id: only the fields that differ from `original`. Seats aren't
 * edited here. A start left as it was isn't checked against the clock, so an
 * event about to begin can still have its other details corrected.
 */
export function editEventSchema(original: Event) {
  const unchangedStart = (start: Date) => start.getTime() === Date.parse(original.startsAt);

  return eventSchema
    .omit({ seats: true })
    .refine(({ date, time }) => {
      const start = startOf(date, time);
      return unchangedStart(start) || start.getTime() > Date.now();
    }, IN_THE_FUTURE)
    .transform(({ date, time, ...edited }): EventUpdate => {
      const changes: EventUpdate = {};
      if (edited.name !== original.name) {
        changes.name = edited.name;
      }
      if (edited.code !== original.code) {
        changes.code = edited.code;
      }
      if (edited.category !== original.category) {
        changes.category = edited.category;
      }
      if (edited.venue !== original.venue) {
        changes.venue = edited.venue;
      }
      const start = startOf(date, time);
      if (!unchangedStart(start)) {
        changes.startsAt = start.toISOString();
      }
      if (edited.price !== original.price) {
        changes.price = edited.price;
      }
      return changes;
    });
}

/** Whether a request failed because another event already has the code. */
export function isCodeTaken(error: unknown): boolean {
  return error instanceof ApiError && error.code === "EVENT_CODE_TAKEN";
}

/** For a request that failed: a taken code is shown on the code field, which takes focus. */
export function showCodeTaken(error: unknown, form: FormState<EventFormValues>, formElement: HTMLFormElement) {
  if (isCodeTaken(error)) {
    form.setErrors({ code: "Another event already uses this code" });
    focusField(formElement, "code");
  }
}
