import type { SourceEntry } from '../ingest/source-entry.js';
import type { ExtractedFact } from './extraction-schema.js';

export const ENTRY_LABELER = Symbol('ENTRY_LABELER');

export interface EntryLabeler {
  readonly model: string;
  label(entries: SourceEntry[], knownFacts: ExtractedFact[]): Promise<ExtractedFact[]>;
}
