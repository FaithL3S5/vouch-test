import type { Concern, FactStatus, Topic } from '../extraction/extraction-schema.js';
import type { SourceEntry } from '../ingest/source-entry.js';

export type FlagCode =
  | Concern
  | 'not_understood'
  | 'quote_mismatch'
  | 'room_unverified'
  | 'translation_unverified'
  | 'name_unverified'
  | 'missing_status'
  | 'missing_description'
  | 'status_conflict'
  | 'recorded_done_but_open'
  | 'assumed_resolved'
  | 'resolution_place_unclear'
  | 'undated';

export interface GroundedFact {
  entry: SourceEntry;
  issue: string;
  rooms: string[];
  topic: Topic;
  status: FactStatus;
  text: string;
  isTranslated: boolean;
  flags: FlagCode[];
}
