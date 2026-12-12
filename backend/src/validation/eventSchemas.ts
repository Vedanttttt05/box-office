import { z } from "zod";
import { EventCategory } from "../generated/prisma/enums";

const CATEGORIES = Object.values(EventCategory);

const BAD_START = "Start time must be a valid ISO 8601 date-time";
const BAD_PRICE = "Price must be a number of 0 or more";
const BAD_SEATS = "Seats available must be a whole number of at least 1";

/** The largest value a DECIMAL(10, 2) column can hold. */
const MAX_PRICE = 99_999_999.99;

/** A string that must still have content once surrounding whitespace is trimmed. */
const requiredText = (message: string) => z.string({ error: message }).trim().min(1, message);

/**
 * Body of POST /api/events. Fields are checked in order, so the first
 * failing one (code, name, venue, category, startsAt, price, seats) is reported.
 */
export const createEventSchema = z.object({
  // Stored uppercased, so "rock-2027" and "ROCK-2027" are the same code.
  code: requiredText("Code is required").toUpperCase(),
  name: requiredText("Name is required"),
  venue: requiredText("Venue is required"),
  category: z.enum(EventCategory, { error: `Category must be one of ${CATEGORIES.join(", ")}` }),
  startsAt: z.iso
    .datetime({ offset: true, error: BAD_START })
    .refine((value) => new Date(value).getTime() > Date.now(), "Start time must be in the future"),
  // Stored as DECIMAL(10, 2), so anything finer than cents would be silently rounded.
  price: z
    .number({ error: BAD_PRICE })
    .min(0, BAD_PRICE)
    .max(MAX_PRICE, `Price must not exceed ${MAX_PRICE}`)
    .multipleOf(0.01, "Price must have at most 2 decimal places"),
  seatsAvailable: z.int({ error: BAD_SEATS }).min(1, BAD_SEATS),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
