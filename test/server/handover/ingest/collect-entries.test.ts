import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { HandoverRequest, HotelEvent } from '../../../../src/server/handover/handover-request.js';
import { collectEntries } from '../../../../src/server/handover/ingest/collect-entries.js';

const event = (overrides: Partial<HotelEvent>): HotelEvent => ({
  id: 'e1',
  timestamp: '2026-05-30T01:00:00+08:00',
  description: 'Something happened.',
  ...overrides,
});

const request = (overrides: Partial<HandoverRequest>): HandoverRequest => ({
  hotel: { id: 'h1', name: 'Hotel', timezone: '+08:00' },
  events: [],
  proseText: '',
  morningDate: '2026-05-30',
  ...overrides,
});

const idsOf = (overrides: Partial<HandoverRequest>) =>
  collectEntries(request(overrides)).entries.map(({ id }) => id);

describe('collectEntries', () => {
  it('sorts by time and cuts off after 07:00 in the hotel timezone', () => {
    const result = collectEntries(
      request({
        events: [
          event({ id: 'after', timestamp: '2026-05-29T23:00:01Z' }),
          event({ id: 'at-cutoff', timestamp: '2026-05-29T23:00:00Z' }),
          event({ id: 'early', timestamp: '2026-05-29T02:00:00+08:00' }),
        ],
      }),
    );
    expect(result.entries.map(({ id }) => id)).toEqual(['early', 'at-cutoff']);
    expect(result.excludedCount).toBe(1);
  });

  it('skips exact duplicates and keeps conflicting events that share an ID', () => {
    const result = collectEntries(
      request({ events: [event({}), event({}), event({ description: 'Different.' })] }),
    );
    expect(result.entries.map(({ id }) => id)).toEqual(['e1', 'e1#2']);
    expect(result.warnings[0]).toContain('e1#2');
  });

  it('reads the supplied night log as verbatim excerpts of the 28 May morning', () => {
    const proseText = readFileSync('data/night-logs.md', 'utf8');
    const { entries, warnings } = collectEntries(request({ proseText }));
    expect(warnings).toEqual([]);
    expect(entries.every(({ id }) => id.startsWith('log_2026-05-28_'))).toBe(true);
    expect(entries.every(({ text }) => proseText.includes(text))).toBe(true);
    expect(entries.filter(({ text }) => text.startsWith('208'))).toHaveLength(1);
    expect(idsOf({ proseText, morningDate: '2026-05-27' })).toEqual([]);
  });

  it.each([
    ['Night of 28 May\nLeak.', 'log_2026-05-29_1'],
    ['## May 29th, 2026 morning\nLeak.', 'log_2026-05-29_1'],
    ['5月28日夜班\n漏水。', 'log_2026-05-29_1'],
    ['# Malam 2026-05-28\nBocor.', 'log_2026-05-29_1'],
  ])('dates the heading in %j', (proseText, expectedId) => {
    expect(idsOf({ proseText })).toEqual([expectedId]);
  });

  it('picks the closest year when the heading has none', () => {
    const proseText = '## Night of 30 Dec → morning 31 Dec\nLeak.';
    expect(idsOf({ proseText, morningDate: '2027-01-01' })).toEqual(['log_2026-12-31_1']);
  });

  it.each(['Leak near 215.\n\n1. Lamp broken', '## Night of 31 February\nLeak.'])(
    'keeps undatable text and warns: %j',
    (proseText) => {
      const { entries, warnings } = collectEntries(request({ proseText }));
      expect(entries.length).toBeGreaterThan(0);
      expect(entries.every(({ isDated }) => !isDated)).toBe(true);
      expect(warnings).toHaveLength(1);
    },
  );
});
