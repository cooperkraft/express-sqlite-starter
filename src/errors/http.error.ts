// Throw from a service to send a specific status. errorHandler reads err.status.
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export const notFound = (message = 'Not found') => new HttpError(404, message);
export const badRequest = (message = 'Bad request') => new HttpError(400, message);
