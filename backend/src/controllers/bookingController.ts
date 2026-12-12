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
};
