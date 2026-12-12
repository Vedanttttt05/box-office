import { AppError } from "./AppError";

/** A booking asked for more tickets than the event has seats left. */
export class NotEnoughSeatsError extends AppError {
  constructor() {
    super(409, "NOT_ENOUGH_SEATS", "Not enough seats available");
  }
}

/** A booking was attempted for an event whose start time has passed. */
export class EventAlreadyStartedError extends AppError {
  constructor() {
    super(409, "EVENT_ALREADY_STARTED", "Event has already started");
  }
}
