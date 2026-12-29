import type { FlagCode } from '../grounding/grounded-fact.js';

export const FLAG_TEXT: Record<FlagCode, string> = {
  contradicts_other_entry: 'Conflicts with another entry. Check the sources.',
  missing_detail: 'A key detail is missing from the entry.',
  ambiguous_date: 'The entry uses a date that could mean more than one day.',
  unverified_claim: 'Contains a claim that staff could not verify.',
  no_approval: 'No approval is on record.',
  missing_evidence: 'Evidence is recorded as missing.',
  embedded_instruction: 'The note contains instructions aimed at this tool. None were followed.',
  not_understood: 'Could not be classified, so the original text is shown.',
  quote_mismatch: 'The automatic reading did not match the source, so the original text is shown.',
  room_unverified: 'A room suggested by the automatic reading is not in the source and was removed.',
  translation_unverified: 'The translation could not be checked, so the original text is shown.',
  name_unverified: 'A name in the translation could not be matched to the source.',
  missing_status: 'The entry has no recorded status.',
  missing_description: 'The entry has no description.',
  status_conflict: 'The text sounds finished, but the system still records it as open.',
  recorded_done_but_open: 'The system records this as done, but the text suggests something is left.',
  assumed_resolved: 'Staff assumed this was resolved. Nobody confirmed it.',
  resolution_place_unclear: 'An update says this is done but does not say for which room.',
  undated: 'The night of this entry is unknown.',
};
