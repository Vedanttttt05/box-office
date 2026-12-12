import type { Request, Response } from "express";
import { eventService } from "../services/eventService";
import type { AddSeatsInput, CreateEventInput, SearchEventsQuery, UpdateEventInput } from "../validation/eventSchemas";

/**
 * Translates HTTP requests into event service calls and results into responses.
 * Errors propagate to the central error middleware (Express 5 forwards async rejections).
 */
export const eventController = {
  async list(_req: Request, res: Response): Promise<void> {
    const events = await eventService.listUpcoming();
    res.status(200).json(events);
  },

  async search(_req: Request, res: Response): Promise<void> {
    // Already checked and converted by validateQuery(searchEventsSchema) in the route.
    const filters = res.locals.query as SearchEventsQuery;
    const events = await eventService.search(filters);
    res.status(200).json(events);
  },

  async create(req: Request, res: Response): Promise<void> {
    // Already checked by validateBody(createEventSchema) in the route.
    const event = await eventService.create(req.body as CreateEventInput);
    res.status(201).json(event);
  },

  async update(req: Request, res: Response): Promise<void> {
    // Already checked by validateBody(updateEventSchema) in the route.
    const event = await eventService.update(req.params.id as string, req.body as UpdateEventInput);
    res.status(200).json(event);
  },

  async delete(req: Request, res: Response): Promise<void> {
    await eventService.delete(req.params.id as string);
    res.status(204).end();
  },

  async addSeats(req: Request, res: Response): Promise<void> {
    // Already checked by validateBody(addSeatsSchema) in the route.
    const { seats } = req.body as AddSeatsInput;
    const event = await eventService.addSeats(req.params.id as string, seats);
    res.status(200).json(event);
  },
};
