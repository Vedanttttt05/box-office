import { AppError } from "./AppError";

/** The request body parsed, but its contents break a validation rule. */
export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, "VALIDATION_ERROR", message);
  }
}

/** The request claimed to be JSON but could not be parsed. */
export class MalformedJsonError extends AppError {
  constructor() {
    super(400, "MALFORMED_JSON", "Request body is not valid JSON");
  }
}
