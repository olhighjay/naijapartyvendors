/**
 * Expected, user-facing failures raised by the server query modules.
 * Server actions catch these and turn them into `{ ok: false, error, fieldErrors }`.
 */
export class DomainError extends Error {
  readonly field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = "DomainError";
    this.field = field;
  }
}
