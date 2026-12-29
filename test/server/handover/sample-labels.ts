import type { ExtractedFact } from '../../../src/server/handover/extraction/extraction-schema.js';
import type { SourceEntry } from '../../../src/server/handover/ingest/source-entry.js';
import { makeLabel } from './fixtures.js';

type Label = Pick<ExtractedFact, 'issue' | 'topic' | 'status'> & Partial<ExtractedFact>;

const LABELS_BY_TEXT: [RegExp, Label][] = [
  [/^Passport not scanned/, { issue: 'scan-204', topic: 'compliance', status: 'open' }],
  [
    /^Immigration scanner/,
    {
      issue: 'scanner',
      topic: 'compliance',
      status: 'open',
      rooms: ['204', '207', '210', '211'],
    },
  ],
  [/^Guaranteed booking/, { issue: 'no-show', topic: 'charge_decision', status: 'open' }],
  [
    /^312/,
    {
      issue: 'no-show',
      topic: 'charge_decision',
      status: 'resolved',
      summary: 'The 312 no-show was charged for one night and this is settled.',
      isTranslated: true,
    },
  ],
  [/^Re: the no-show/, { issue: 'no-show', topic: 'charge_dispute', status: 'open' }],
  [/leak/i, { issue: 'leak', topic: 'facility_hazard', status: 'open', rooms: ['215'] }],
  [/deposit issue|^Card declined/, { issue: 'deposit-309', topic: 'deposit', status: 'open' }],
  [/^Guest checks out tomorrow/, { issue: 'deposit', topic: 'deposit', status: 'open' }],
  [
    /205 had the door ajar/,
    { issue: 'empty-205', topic: 'occupancy_discrepancy', status: 'open', rooms: ['205'] },
  ],
  [
    /^208/,
    {
      issue: 'safe-208',
      topic: 'maintenance',
      status: 'open',
      rooms: ['208'],
      isGuestBlocked: true,
      summary: 'The 208 guest cannot open the safe and leaves early tomorrow.',
      isTranslated: true,
    },
  ],
  [/cracked basin/, { issue: 'basin', topic: 'charge_decision', status: 'open' }],
  [/^Holding a parcel/, { issue: 'parcel', topic: 'held_item', status: 'open' }],
];

export async function labelSample(entries: SourceEntry[]): Promise<ExtractedFact[]> {
  return entries.map((entry) => {
    const label = LABELS_BY_TEXT.find(([pattern]) => pattern.test(entry.text))?.[1] ?? {
      issue: `issue-${entry.id}`,
      topic: 'other' as const,
      status: entry.recordedStatus === 'resolved' ? ('resolved' as const) : ('open' as const),
    };
    const rooms = (label.rooms ?? []).filter((room) => entry.text.includes(room));
    const isDone = entry.recordedStatus === 'resolved' && label.topic === 'facility_hazard';
    return makeLabel({
      entryId: entry.id,
      quote: entry.text,
      ...label,
      status: isDone ? 'resolved' : label.status,
      rooms,
    });
  });
}
