import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FactExtractor } from '../../../../src/server/handover/extraction/fact-extractor.js';
import { GroqLabeler } from '../../../../src/server/handover/extraction/groq-labeler.js';
import { ModelRequestError } from '../../../../src/server/handover/extraction/model-request-error.js';
import { makeEntry, makeLabel } from '../fixtures.js';

const night = (day: string) =>
  makeEntry({ id: day, occurredAt: Date.parse(`2026-05-${day}T01:00:00+08:00`) });
const quotaError = (retryAfterMs: number | null) => new ModelRequestError(429, retryAfterMs, '');

vi.mock('node:timers/promises', () => ({ setTimeout: vi.fn(async () => undefined) }));

describe('FactExtractor', () => {
  const label = vi.fn();
  const onRetry = vi.fn();
  let extractor: FactExtractor;

  beforeEach(() => {
    label.mockReset().mockImplementation(async ([entry]) => [makeLabel({ entryId: entry.id })]);
    onRetry.mockReset();
    extractor = new FactExtractor({ model: 'fake', label });
  });

  const extract = (...days: string[]) => extractor.extract(days.map(night), '+08:00', onRetry);

  it('labels one night at a time, passes earlier facts on, and reuses labeled nights', async () => {
    await extract('28', '29');
    expect(label).toHaveBeenCalledTimes(2);
    expect(label.mock.calls[1]![1]).toEqual([makeLabel({ entryId: '28' })]);

    const facts = await extract('28', '29', '30');
    expect(label).toHaveBeenCalledTimes(3);
    expect(facts.map(({ entryId }) => entryId)).toEqual(['28', '29', '30']);
  });

  it('retries one failure, then gives up without caching it', async () => {
    label.mockRejectedValue(new Error('down'));
    await expect(extract('28')).rejects.toThrow('down');
    expect(label).toHaveBeenCalledTimes(2);

    label.mockResolvedValue([]);
    await expect(extract('28')).resolves.toEqual([]);
  });

  it('waits for quota as told and stops after three waits', async () => {
    label.mockRejectedValue(quotaError(2000));
    await expect(extract('28')).rejects.toThrow('429');
    expect(onRetry.mock.calls.map(([reason, waitMs]) => [reason, waitMs])).toEqual(
      Array(3).fill(['quota', 2000]),
    );
  });

  it('fails at once when the quota wait is too long', async () => {
    label.mockRejectedValue(quotaError(600_000));
    await expect(extract('28')).rejects.toThrow('429');
    expect(label).toHaveBeenCalledTimes(1);
  });
});

describe('GroqLabeler', () => {
  afterEach(() => vi.unstubAllGlobals());
  const respondWith = (response: Response) => vi.stubGlobal('fetch', vi.fn(async () => response));
  const completion = (content: string) =>
    Response.json({ choices: [{ message: { content } }] });

  it('returns facts that match the schema', async () => {
    respondWith(completion(JSON.stringify({ facts: [makeLabel()] })));
    await expect(new GroqLabeler().label([makeEntry()], [makeLabel()])).resolves.toEqual([
      makeLabel(),
    ]);
  });

  it('rejects output that does not match the schema', async () => {
    respondWith(completion('{"facts":[{"entryId":"e1"}]}'));
    await expect(new GroqLabeler().label([makeEntry()], [])).rejects.toThrow();
  });

  it.each([
    ['3', 3000],
    [null, null],
  ])('reads a retry-after of %s from a quota error', async (header, retryAfterMs) => {
    const headers: HeadersInit = header ? { 'retry-after': header } : {};
    respondWith(new Response('slow down', { status: 429, headers }));
    await expect(new GroqLabeler().label([makeEntry()], [])).rejects.toMatchObject({
      status: 429,
      retryAfterMs,
    });
  });
});
