import { BadGatewayException, Inject, Injectable } from '@nestjs/common';
import type { Handover, HandoverSource } from '../../shared/handover.js';
import { writeLog, type LogFields } from '../logging/structured-log.js';
import { composeItems, type ShiftWindow } from './compose/compose-items.js';
import type { ExtractedFact } from './extraction/extraction-schema.js';
import { FactExtractor } from './extraction/fact-extractor.js';
import { ModelRequestError } from './extraction/model-request-error.js';
import { groundFacts } from './grounding/ground-facts.js';
import type { HandoverRequest } from './handover-request.js';
import { collectEntries } from './ingest/collect-entries.js';
import { addDays, formatDate, formatHotelTime, morningCutoff } from './ingest/hotel-time.js';
import type { SourceEntry } from './ingest/source-entry.js';
import { buildThreads } from './reconcile/build-threads.js';
import { mergeRoomThreads } from './reconcile/merge-room-threads.js';

@Injectable()
export class HandoverService {
  constructor(@Inject(FactExtractor) private readonly factExtractor: FactExtractor) {}

  async generate(request: HandoverRequest, requestId: string): Promise<Handover> {
    const { hotel, morningDate } = request;
    const context = { requestId, hotelId: hotel.id, morningDate };
    const window = shiftWindow(morningDate, hotel.timezone);
    const { entries, excludedCount, warnings } = collectEntries(request);
    writeLog('info', 'handover.ingested', { ...context, entries: entries.length, excludedCount });

    const extracted = await this.extractFacts(entries, hotel.timezone, context);
    const facts = groundFacts(entries, extracted);
    const composed = composeItems(mergeRoomThreads(buildThreads(facts)), entries, window);

    const allWarnings = [...feedWarnings(request, entries, window), ...warnings];
    const factEntryIds = new Set(facts.map(({ entry }) => entry.id));
    writeLog('info', 'handover.completed', {
      ...context,
      warnings: allWarnings.length,
      entriesWithoutItems: entries.map(({ id }) => id).filter((id) => !factEntryIds.has(id)),
      items: composed.map(({ item, topic, flagCodes }) => ({
        refs: item.refs,
        topic,
        priority: item.priority,
        state: item.state,
        flagCodes,
      })),
    });

    const items = composed.map(({ item }) => item);
    return {
      requestId,
      hotel: { id: hotel.id, name: hotel.name },
      morningDate,
      items,
      sources: collectSources(entries, new Set(items.flatMap(({ refs }) => refs)), hotel.timezone),
      warnings: allWarnings,
    };
  }

  private async extractFacts(
    entries: SourceEntry[],
    timezone: string,
    context: LogFields,
  ): Promise<ExtractedFact[]> {
    if (entries.length === 0) return [];
    try {
      return await this.factExtractor.extract(entries, timezone, (reason, waitMs, error) =>
        writeLog('warn', 'model.retry', { ...context, reason, waitMs, ...describeError(error) }),
      );
    } catch (error) {
      writeLog('error', 'handover.failed', {
        ...context,
        stage: 'extraction',
        ...describeError(error),
      });
      throw new BadGatewayException({
        error: 'The handover could not be generated. Please try again.',
        requestId: context.requestId,
      });
    }
  }
}

function shiftWindow(morningDate: string, timezone: string): ShiftWindow {
  return {
    shiftStart: morningCutoff(addDays(morningDate, -1), timezone),
    cutoff: morningCutoff(morningDate, timezone),
    timezone,
  };
}

function feedWarnings(
  { events, proseText, morningDate }: HandoverRequest,
  entries: SourceEntry[],
  { shiftStart }: ShiftWindow,
): string[] {
  if (events.length === 0 && !proseText.trim()) return ['No input received; verify the feed.'];
  if (entries.some(({ occurredAt }) => occurredAt > shiftStart)) return [];
  return [`No entries for the shift ending ${formatDate(morningDate)}; verify the feed.`];
}

function collectSources(
  entries: SourceEntry[],
  refs: Set<string>,
  timezone: string,
): Record<string, HandoverSource> {
  return Object.fromEntries(
    entries
      .filter(({ id }) => refs.has(id))
      .map((entry) => [
        entry.id,
        {
          text: entry.text,
          kind: entry.kind,
          loggedAt: describeLoggedAt(entry, timezone),
          room: entry.room,
          guest: entry.guest,
          recordedStatus: entry.recordedStatus,
        },
      ]),
  );
}

function describeLoggedAt({ kind, isDated, occurredAt }: SourceEntry, timezone: string): string {
  if (!isDated) return 'Unknown night';
  const time = formatHotelTime(occurredAt, timezone);
  return kind === 'event' ? time : `Shift ending ${time.split(',')[0]}`;
}

function describeError(error: unknown): LogFields {
  return {
    errorName: error instanceof Error ? error.name : 'unknown',
    modelStatus: error instanceof ModelRequestError ? error.status : null,
  };
}
