import { AppError } from "./AppError";

/** The request body parsed, but its contents break a validation rule. */
export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, "VALIDATION_ERROR", message);
  }
}

/** No route handles the request's method and path. */
export class RouteNotFoundError extends AppError {
  constructor() {
    super(404, "ROUTE_NOT_FOUND", "Route not found");
  }
}

/** The request claimed to be JSON but could not be parsed. */
export class MalformedJsonError extends AppError {
  constructor() {
    super(400, "MALFORMED_JSON", "Request body is not valid JSON");
  }
}
