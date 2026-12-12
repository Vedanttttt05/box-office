import type { Request, Response } from "express";
import { eventService } from "../services/eventService";
import type { CreateEventInput } from "../validation/eventSchemas";
import type { EventSearchFilters } from "../repositories/eventRepository";

/** Search parameters as they arrive in the query string. */
type SearchQuery = Omit<EventSearchFilters, "from" | "to" | "minPrice" | "maxPrice"> & {
  from?: string;
  to?: string;
  minPrice?: string;
  maxPrice?: string;
};

const toNumber = (value: string | undefined) => (value === undefined ? undefined : Number(value));

/** "YYYY-MM-DD" with no time part. */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** A `to` given as a bare date covers that whole day (UTC). */
const parseTo = (to: string) => new Date(DATE_ONLY.test(to) ? `${to}T23:59:59.999Z` : to);

/**
 * Translates HTTP requests into event service calls and results into responses.
 * Errors propagate to the central error middleware (Express 5 forwards async rejections).
 */
export const eventController = {
  async list(_req: Request, res: Response): Promise<void> {
    const events = await eventService.listUpcoming();
    res.status(200).json(events);
  },

  async search(req: Request, res: Response): Promise<void> {
    // Not validated yet: query values are trusted to be plain strings.
    const { name, venue, category, from, to, minPrice, maxPrice } = req.query as SearchQuery;
    const events = await eventService.search({
      name,
      venue,
      category,
      from: from === undefined ? undefined : new Date(from),
      to: to === undefined ? undefined : parseTo(to),
      minPrice: toNumber(minPrice),
      maxPrice: toNumber(maxPrice),
    });
    res.status(200).json(events);
  },

  async create(req: Request, res: Response): Promise<void> {
    // Already checked by validateBody(createEventSchema) in the route.
    const event = await eventService.create(req.body as CreateEventInput);
    res.status(201).json(event);
  },
};
