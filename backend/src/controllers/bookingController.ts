import type { Request, Response } from "express";
import { bookingService } from "../services/bookingService";

/**
 * Translates booking requests into booking service calls and results into responses.
 * Errors propagate to the central error middleware (Express 5 forwards async rejections).
 */
export const bookingController = {
  async book(req: Request, res: Response): Promise<void> {
    // requireAuth in the route guarantees req.user.
    const booking = await bookingService.book(req.user!.id, req.params.id as string, req.body.tickets);
    res.status(201).json(booking);
  },
};
