import type { HandoverItem } from '../../../shared/handover.js';
import type { Topic } from '../extraction/extraction-schema.js';
import type { FlagCode } from '../grounding/grounded-fact.js';
import type { SourceEntry } from '../ingest/source-entry.js';
import type { IssueThread } from '../reconcile/build-threads.js';
import { readThreadState, type ThreadState } from '../reconcile/thread-state.js';
import { chooseAction } from './action-text.js';
import { deadlineFlag, occupancyFlag, staleFlag, tomorrowFlag } from './date-flags.js';
import { FLAG_TEXT } from './flag-text.js';
import { ACT_TOPICS, choosePriority } from './priority.js';

export interface ShiftWindow {
  shiftStart: number;
  cutoff: number;
  timezone: string;
}

export interface ComposedItem {
  item: HandoverItem;
  topic: Topic;
  flagCodes: FlagCode[];
  latestAt: number;
}

interface EvaluatedThread extends ThreadState {
  thread: IssueThread;
}

const PRIORITY_ORDER = ['act', 'pending', 'fyi'];

export function composeItems(
  threads: IssueThread[],
  entries: SourceEntry[],
  window: ShiftWindow,
): ComposedItem[] {
  const evaluated = threads.map((thread) => ({
    thread,
    ...readThreadState(thread, window.shiftStart),
  }));
  const sameUpdate = ({ state, isOpen, isReopened, latest }: EvaluatedThread) =>
    JSON.stringify([latest.entry.id, latest.text, isOpen, state, isReopened]);
  return [...Map.groupBy(evaluated, sameUpdate).values()]
    .map((group) => composeItem(group, entries, window))
    .sort(compareItems);
}

function composeItem(
  group: EvaluatedThread[],
  entries: SourceEntry[],
  window: ShiftWindow,
): ComposedItem {
  const lead = group.toSorted((a, b) => urgencyOf(a.latest.topic) - urgencyOf(b.latest.topic))[0]!;
  const { latest, state, isOpen } = lead;
  const action = isOpen ? chooseAction(latest.topic, latest) : null;
  const place = describeRooms(group.map(({ thread }) => thread.room));
  const detail = latest.text.trim() || 'No description was recorded.';
  const evidence = isOpen ? evidenceFlags(group, entries, window) : [];
  const flagCodes = [...new Set(group.flatMap((member) => member.latest.flags))];
  const flags = [
    ...evidence.map(({ text }) => text),
    ...(isOpen ? openThreadFlags(lead, window) : []),
    ...flagCodes.map((code) => FLAG_TEXT[code]),
  ];
  const item: HandoverItem = {
    text: [action, place && `${place}:`, detail].filter(Boolean).join(' '),
    priority: choosePriority(latest.topic, lead),
    state,
    refs: collectRefs(group, evidence.flatMap(({ refs }) => refs), entries),
    place,
    action,
    detail,
    isTranslated: latest.isTranslated,
    flags: [...new Set(flags)],
  };
  return { item, topic: latest.topic, flagCodes, latestAt: latest.entry.occurredAt };
}

function evidenceFlags(group: EvaluatedThread[], entries: SourceEntry[], window: ShiftWindow) {
  return group
    .flatMap(({ thread }) => [
      deadlineFlag(thread, entries, window.cutoff, window.timezone),
      occupancyFlag(thread, entries, window.timezone),
    ])
    .filter((flag) => flag !== null);
}

function openThreadFlags({ latest, isReopened }: ThreadState, window: ShiftWindow): string[] {
  return [
    isReopened ? 'An earlier entry recorded this as done, and it is open again.' : null,
    tomorrowFlag(latest, window.timezone),
    staleFlag(latest, window.shiftStart, window.timezone),
  ].filter((flag) => flag !== null);
}

function collectRefs(group: EvaluatedThread[], extra: string[], entries: SourceEntry[]): string[] {
  const refs = new Set([
    ...group.flatMap(({ thread }) => thread.facts.map(({ entry }) => entry.id)),
    ...extra,
  ]);
  return entries.map(({ id }) => id).filter((id) => refs.has(id));
}

function describeRooms(rooms: (string | null)[]): string | null {
  const named = [...new Set(rooms.filter((room) => room !== null))].sort();
  if (named.length === 0) return null;
  return `${named.length === 1 ? 'Room' : 'Rooms'} ${named.join(', ')}`;
}

function urgencyOf(topic: Topic): number {
  return ACT_TOPICS.includes(topic) ? ACT_TOPICS.indexOf(topic) : ACT_TOPICS.length;
}

function compareItems(a: ComposedItem, b: ComposedItem): number {
  return (
    PRIORITY_ORDER.indexOf(a.item.priority) - PRIORITY_ORDER.indexOf(b.item.priority) ||
    urgencyOf(a.topic) - urgencyOf(b.topic) ||
    b.latestAt - a.latestAt
  );
}
