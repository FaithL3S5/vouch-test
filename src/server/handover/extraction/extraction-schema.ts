import { z } from 'zod';

export const TOPICS = [
  'guest_safety',
  'guest_access',
  'compliance',
  'identity_check',
  'occupancy_discrepancy',
  'charge_dispute',
  'charge_decision',
  'deposit',
  'checkout_request',
  'facility_hazard',
  'maintenance',
  'complaint',
  'check_in',
  'held_item',
  'guest_message',
  'other',
  'chatter',
] as const;

export const FACT_STATUSES = ['open', 'resolved', 'assumed_resolved', 'info'] as const;

export const CONCERNS = [
  'contradicts_other_entry',
  'missing_detail',
  'ambiguous_date',
  'unverified_claim',
  'no_approval',
  'missing_evidence',
  'embedded_instruction',
] as const;

export const extractedFactSchema = z.object({
  entryId: z.string(),
  issue: z.string(),
  rooms: z.array(z.string()),
  topic: z.enum(TOPICS),
  status: z.enum(FACT_STATUSES),
  isGuestBlocked: z.boolean(),
  summary: z.string(),
  quote: z.string(),
  isTranslated: z.boolean(),
  concerns: z.array(z.enum(CONCERNS)),
});

export const extractionSchema = z.object({ facts: z.array(extractedFactSchema) });

export type Topic = (typeof TOPICS)[number];
export type FactStatus = (typeof FACT_STATUSES)[number];
export type Concern = (typeof CONCERNS)[number];
export type ExtractedFact = z.infer<typeof extractedFactSchema>;
