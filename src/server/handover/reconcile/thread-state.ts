import type { HandoverState } from '../../../shared/handover.js';
import type { GroundedFact } from '../grounding/grounded-fact.js';
import type { IssueThread } from './build-threads.js';

export interface ThreadState {
  state: HandoverState;
  isOpen: boolean;
  isReopened: boolean;
  latest: GroundedFact;
}

export const isOpenFact =({ status }: GroundedFact) =>
  status === 'open' || status === 'assumed_resolved';

export function readThreadState({ facts }: IssueThread, shiftStart: number): ThreadState {
  const latest = facts.findLast(({ status }) => status !== 'info') ?? facts.at(-1)!;
  const isTonight = ({ entry }: GroundedFact) => entry.occurredAt > shiftStart;
  const firstOpen = facts.find(isOpenFact);
  const wasOpenBefore = firstOpen !== undefined && !isTonight(firstOpen);

  if (isOpenFact(latest)) {
    const latestIndex = facts.indexOf(latest);
    const isReopened = facts.slice(0, latestIndex).some(({ status }) => status === 'resolved');
    return { state: wasOpenBefore ? 'still_open' : 'new_tonight', isOpen: true, isReopened, latest };
  }
  const closed = { isOpen: false, isReopened: false, latest };
  if (!isTonight(latest)) return { state: 'resolved_earlier', ...closed };
  return { state: wasOpenBefore ? 'newly_resolved' : 'new_tonight', ...closed };
}
