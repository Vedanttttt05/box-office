import type { Request, Response } from "express";
import { bookingService } from "../services/bookingService";
import type { BookTicketsInput } from "../validation/bookingSchemas";

/**
 * Translates booking requests into booking service calls and results into responses.
 * Errors propagate to the central error middleware (Express 5 forwards async rejections).
 */
export const bookingController = {
  async book(req: Request, res: Response): Promise<void> {
    // requireAuth in the route guarantees req.user; validateBody(bookTicketsSchema) checked the body.
    const { tickets } = req.body as BookTicketsInput;
    const booking = await bookingService.book(req.user!.id, req.params.id as string, tickets);
    res.status(201).json(booking);
  },

  async listMine(req: Request, res: Response): Promise<void> {
    // requireAuth in the route guarantees req.user.
    const bookings = await bookingService.listMine(req.user!.id);
    res.status(200).json(bookings);
  },

  async cancel(req: Request, res: Response): Promise<void> {
    // requireAuth in the route guarantees req.user.
    const booking = await bookingService.cancel(req.user!.id, req.params.id as string);
    res.status(200).json(booking);
  },
};
