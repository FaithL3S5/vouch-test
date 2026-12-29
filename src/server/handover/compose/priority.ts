import type { HandoverPriority } from '../../../shared/handover.js';
import type { Topic } from '../extraction/extraction-schema.js';
import type { ThreadState } from '../reconcile/thread-state.js';

export const ACT_TOPICS: Topic[] = [
  'guest_safety',
  'guest_access',
  'facility_hazard',
  'compliance',
  'occupancy_discrepancy',
  'charge_dispute',
  'checkout_request',
  'deposit',
];

const ACT_ONLY_WHEN_NEW: Topic[] = ['guest_safety', 'checkout_request'];

export function choosePriority(topic: Topic, { state, isOpen, latest }: ThreadState): HandoverPriority {
  if (!isOpen || topic === 'held_item') return 'fyi';
  if (latest.flags.includes('embedded_instruction') || latest.status === 'assumed_resolved') {
    return 'pending';
  }
  if (!ACT_TOPICS.includes(topic)) return 'pending';
  return state !== 'new_tonight' && ACT_ONLY_WHEN_NEW.includes(topic) ? 'pending' : 'act';
}
