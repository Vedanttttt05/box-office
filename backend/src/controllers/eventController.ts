import type { Request, Response } from "express";
import { eventService } from "../services/eventService";
import type { CreateEventInput } from "../validation/eventSchemas";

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
    const events = await eventService.listUpcoming();
    res.status(200).json(events);
  },

  async create(req: Request, res: Response): Promise<void> {
    // Already checked by validateBody(createEventSchema) in the route.
    const event = await eventService.create(req.body as CreateEventInput);
    res.status(201).json(event);
  },
};
