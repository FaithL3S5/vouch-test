import type { HandoverRequest, HotelEvent } from '../handover-request.js';
import { morningCutoff } from './hotel-time.js';
import { parseProseLog } from './prose-log.js';
import type { SourceEntry } from './source-entry.js';

export interface CollectedEntries {
  entries: SourceEntry[];
  excludedCount: number;
  warnings: string[];
}

export function collectEntries(request: HandoverRequest): CollectedEntries {
  const { morningDate, hotel } = request;
  const warnings: string[] = [];
  const all = [
    ...eventEntries(request.events, warnings),
    ...proseEntries(request.proseText, morningDate, hotel.timezone, warnings),
  ];
  const cutoff = morningCutoff(morningDate, hotel.timezone);
  const entries = all
    .filter(({ occurredAt }) => occurredAt <= cutoff)
    .sort((a, b) => a.occurredAt - b.occurredAt);
  return { entries, excludedCount: all.length - entries.length, warnings };
}

function eventEntries(events: HotelEvent[], warnings: string[]): SourceEntry[] {
  const contentById = new Map<string, string>();
  const entries: SourceEntry[] = [];
  for (const event of events) {
    const content = JSON.stringify(event);
    if (contentById.get(event.id) === content) continue;
    const id = uniqueId(event.id, contentById);
    if (id !== event.id) {
      warnings.push(`Event ID ${event.id} is used by different entries; one is shown as ${id}.`);
    }
    contentById.set(id, content);
    entries.push(toEventEntry(event, id));
  }
  return entries;
}

function uniqueId(id: string, taken: Map<string, string>): string {
  let candidate = id;
  for (let copy = 2; taken.has(candidate); copy += 1) candidate = `${id}#${copy}`;
  return candidate;
}

function toEventEntry(event: HotelEvent, id: string): SourceEntry {
  return {
    id,
    kind: 'event',
    occurredAt: Date.parse(event.timestamp),
    isDated: true,
    text: event.description,
    type: event.type ?? null,
    room: event.room ?? null,
    guest: event.guest ?? null,
    recordedStatus: event.status ?? null,
  };
}

function proseEntries(
  proseText: string,
  referenceDate: string,
  timezone: string,
  warnings: string[],
): SourceEntry[] {
  const nights = parseProseLog(proseText, referenceDate);
  if (nights.some(({ morningDate }) => morningDate === null)) {
    warnings.push('Part of the written log has no readable date, so its night is unknown.');
  }
  const countByNight = new Map<string, number>();
  return nights.flatMap(({ morningDate, excerpts }) => {
    const night = morningDate ?? 'undated';
    return excerpts.map((text) => {
      const position = (countByNight.get(night) ?? 0) + 1;
      countByNight.set(night, position);
      return {
        id: `log_${night}_${position}`,
        kind: 'prose' as const,
        occurredAt: morningDate ? morningCutoff(morningDate, timezone) - 1 : 0,
        isDated: morningDate !== null,
        text,
        type: null,
        room: null,
        guest: null,
        recordedStatus: null,
      };
    });
  });
}
