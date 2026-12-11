import { AppError } from "./AppError";

/** Registration tried to use an email that already belongs to an account. */
export class EmailTakenError extends AppError {
  constructor() {
    super(409, "EMAIL_TAKEN", "Email is already registered");
  }
}

/** A protected route was called without a Bearer token. */
export class AuthRequiredError extends AppError {
  constructor() {
    super(401, "AUTH_REQUIRED", "Authentication required");
  }
}

/** A Bearer token was sent but is malformed, wrongly signed or expired. */
export class InvalidTokenError extends AppError {
  constructor() {
    super(401, "INVALID_TOKEN", "Invalid or expired token");
  }
}

/** The signed-in user's role is not allowed to use this route. */
export class ForbiddenError extends AppError {
  constructor() {
    super(403, "FORBIDDEN", "You do not have permission to perform this action");
  }
}

/** An email/password pair does not match a stored user. */
export class InvalidCredentialsError extends AppError {
  constructor() {
    super(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
}
