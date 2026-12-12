import { AppError } from "./AppError";

/** A booking asked for more tickets than the event has seats left. */
export class NotEnoughSeatsError extends AppError {
  constructor() {
    super(409, "NOT_ENOUGH_SEATS", "Not enough seats available");
  }
}

/** No booking has the requested id, or it belongs to another user (reported alike on purpose). */
export class BookingNotFoundError extends AppError {
  constructor() {
    super(404, "BOOKING_NOT_FOUND", "Booking not found");
  }
}

/** A cancel was attempted on a booking that is already cancelled. */
export class BookingAlreadyCancelledError extends AppError {
  constructor() {
    super(409, "BOOKING_ALREADY_CANCELLED", "Booking is already cancelled");
  }
}

/** A booking was attempted for an event whose start time has passed. */
export class EventAlreadyStartedError extends AppError {
  constructor() {
    super(409, "EVENT_ALREADY_STARTED", "Event has already started");
  }
}
