import type { Topic } from '../extraction/extraction-schema.js';
import type { IssueThread } from './build-threads.js';
import { isOpenFact } from './thread-state.js';

const ONE_MATTER_PER_ROOM: Topic[] = ['compliance', 'deposit'];

export function mergeRoomThreads(threads: IssueThread[]): IssueThread[] {
  const merged: IssueThread[] = [];
  const byStart = threads.toSorted((a, b) => startOf(a) - startOf(b));
  for (const thread of byStart) {
    const earlier = merged.find((candidate) => isSameOpenMatter(candidate, thread));
    if (earlier) earlier.facts = combineFacts(earlier, thread);
    else merged.push({ ...thread });
  }
  return merged;
}

const startOf = ({ facts }: IssueThread) => facts[0]!.entry.occurredAt;

function isSameOpenMatter(earlier: IssueThread, later: IssueThread): boolean {
  const topic = later.facts[0]!.topic;
  if (!later.room || earlier.room !== later.room || !ONE_MATTER_PER_ROOM.includes(topic)) {
    return false;
  }
  const factsBefore = earlier.facts.filter(({ entry }) => entry.occurredAt <= startOf(later));
  const latestBefore = factsBefore.at(-1)!;
  return latestBefore.topic === topic && isOpenFact(latestBefore);
}

function combineFacts(earlier: IssueThread, later: IssueThread) {
  return [...earlier.facts, ...later.facts].sort(
    (a, b) => a.entry.occurredAt - b.entry.occurredAt,
  );
}
