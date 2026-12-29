import { readFileSync } from 'node:fs';
import type { ExtractedFact } from '../../../src/server/handover/extraction/extraction-schema.js';
import type { GroundedFact } from '../../../src/server/handover/grounding/grounded-fact.js';
import type { HandoverRequest } from '../../../src/server/handover/handover-request.js';
import type { SourceEntry } from '../../../src/server/handover/ingest/source-entry.js';

export function sampleRequest(morningDate: string): HandoverRequest {
  const { hotel, events } = JSON.parse(readFileSync('data/events.json', 'utf8'));
  return { hotel, events, proseText: readFileSync('data/night-logs.md', 'utf8'), morningDate };
}

export function makeEntry(overrides: Partial<SourceEntry> = {}): SourceEntry {
  return {
    id: 'e1',
    kind: 'event',
    occurredAt: Date.parse('2026-05-30T01:00:00+08:00'),
    isDated: true,
    text: 'Lamp broken in room 101.',
    type: 'maintenance',
    room: '101',
    guest: null,
    recordedStatus: 'unresolved',
    ...overrides,
  };
}

export function makeLabel(overrides: Partial<ExtractedFact> = {}): ExtractedFact {
  return {
    entryId: 'e1',
    issue: 'lamp',
    rooms: ['101'],
    topic: 'maintenance',
    status: 'open',
    isGuestBlocked: false,
    summary: '',
    quote: 'Lamp broken in room 101.',
    isTranslated: false,
    concerns: [],
    ...overrides,
  };
}

export function makeFact(at: string, overrides: Partial<GroundedFact> = {}): GroundedFact {
  const entry = makeEntry({ id: at, occurredAt: Date.parse(`2026-05-${at}:00+08:00`) });
  return {
    entry,
    issue: 'lamp',
    rooms: ['101'],
    topic: 'maintenance',
    status: 'open',
    text: entry.text,
    isTranslated: false,
    flags: [],
    ...overrides,
  };
}
