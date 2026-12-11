import { AppError } from "./AppError";

/** Registration tried to use an email that already belongs to an account. */
export class EmailTakenError extends AppError {
  constructor() {
    super(409, "EMAIL_TAKEN", "Email is already registered");
  }
}

/** An email/password pair does not match a stored user. */
export class InvalidCredentialsError extends AppError {
  constructor() {
    super(401, "INVALID_CREDENTIALS", "Invalid email or password");
  }
}
