import { AppError } from "./AppError";

/** An event was created with a code that another event already uses. */
export class EventCodeTakenError extends AppError {
  constructor() {
    super(409, "EVENT_CODE_TAKEN", "Event code is already in use");
  }
}

/** A delete was attempted on an event that still has confirmed bookings. */
export class EventHasConfirmedBookingsError extends AppError {
  constructor() {
    super(409, "EVENT_HAS_CONFIRMED_BOOKINGS", "Event has confirmed bookings and cannot be deleted");
  }
}

/** No event has the requested id. */
export class EventNotFoundError extends AppError {
  constructor() {
    super(404, "EVENT_NOT_FOUND", "Event not found");
  }
}
