import type { ExtractedFact, FactStatus, Topic } from '../extraction/extraction-schema.js';
import type { SourceEntry } from '../ingest/source-entry.js';
import type { FlagCode } from './grounded-fact.js';

const DONE_STATUS = /^(resolved|closed|done|completed?|settled)$/i;
const NEVER_JUST_INFO: Topic[] = [
  'guest_safety',
  'guest_access',
  'compliance',
  'facility_hazard',
  'maintenance',
  'charge_dispute',
];

export function isRecordedDone(entry: SourceEntry): boolean {
  return DONE_STATUS.test(entry.recordedStatus?.trim() ?? '');
}

export function groundStatus(
  { status: labeledStatus, topic }: Pick<ExtractedFact, 'status' | 'topic'>,
  entry: SourceEntry,
): { status: FactStatus; flags: FlagCode[] } {
  const isRecordedOpen = Boolean(entry.recordedStatus?.trim()) && !isRecordedDone(entry);
  if (isRecordedOpen) {
    const isConflict = labeledStatus === 'resolved' || labeledStatus === 'assumed_resolved';
    return { status: 'open', flags: isConflict ? ['status_conflict'] : [] };
  }
  if (isRecordedDone(entry)) {
    return { status: labeledStatus, flags: labeledStatus === 'open' ? ['recorded_done_but_open'] : [] };
  }
  const needsFollowUp = labeledStatus === 'info' && NEVER_JUST_INFO.includes(topic);
  const flags: FlagCode[] = entry.kind === 'event' ? ['missing_status'] : [];
  if (labeledStatus === 'assumed_resolved') flags.push('assumed_resolved');
  return { status: needsFollowUp ? 'open' : labeledStatus, flags };
}
