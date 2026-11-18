/** Thrown anywhere in a request; the error handler turns it into `{ error: { code, message } }`. */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what: string, code = "NOT_FOUND") => new HttpError(404, code, `${what} not found`);
