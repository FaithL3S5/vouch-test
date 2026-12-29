import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import type { SourceEntry } from '../ingest/source-entry.js';
import { batchByNight } from './batch-by-night.js';
import { ENTRY_LABELER, type EntryLabeler } from './entry-labeler.js';
import { EXTRACTION_INSTRUCTION, buildExtractionInput } from './extraction-prompt.js';
import type { ExtractedFact } from './extraction-schema.js';
import { labelWithRetry, type RetryListener } from './label-with-retry.js';
const MAX_CACHED_BATCHES = 200;

@Injectable()
export class FactExtractor {
  private readonly cache = new Map<string, Promise<ExtractedFact[]>>();

  constructor(@Inject(ENTRY_LABELER) private readonly labeler: EntryLabeler) {}

  async extract(
    entries: SourceEntry[],
    timezone: string,
    onRetry: RetryListener,
  ): Promise<ExtractedFact[]> {
    const facts: ExtractedFact[] = [];
    for (const batch of batchByNight(entries, timezone)) {
      facts.push(...(await this.labelOnce(batch, [...facts], onRetry)));
    }
    return facts;
  }

  private labelOnce(
    batch: SourceEntry[],
    knownFacts: ExtractedFact[],
    onRetry: RetryListener,
  ): Promise<ExtractedFact[]> {
    const key = this.cacheKey(batch, knownFacts);
    const cached = this.cache.get(key);
    if (cached) return cached;

    const labels = labelWithRetry(this.labeler, batch, knownFacts, onRetry);
    this.cache.set(key, labels);
    labels.catch(() => this.cache.delete(key));
    if (this.cache.size > MAX_CACHED_BATCHES) this.cache.delete(this.cache.keys().next().value!);
    return labels;
  }

  private cacheKey(batch: SourceEntry[], knownFacts: ExtractedFact[]): string {
    return createHash('sha256')
      .update(this.labeler.model)
      .update(EXTRACTION_INSTRUCTION)
      .update(buildExtractionInput(batch, knownFacts))
      .digest('hex');
  }
}
