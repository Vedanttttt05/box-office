/**
 * Base class for every error the API reports to clients on purpose.
 * The central error middleware renders it as `{ error: { code, message } }`.
 */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}
