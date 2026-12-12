import type { Request, Response } from "express";
import { eventService } from "../services/eventService";
import type { NewEvent } from "../repositories/eventRepository";

/**
 * Translates HTTP requests into event service calls and results into responses.
 * Errors propagate to the central error middleware (Express 5 forwards async rejections).
 */
export const eventController = {
  async create(req: Request, res: Response): Promise<void> {
    const event = await eventService.create(req.body as NewEvent);
    res.status(201).json(event);
  },
};
