import { AppError } from "./AppError";

/** A booking asked for more tickets than the event has seats left. */
export class NotEnoughSeatsError extends AppError {
  constructor() {
    super(409, "NOT_ENOUGH_SEATS", "Not enough seats available");
  }
}
