export class ModelRequestError extends Error {
  constructor(
    readonly status: number,
    readonly retryAfterMs: number | null,
    detail: string,
  ) {
    super(`Model request failed with ${status}: ${detail}`);
  }

  static async fromResponse(response: Response): Promise<ModelRequestError> {
    const retryAfterSeconds = Number(response.headers.get('retry-after') ?? Number.NaN);
    const retryAfterMs = Number.isFinite(retryAfterSeconds) ? retryAfterSeconds * 1000 : null;
    const detail = (await response.text()).slice(0, 300);
    return new ModelRequestError(response.status, retryAfterMs, detail);
  }
}
