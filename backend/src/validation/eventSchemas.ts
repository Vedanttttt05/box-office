import { z } from "zod";
import { EventCategory } from "../generated/prisma/enums";

const CATEGORIES = Object.values(EventCategory);
const BAD_CATEGORY = `Category must be one of ${CATEGORIES.join(", ")}`;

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
  category: z.enum(EventCategory, { error: BAD_CATEGORY }),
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

/**
 * Body of PUT /api/events/:id. A partial update: fields left out keep their
 * current values, fields sent follow the same rules as on create.
 */
export const updateEventSchema = createEventSchema
  .partial()
  .refine((fields) => Object.keys(fields).length > 0, "At least one field must be provided");

export type UpdateEventInput = z.infer<typeof updateEventSchema>;

/** The largest value an Int (PostgreSQL integer) column can hold. */
const MAX_INT = 2_147_483_647;
const BAD_ADDED_SEATS = "Seats must be a whole number of at least 1";

/** Body of POST /api/events/:id/add-seats: how many seats to add. */
export const addSeatsSchema = z.object({
  seats: z
    .int({ error: BAD_ADDED_SEATS })
    .min(1, BAD_ADDED_SEATS)
    .max(MAX_INT, `Seats must not exceed ${MAX_INT}`),
});

export type AddSeatsInput = z.infer<typeof addSeatsSchema>;

/** "YYYY-MM-DD" with no time part. */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * One query-string parameter. Left out or empty means "no filter";
 * given more than once (which arrives as an array) is an error.
 */
const queryParam = <T extends z.ZodType>(field: string, schema: T) =>
  z.preprocess((value, ctx) => {
    if (Array.isArray(value)) {
      ctx.issues.push({ code: "custom", message: `${field} must be a single value`, input: value });
      return z.NEVER;
    }
    return value === "" ? undefined : value;
  }, schema.optional());

/** An ISO 8601 date (YYYY-MM-DD) or date-time with a zone, e.g. 2027-03-01T19:00:00Z. */
const isoDateOrDateTime = (field: string) =>
  z.union([z.iso.date(), z.iso.datetime({ offset: true })], {
    error: `${field} must be a valid ISO 8601 date or date-time`,
  });

const nonNegativeNumber = (field: string) => {
  const message = `${field} must be a number of 0 or more`;
  return z.coerce.number({ error: message }).min(0, message);
};

/**
 * Query of GET /api/events/search. Every filter is optional; parameters are
 * checked in order, then the ranges are checked once each end is valid.
 */
export const searchEventsSchema = z
  .object({
    name: queryParam("name", z.string()),
    venue: queryParam("venue", z.string()),
    category: queryParam("category", z.enum(EventCategory, { error: BAD_CATEGORY })),
    // A bare date for from means the start of that day (UTC).
    from: queryParam("from", isoDateOrDateTime("from").transform((value) => new Date(value))),
    // A bare date for to covers that whole day (UTC).
    to: queryParam(
      "to",
      isoDateOrDateTime("to").transform(
        (value) => new Date(DATE_ONLY.test(value) ? `${value}T23:59:59.999Z` : value),
      ),
    ),
    minPrice: queryParam("minPrice", nonNegativeNumber("minPrice")),
    maxPrice: queryParam("maxPrice", nonNegativeNumber("maxPrice")),
  })
  .refine(({ from, to }) => !from || !to || from <= to, "from must not be after to")
  .refine(
    ({ minPrice, maxPrice }) => minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    "minPrice must not be greater than maxPrice",
  );

export type SearchEventsQuery = z.infer<typeof searchEventsSchema>;
