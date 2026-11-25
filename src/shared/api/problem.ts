import type { components } from './generated/schema';

export type ProblemDetails = components['schemas']['ProblemDetails'];

/** Error thrown by the API layer. UI code branches on `code`, never on `title`. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly problem?: ProblemDetails,
  ) {
    super(problem?.title ?? `HTTP ${status}`);
    this.name = 'ApiError';
  }
}

export function isProblemDetails(value: unknown): value is ProblemDetails {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as ProblemDetails).code === 'string' &&
    typeof (value as ProblemDetails).status === 'number'
  );
}

export function toApiError(status: number, body: unknown): ApiError {
  return isProblemDetails(body) ? new ApiError(status, body.code, body) : new ApiError(status, `HTTP_${status}`);
}
