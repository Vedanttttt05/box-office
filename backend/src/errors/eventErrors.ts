import { AppError } from "./AppError";

/** An event was created with a code that another event already uses. */
export class EventCodeTakenError extends AppError {
  constructor() {
    super(409, "EVENT_CODE_TAKEN", "Event code is already in use");
  }
}

/** No event has the requested id. */
export class EventNotFoundError extends AppError {
  constructor() {
    super(404, "EVENT_NOT_FOUND", "Event not found");
  }
}
