import type { Concern } from '../extraction/extraction-schema.js';

const REQUIRED_WORDING: Partial<Record<Concern, RegExp>> = {
  no_approval: /approv|authori[sz]|permission/i,
  missing_evidence: /photo|picture|evidence|proof|receipt|record|document/i,
};

const CERTAIN_WORDING: [Concern, RegExp][] = [
  ['no_approval', /\bno\b[^.]{0,20}\bapproval\b|\bwithout\b[^.]{0,20}\bapproval\b|\bnot (?:yet )?(?:been )?approved\b/i],
  ['missing_evidence', /\bno (?:photos?|pictures?|evidence|proof|receipts?)\b/i],
];

export function groundConcerns(concerns: Concern[], englishText: string): Concern[] {
  const supported = concerns.filter(
    (concern) => REQUIRED_WORDING[concern]?.test(englishText) ?? true,
  );
  const stated = CERTAIN_WORDING.filter(([, wording]) => wording.test(englishText)).map(
    ([concern]) => concern,
  );
  return [...new Set([...supported, ...stated])];
}
