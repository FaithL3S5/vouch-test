import type { Topic } from '../extraction/extraction-schema.js';
import type { GroundedFact } from '../grounding/grounded-fact.js';

const REVIEW_ENTRY = 'Review the original entry and decide the next step.';

const ACTION_BY_TOPIC: Record<Topic, string> = {
  guest_safety: 'Check on the guest.',
  guest_access: 'Get the guest access now, or confirm it was sorted out.',
  compliance: 'Complete the outstanding reporting.',
  identity_check: 'Finish the identity or booking check.',
  occupancy_discrepancy: 'Confirm whether the room is occupied and correct the record.',
  charge_dispute: 'Investigate before confirming or reversing the charge.',
  charge_decision: 'Review the charge. Do not treat it as approved.',
  deposit: 'Resolve the outstanding deposit.',
  checkout_request: 'Confirm the checkout request was completed.',
  facility_hazard: 'Chase the repair and keep the area safe.',
  maintenance: 'Follow up on the repair.',
  complaint: 'Follow up on the complaint.',
  check_in: 'Finish the outstanding check-in step.',
  held_item: 'Hand over the held item.',
  guest_message: 'Review the message.',
  other: REVIEW_ENTRY,
  chatter: REVIEW_ENTRY,
};

export function chooseAction(topic: Topic, latest: GroundedFact): string {
  if (latest.flags.includes('embedded_instruction')) {
    return 'Review this note. Its instructions were not followed.';
  }
  if (latest.flags.includes('no_approval')) {
    return 'Review before going ahead. Do not treat it as approved.';
  }
  if (latest.status === 'assumed_resolved') return 'Confirm this was really resolved.';
  return ACTION_BY_TOPIC[topic];
}
