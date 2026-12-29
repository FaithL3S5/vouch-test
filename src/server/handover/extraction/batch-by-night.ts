import { shiftMorningOf } from '../ingest/hotel-time.js';
import type { SourceEntry } from '../ingest/source-entry.js';

export function batchByNight(entries: SourceEntry[], timezone: string): SourceEntry[][] {
  const nights = Map.groupBy(entries, ({ isDated, occurredAt }) =>
    isDated ? shiftMorningOf(occurredAt, timezone) : 'undated',
  );
  return [...nights.values()];
}
