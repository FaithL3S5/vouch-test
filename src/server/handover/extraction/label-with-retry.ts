import { setTimeout as sleep } from 'node:timers/promises';
import type { SourceEntry } from '../ingest/source-entry.js';
import type { EntryLabeler } from './entry-labeler.js';
import type { ExtractedFact } from './extraction-schema.js';
import { ModelRequestError } from './model-request-error.js';

const MAX_QUOTA_WAITS = 3;
const DEFAULT_QUOTA_WAIT_MS = 15_000;
const LONGEST_QUOTA_WAIT_MS = 60_000;

export type RetryListener = (reason: 'quota' | 'error', waitMs: number, error: unknown) => void;

export async function labelWithRetry(
  labeler: EntryLabeler,
  entries: SourceEntry[],
  knownFacts: ExtractedFact[],
  onRetry: RetryListener,
): Promise<ExtractedFact[]> {
  let quotaWaits = 0;
  let hasRetriedError = false;
  for (;;) {
    try {
      return await labeler.label(entries, knownFacts);
    } catch (error) {
      if (error instanceof ModelRequestError && error.status === 429) {
        const waitMs = error.retryAfterMs ?? DEFAULT_QUOTA_WAIT_MS;
        if (quotaWaits >= MAX_QUOTA_WAITS || waitMs > LONGEST_QUOTA_WAIT_MS) throw error;
        quotaWaits += 1;
        onRetry('quota', waitMs, error);
        await sleep(waitMs);
      } else {
        if (hasRetriedError) throw error;
        hasRetriedError = true;
        onRetry('error', 0, error);
      }
    }
  }
}
