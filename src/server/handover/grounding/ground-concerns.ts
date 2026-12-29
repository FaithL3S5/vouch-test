import type { Concern } from '../extraction/extraction-schema.js';

const REQUIRED_WORDING: Partial<Record<Concern, RegExp>> = {
  no_approval: /approv|authori[sz]|permission/i,
  missing_evidence: /photo|picture|evidence|proof|receipt|record|document/i,
};

export function groundConcerns(concerns: Concern[], englishText: string): Concern[] {
  return concerns.filter((concern) => REQUIRED_WORDING[concern]?.test(englishText) ?? true);
}
