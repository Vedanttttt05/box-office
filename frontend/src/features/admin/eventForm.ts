import { z } from "zod";
import type { NewEvent } from "../../api/types";
import { CATEGORIES } from "../../lib/categories";
import { formatPrice } from "../../lib/format";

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
  seats: z
    .string()
    .trim()
    .min(1, "Enter how many seats are on sale")
    .regex(/^\d+$/, BAD_SEATS)
    .transform(Number)
    .refine((seats) => seats >= 1 && seats <= MAX_SEATS, BAD_SEATS),
};

/** A new event's form values, checked and turned into the body of POST /api/events. */
export const newEventSchema = z
  .object(eventFields)
  .refine(({ date, time }) => startOf(date, time).getTime() > Date.now(), {
    message: "Choose a date and time in the future",
    path: ["date"],
  })
  .transform(
    ({ date, time, seats, ...event }): NewEvent => ({
      ...event,
      startsAt: startOf(date, time).toISOString(),
      seatsAvailable: seats,
    }),
  );
