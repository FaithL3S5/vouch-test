import { describe, expect, it } from 'vitest';
import { buildThreads } from '../../../../src/server/handover/reconcile/build-threads.js';
import { mergeRoomThreads } from '../../../../src/server/handover/reconcile/merge-room-threads.js';
import { readThreadState } from '../../../../src/server/handover/reconcile/thread-state.js';
import { makeFact } from '../fixtures.js';

const SHIFT_START = Date.parse('2026-05-29T07:00:00+08:00');

const stateOf = (...facts: ReturnType<typeof makeFact>[]) =>
  readThreadState({ issue: 'lamp', room: '101', facts }, SHIFT_START);

describe('readThreadState', () => {
  const openBefore = makeFact('28T01:00');
  const openTonight = makeFact('30T01:00');
  const doneBefore = makeFact('28T03:00', { status: 'resolved' });
  const doneTonight = makeFact('30T03:00', { status: 'resolved' });

  it.each([
    ['still_open', [openBefore]],
    ['still_open', [openBefore, openTonight]],
    ['new_tonight', [openTonight]],
    ['newly_resolved', [openBefore, doneTonight]],
    ['new_tonight', [openTonight, doneTonight]],
    ['resolved_earlier', [openBefore, doneBefore]],
  ])('reads %s', (state, facts) => {
    expect(stateOf(...facts).state).toBe(state);
  });

  it('marks a settled matter that opens again as reopened', () => {
    expect(stateOf(openBefore, doneBefore, openTonight)).toMatchObject({
      state: 'still_open',
      isReopened: true,
    });
  });

  it('does not let a later remark hide an open matter', () => {
    expect(stateOf(openBefore, makeFact('30T02:00', { status: 'info' })).isOpen).toBe(true);
  });
});

describe('buildThreads', () => {
  it('tracks each room separately so one fix does not close the others', () => {
    const threads = buildThreads([
      makeFact('28T01:00', { rooms: ['101', '102'] }),
      makeFact('30T01:00', { rooms: ['102'], status: 'resolved' }),
    ]);
    const openRooms = threads
      .filter((thread) => readThreadState(thread, SHIFT_START).isOpen)
      .map(({ room }) => room);
    expect(openRooms).toEqual(['101']);
  });

  it('does not close a room matter with an update that names no room', () => {
    const [thread] = buildThreads([
      makeFact('28T01:00'),
      makeFact('30T01:00', { rooms: [], status: 'resolved' }),
    ]);
    expect(readThreadState(thread!, SHIFT_START).isOpen).toBe(true);
    expect(thread!.facts.at(-1)!.flags).toContain('resolution_place_unclear');
  });

  it('splits facts that share an issue name but neither room nor topic', () => {
    const threads = buildThreads([
      makeFact('28T01:00', { rooms: [] }),
      makeFact('30T01:00', { rooms: [], topic: 'complaint', status: 'resolved' }),
    ]);
    expect(threads).toHaveLength(2);
  });
});

describe('mergeRoomThreads', () => {
  const thread = (issue: string, ...facts: ReturnType<typeof makeFact>[]) => ({
    issue,
    room: '101',
    facts,
  });
  const compliance = { topic: 'compliance' as const };

  it('joins one open reporting matter that the model named twice', () => {
    const merged = mergeRoomThreads([
      thread('scan', makeFact('30T01:00', compliance)),
      thread('passport', makeFact('28T01:00', compliance)),
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]!.facts.map(({ entry }) => entry.id)).toEqual(['28T01:00', '30T01:00']);
  });

  it('keeps a new matter apart from a finished one and from other topics', () => {
    const merged = mergeRoomThreads([
      thread('passport', makeFact('28T01:00', { ...compliance, status: 'resolved' })),
      thread('scan', makeFact('30T01:00', compliance)),
      thread('lamp', makeFact('28T02:00')),
      thread('tap', makeFact('30T02:00')),
    ]);
    expect(merged).toHaveLength(4);
  });
});
