import type { Handover } from '../../shared/handover';

export interface HotelFeed {
  hotel: { id: string; name: string; timezone: string };
  events: { timestamp: string }[];
  proseText: string;
}

export function fetchSampleFeed(signal: AbortSignal): Promise<HotelFeed> {
  return requestJson('/sample', { signal });
}

export function fetchHandover(
  feed: HotelFeed,
  morningDate: string,
  signal: AbortSignal,
): Promise<Handover> {
  return requestJson('/handover', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...feed, morningDate }),
    signal,
  });
}

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const body = await response.json().catch(() => null);
  if (!response.ok || body === null) {
    const reason = body?.error ?? body?.message ?? 'The server did not respond as expected.';
    throw new Error(body?.requestId ? `${reason} (request ${body.requestId})` : reason);
  }
  return body;
}
